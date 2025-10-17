import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export async function POST(request: NextRequest) {
  try {
    const { script, cursorPosition } = await request.json();

    if (!script) {
      return NextResponse.json({ error: 'No script provided' }, { status: 400 });
    }

    console.log('💡 Generating inline suggestion...');

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are a screenplay writing assistant. Given a script, suggest what should come next (1-3 lines of dialogue or action). Provide ONLY the suggested text, no explanations or quotes. Match the formatting style of the script.`
        },
        {
          role: 'user',
          content: `Continue this script naturally:\n\n${script}`
        }
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.8,
      max_tokens: 150,
    });

    const suggestion = completion.choices[0]?.message?.content || '';

    console.log('✅ Suggestion generated:', suggestion.substring(0, 50));

    return NextResponse.json({ 
      success: true,
      suggestion: suggestion.trim()
    });

  } catch (error: any) {
    console.error('❌ Inline suggestion error:', error);
    return NextResponse.json({ 
      error: error.message || 'Suggestion failed',
      suggestion: '' // Return empty string on error
    }, { status: 500 });
  }
}
