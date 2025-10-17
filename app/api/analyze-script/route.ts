import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export async function POST(request: NextRequest) {
  try {
    const { transcript } = await request.json();

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are an expert film analyst. Analyze transcripts and break them into distinct scenes. 
          Return ONLY valid JSON in this exact format:
          {
            "scenes": [
              {
                "title": "Scene title",
                "description": "One sentence description",
                "characters": ["Character 1", "Character 2"],
                "mood": "dramatic/calm/tense",
                "timestamp": "00:00"
              }
            ]
          }`,
        },
        {
          role: 'user',
          content: `Analyze this transcript and break it into scenes:\n\n${transcript}`,
        },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      max_tokens: 2000,
    });

    const response = completion.choices[0]?.message?.content;
    const scenes = JSON.parse(response || '{"scenes":[]}');

    return NextResponse.json({ scenes: scenes.scenes });
  } catch (error) {
    console.error('Analysis error:', error);
    return NextResponse.json({ error: 'Analysis failed' }, { status: 500 });
  }
}
