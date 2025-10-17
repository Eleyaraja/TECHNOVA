import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export async function POST(request: NextRequest) {
  try {
    const { script } = await request.json();

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are a professional screenplay doctor. Analyze scripts and provide 2-3 specific suggestions for dialogue improvement, pacing, or character development. 
          Return ONLY valid JSON in this format:
          {
            "suggestions": [
              {
                "type": "dialogue",
                "line": 5,
                "original": "exact line from script",
                "suggestion": "improved version",
                "reason": "why this is better"
              }
            ]
          }`,
        },
        {
          role: 'user',
          content: `Analyze this script and provide suggestions:\n\n${script}`,
        },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      max_tokens: 1000,
    });

    const response = completion.choices[0]?.message?.content;
    const data = JSON.parse(response || '{"suggestions":[]}');

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Enhancement error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
