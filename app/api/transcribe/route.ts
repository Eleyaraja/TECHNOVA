import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync, createWriteStream } from 'fs';
import ytdl from 'ytdl-core';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

async function downloadYoutubeAudio(url: string): Promise<string> {
  const uploadsDir = join(process.cwd(), 'public', 'uploads');
  if (!existsSync(uploadsDir)) {
    await mkdir(uploadsDir, { recursive: true });
  }

  const timestamp = Date.now();
  const outputPath = join(uploadsDir, `youtube-${timestamp}.mp3`);

  console.log('📺 Downloading YouTube audio...');

  return new Promise((resolve, reject) => {
    ytdl(url, { 
      quality: 'lowestaudio',
      filter: 'audioonly' 
    })
      .pipe(createWriteStream(outputPath))
      .on('finish', () => {
        console.log('✅ YouTube download complete');
        resolve(outputPath);
      })
      .on('error', (error) => {
        console.error('❌ Download error:', error);
        reject(error);
      });
  });
}

export async function POST(request: NextRequest) {
  try {
    const { filename, youtubeUrl } = await request.json();
    
    if (!filename && !youtubeUrl) {
      return NextResponse.json({ 
        error: 'Provide either filename or YouTube URL' 
      }, { status: 400 });
    }

    let filepath: string;

    if (youtubeUrl) {
      console.log('🎥 Processing YouTube URL:', youtubeUrl);
      
      // Validate YouTube URL
      if (!ytdl.validateURL(youtubeUrl)) {
        return NextResponse.json({ 
          error: 'Invalid YouTube URL' 
        }, { status: 400 });
      }

      filepath = await downloadYoutubeAudio(youtubeUrl);
    } else {
      console.log('🎤 Transcribing file:', filename);
      filepath = join(process.cwd(), 'public', 'uploads', filename);
      
      if (!existsSync(filepath)) {
        return NextResponse.json({ error: 'File not found' }, { status: 404 });
      }
    }

    const fileBuffer = await readFile(filepath);
    console.log('📊 File size:', (fileBuffer.length / 1024 / 1024).toFixed(2), 'MB');

    const fileExtension = filepath.split('.').pop()?.toLowerCase();
    const mimeTypes: { [key: string]: string } = {
      'mp3': 'audio/mpeg',
      'wav': 'audio/wav',
      'm4a': 'audio/mp4',
      'mp4': 'video/mp4',
      'webm': 'audio/webm',
    };
    
    const mimeType = mimeTypes[fileExtension || ''] || 'audio/mpeg';
    const file = new File([fileBuffer], `audio.${fileExtension}`, { type: mimeType });

    console.log('🤖 Transcribing with Groq Whisper...');

    const transcription = await groq.audio.transcriptions.create({
      file: file,
      model: 'whisper-large-v3-turbo',
      response_format: 'verbose_json',
      language: 'en',
      temperature: 0.0,
    });

    console.log('✅ Transcription done!', transcription.text.length, 'chars');

    return NextResponse.json({ 
      success: true,
      transcript: {
        text: transcription.text,
        segments: (transcription as any).segments || [],
        duration: (transcription as any).duration || 0,
      },
      source: youtubeUrl ? 'youtube' : 'upload'
    });

  } catch (error: any) {
    console.error('❌ Error:', error);
    return NextResponse.json({ 
      error: error.message || 'Transcription failed' 
    }, { status: 500 });
  }
}
