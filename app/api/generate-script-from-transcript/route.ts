import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export async function POST(request: NextRequest) {
  try {
    const { transcript } = await request.json();

    if (!transcript) {
      return NextResponse.json({ error: 'No transcript provided' }, { status: 400 });
    }

    console.log('🎬 Generating script from transcript...');

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are a professional screenwriter. Transform interview/conversation transcripts into compelling screenplays. Follow proper screenplay format:

INT./EXT. LOCATION - TIME

Character actions and descriptions.

CHARACTER NAME
(parenthetical)
Dialogue

Create a cinematic, production-ready script that turns the conversation into a dramatic narrative.`
        },
        {
          role: 'user',
          content: `Transform this transcript into a screenplay:

${transcript.substring(0, 4000)}

Create a complete screenplay with proper formatting, interesting scene descriptions, and natural dialogue.`
        }
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.8,
      max_tokens: 2000,
    });

    const script = completion.choices[0]?.message?.content || '';

    console.log('✅ Script generated:', script.length, 'chars');

    return NextResponse.json({
      success: true,
      script
    });

  } catch (error: any) {
    console.error('❌ Script generation error:', error);
    return NextResponse.json({
      error: error.message || 'Script generation failed'
    }, { status: 500 });
  }
}
