import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import { ElevenLabsClient } from 'elevenlabs';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { Readable } from 'stream';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

const elevenlabs = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY!,
});

// Voice IDs for different characters (ElevenLabs premade voices)
const VOICES = {
  narrator: 'pNInz6obpgDQGcFmaJgB', // Adam - Deep, narrative voice
  john: '21m00Tcm4TlvDq8ikWAM',    // Josh - Young male
  mary: 'EXAVITQu4vr4xnSDxMaL',    // Rachel - Young female
  default: 'pNInz6obpgDQGcFmaJgB'   // Fallback
};

export async function POST(request: NextRequest) {
  try {
    const { script } = await request.json();

    if (!script) {
      return NextResponse.json({ error: 'No script provided' }, { status: 400 });
    }

    console.log('🎙️ Generating multi-voice audio with ElevenLabs...');

    // Step 1: Convert script to dialogue format
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Convert this screenplay into a dialogue format for audio drama generation.

Format each line as:
[NARRATOR]: Scene description and actions
[JOHN]: His dialogue
[MARY]: Her dialogue

Make narrator descriptions vivid and engaging. Keep it natural.

Example:
[NARRATOR]: The morning sun filters through the coffee shop windows. John sits at a corner table, his fingers nervously tapping the wooden surface.
[JOHN]: I have something important to tell you.
[NARRATOR]: Mary enters. Her bright smile fades as she notices John's serious expression.
[MARY]: What is it? You're scaring me.

Now convert this script:`,
        },
        {
          role: 'user',
          content: script,
        },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      max_tokens: 2000,
    });

    const dialogueScript = completion.choices[0]?.message?.content || '';
    console.log('📝 Dialogue script generated');
    console.log('Preview:', dialogueScript.substring(0, 200));

    // Ensure audio directory exists
    const audioDir = join(process.cwd(), 'public', 'audio');
    if (!existsSync(audioDir)) {
      await mkdir(audioDir, { recursive: true });
    }

    // Step 2: Parse dialogue lines
    const lines = dialogueScript.split('\n').filter(line => line.trim());
    const audioSegments: Buffer[] = [];

    console.log(`🎬 Generating ${lines.length} audio segments...`);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      let voiceId = VOICES.default;
      let text = line;

      // Detect speaker and extract text
      if (line.includes('[NARRATOR]')) {
        voiceId = VOICES.narrator;
        text = line.replace('[NARRATOR]:', '').trim();
      } else if (line.includes('[JOHN]')) {
        voiceId = VOICES.john;
        text = line.replace('[JOHN]:', '').trim();
      } else if (line.includes('[MARY]')) {
        voiceId = VOICES.mary;
        text = line.replace('[MARY]:', '').trim();
      }

      if (text.length < 5) continue; // Skip very short lines

      try {
        console.log(`🎤 Generating segment ${i + 1}/${lines.length}: ${text.substring(0, 50)}...`);

        // Generate audio with ElevenLabs
        const audio = await elevenlabs.generate({
          voice: voiceId,
          text: text,
          model_id: 'eleven_multilingual_v2',
        });

        // Convert stream to buffer
        const chunks: Buffer[] = [];
        for await (const chunk of audio) {
          chunks.push(chunk);
        }
        const audioBuffer = Buffer.concat(chunks);
        audioSegments.push(audioBuffer);

        console.log(`✅ Segment ${i + 1} generated (${audioBuffer.length} bytes)`);

      } catch (voiceError: any) {
        console.error(`⚠️ Failed to generate segment ${i + 1}:`, voiceError.message);
        // Continue with next segment
      }
    }

    if (audioSegments.length === 0) {
      throw new Error('No audio segments were generated');
    }

    // Step 3: Concatenate all audio segments
    console.log('🔗 Combining audio segments...');
    const finalAudio = Buffer.concat(audioSegments);

    // Save final audio
    const timestamp = Date.now();
    const filename = `audio-overview-${timestamp}.mp3`;
    const filepath = join(audioDir, filename);
    await writeFile(filepath, finalAudio);

    console.log(`✅ Complete audio saved: ${filename} (${finalAudio.length} bytes)`);

    return NextResponse.json({
      success: true,
      audioUrl: `/audio/${filename}`,
      audioScript: dialogueScript,
      segmentsGenerated: audioSegments.length,
      totalLines: lines.length,
      fileSizeKB: Math.round(finalAudio.length / 1024),
      message: `Multi-voice audio generated! ${audioSegments.length} segments with Narrator, John, and Mary.`
    });

  } catch (error: any) {
    console.error('❌ Audio generation error:', error);
    return NextResponse.json({
      error: error.message || 'Audio generation failed',
      details: error.toString()
    }, { status: 500 });
  }
}
