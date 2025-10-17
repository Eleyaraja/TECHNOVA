import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export async function POST(request: NextRequest) {
  try {
    const { script } = await request.json();

    if (!script) {
      return NextResponse.json({ error: 'No script provided' }, { status: 400 });
    }

    console.log('📊 Analyzing script for graph generation...');

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are a script analysis expert. Analyze the screenplay and extract:
1. All scenes (INT./EXT. headers)
2. All character names (speaking roles)
3. Character relationships
4. Emotional arc points
5. Key plot points

Return structured JSON with:
{
  "scenes": [{"number": 1, "location": "...", "time": "...", "type": "INT/EXT"}],
  "characters": [{"name": "...", "role": "protagonist/antagonist/supporting", "appearances": number}],
  "relationships": [{"char1": "...", "char2": "...", "type": "romance/conflict/friendship"}],
  "emotionalArc": [{"act": "...", "emotion": "...", "intensity": 1-10}]
}`
        },
        {
          role: 'user',
          content: `Analyze this screenplay:\n\n${script.substring(0, 8000)}`
        }
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
      max_tokens: 2000,
    });

    const analysis = completion.choices[0]?.message?.content || '{}';
    
    console.log('✅ Script analysis complete');

    try {
      const parsed = JSON.parse(analysis);
      return NextResponse.json({
        success: true,
        analysis: parsed
      });
    } catch (e) {
      // Fallback if AI doesn't return valid JSON
      return NextResponse.json({
        success: true,
        analysis: {
          scenes: [],
          characters: [],
          relationships: [],
          emotionalArc: []
        },
        raw: analysis
      });
    }

  } catch (error: any) {
    console.error('❌ Script analysis error:', error);
    return NextResponse.json({
      error: error.message || 'Analysis failed'
    }, { status: 500 });
  }
}
