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
          content: `Analyze character consistency in this script. Check for:
          - Character voice consistency
          - Motivation alignment
          - Behavioral patterns
          Return JSON:
          {
            "consistency": "Excellent|Good|Needs Work|Poor",
            "details": "brief explanation"
          }`,
        },
        {
          role: 'user',
          content: script,
        },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
      max_tokens: 300,
    });

    const response = completion.choices[0]?.message?.content;
    const data = JSON.parse(response || '{"consistency":"Good","details":""}');

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Consistency check error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
