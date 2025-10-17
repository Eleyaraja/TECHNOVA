import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export async function POST(request: NextRequest) {
  try {
    const { script, instruction } = await request.json();

    if (!script || !instruction) {
      return NextResponse.json({ error: 'Missing script or instruction' }, { status: 400 });
    }

    console.log('✏️ AI editing script with instruction:', instruction);

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are an expert screenplay editor. Edit the script according to the user's instruction. Return the complete edited script and a brief explanation of what you changed.
          
          Format your response as:
          EDITED SCRIPT:
          [the complete edited script here]
          
          CHANGES MADE:
          [brief explanation]`
        },
        {
          role: 'user',
          content: `Here's the script:\n\n${script}\n\nInstruction: ${instruction}`
        }
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      max_tokens: 3000,
    });

    const response = completion.choices[0]?.message?.content || '';
    
    // Parse response
    const scriptMatch = response.match(/EDITED SCRIPT:([\s\S]*?)CHANGES MADE:/);
    const reasonMatch = response.match(/CHANGES MADE:([\s\S]*)/);
    
    const editedScript = scriptMatch ? scriptMatch[1].trim() : response;
    const reason = reasonMatch ? reasonMatch[1].trim() : 'Changes applied';

    console.log('✅ Script edited successfully');

    return NextResponse.json({
      success: true,
      editedScript,
      reason
    });

  } catch (error: any) {
    console.error('❌ AI edit error:', error);
    return NextResponse.json({
      error: error.message || 'Edit failed'
    }, { status: 500 });
  }
}
