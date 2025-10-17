import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export async function POST(request: NextRequest) {
  try {
    const { content } = await request.json();

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `Analyze content and return JSON:
{
  "summary": "2-3 sentence summary",
  "keywords": ["keyword1", "keyword2"...],
  "sentiment": "Positive/Negative/Neutral",
  "entities": ["person1", "org1"...],
  "relatedTopics": ["topic1", "topic2"...]
}`
        },
        {
          role: 'user',
          content: content.substring(0, 3000)
        }
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      max_tokens: 500,
      response_format: { type: "json_object" },
    });

    const data = JSON.parse(completion.choices[0]?.message?.content || '{}');
    return NextResponse.json(data);

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
