import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export async function POST(request: NextRequest) {
  try {
    const { content, message, history } = await request.json();

    const messages = [
      {
        role: 'system' as const,
        content: 'You are a research assistant. Answer questions about the provided content concisely and accurately.'
      },
      ...history.map((msg: any) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content
      })),
      {
        role: 'user' as const,
        content: `Content: ${content.substring(0, 2000)}\n\nQuestion: ${message}`
      }
    ];

    const completion = await groq.chat.completions.create({
      messages,
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      max_tokens: 300,
    });

    return NextResponse.json({ 
      response: completion.choices[0]?.message?.content || 'No response'
    });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
