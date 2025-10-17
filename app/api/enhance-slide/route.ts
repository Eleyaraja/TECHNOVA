import { NextRequest, NextResponse } from 'next/server'
import Groq from 'groq-sdk'

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const { content, instruction, slideType } = await request.json()

    const systemPrompt = getSystemPrompt(slideType)
    const userPrompt = instruction 
      ? `${instruction}\n\nOriginal content:\n${content}`
      : `Enhance this ${slideType} slide content professionally:\n\n${content}`

    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      model: 'llama-3.1-70b-versatile', // Fast and capable
      temperature: 0.7,
      max_tokens: 2000,
    })

    const enhanced = completion.choices[0]?.message?.content || content

    return NextResponse.json({
      success: true,
      enhanced,
      original: content
    })

  } catch (error: any) {
    console.error('AI enhancement error:', error)
    return NextResponse.json(
      { error: error.message || 'Enhancement failed' },
      { status: 500 }
    )
  }
}

function getSystemPrompt(slideType: string): string {
  const prompts: Record<string, string> = {
    title: 'You are a professional presentation designer. Create compelling, concise titles that grab attention. Keep it under 10 words.',
    script: 'You are a screenplay expert. Enhance script content with proper formatting, compelling dialogue, and visual descriptions. Maintain screenplay format.',
    storyboard: 'You are a visual storytelling expert. Enhance scene descriptions to be vivid, cinematic, and actionable for artists.',
    content: 'You are a business presentation consultant. Make content clear, engaging, and professional with bullet points and key insights.',
    transcript: 'You are a transcript editor. Clean up, format, and make transcripts professional and easy to read.',
    default: 'You are a presentation expert. Enhance content to be clear, professional, and engaging.'
  }
  
  return prompts[slideType] || prompts.default
}
