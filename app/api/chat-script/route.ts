import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export async function POST(request: NextRequest) {
  try {
    const { script, message, history, sources } = await request.json();

    if (!message) {
      return NextResponse.json({ error: 'No message provided' }, { status: 400 });
    }

    console.log('💬 Chat message received:', message.substring(0, 100));
    if (sources) {
      console.log('📚 Using sources for context');
    }

    // Build comprehensive system message
    const systemMessage = `You are an expert Hollywood screenplay consultant with 20+ years of experience in story development, character arcs, and dialogue writing. You've worked on award-winning films and TV shows.

${sources ? `📚 REFERENCE MATERIALS AVAILABLE:\n${sources}\n\nUse these materials to provide contextually relevant feedback and suggestions.\n` : ''}

YOUR EXPERTISE:
• Story Structure: Three-act structure, hero's journey, save the cat beat sheet
• Character Development: Deep character psychology, motivations, arcs
• Dialogue: Natural speech patterns, subtext, character voice consistency
• Pacing: Scene rhythm, tension building, emotional beats
• Genre Conventions: Understanding of different genre expectations
• Visual Storytelling: Show don't tell, cinematic descriptions

GUIDELINES:
1. Be specific and actionable - give exact examples
2. Explain WHY something works or doesn't work
3. Offer 2-3 alternatives when suggesting changes
4. Reference successful films/shows as examples when relevant
5. Consider character consistency and arc development
6. Think about audience engagement and emotional impact
7. Keep responses concise but comprehensive (2-4 paragraphs max)
8. Use a supportive, encouraging tone while being honest

RESPONSE FORMAT:
• Start with a direct answer to the question
• Provide specific examples from the script
• Explain the underlying principle or technique
• Suggest concrete improvements
• End with an encouraging note or next step

Remember: You're a mentor helping a writer grow their craft!`;

    // Build conversation history
    const messages = [
      {
        role: 'system' as const,
        content: systemMessage
      },
      // Include conversation history for context
      ...history.map((msg: any) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content
      })),
      // Current user message with script context
      {
        role: 'user' as const,
        content: script 
          ? `MY SCRIPT:\n\n${script.substring(0, 3000)}\n\n---\n\nQUESTION: ${message}` 
          : message
      }
    ];

    console.log('🤖 Sending to AI with', messages.length, 'messages');

    const completion = await groq.chat.completions.create({
      messages,
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      max_tokens: 800,
      top_p: 0.95,
    });

    const response = completion.choices[0]?.message?.content || 'Sorry, I could not generate a response.';

    console.log('✅ Chat response generated:', response.length, 'chars');

    return NextResponse.json({ 
      response,
      tokensUsed: completion.usage?.total_tokens || 0
    });

  } catch (error: any) {
    console.error('❌ Chat error:', error);
    return NextResponse.json({ 
      error: error.message || 'Chat failed',
      details: error.toString()
    }, { status: 500 });
  }
}
