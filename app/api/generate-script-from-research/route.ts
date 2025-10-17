import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export async function POST(request: NextRequest) {
  try {
    const { content, title, keywords } = await request.json();

    if (!content) {
      return NextResponse.json({ error: 'No content provided' }, { status: 400 });
    }

    console.log('🎬 Generating script from research...');

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are a professional screenwriter. Transform research content into a compelling screenplay. Follow proper screenplay format:

INT./EXT. LOCATION - TIME

Action descriptions.

CHARACTER NAME
(parenthetical)
Dialogue

Create a complete, production-ready script with proper formatting.`
        },
        {
          role: 'user',
          content: `Create a screenplay inspired by this research:

Title: ${title || 'Untitled'}
Keywords: ${keywords?.join(', ') || 'None'}

Content:
${content.substring(0, 3000)}

Generate a complete 2-3 scene screenplay with proper formatting.`
        }
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.8,
      max_tokens: 2000,
    });

    const script = completion.choices[0]?.message?.content || 'Failed to generate script.';

    console.log('✅ Script generated:', script.length, 'chars');

    return NextResponse.json({
      success: true,
      script,
      title: `${title || 'Generated'} - Script`
    });

  } catch (error: any) {
    console.error('❌ Script generation error:', error);
    return NextResponse.json({
      error: error.message || 'Script generation failed'
    }, { status: 500 });
  }
}
