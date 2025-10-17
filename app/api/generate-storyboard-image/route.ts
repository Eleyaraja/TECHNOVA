import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

const HUGGINGFACE_API_KEY = process.env.HUGGINGFACE_API_KEY!;

export async function POST(request: NextRequest) {
  try {
    const { description, title } = await request.json();

    if (!description) {
      return NextResponse.json({ error: 'No description provided' }, { status: 400 });
    }

    console.log('🎨 Generating image:', title);

    // Enhanced prompt for cinematic storyboard
    const enhancedPrompt = `cinematic storyboard frame, ${description}, professional film still, 4K, detailed, movie scene, dramatic lighting`;

    // Use Hugging Face Inference API (Stable Diffusion)
    const response = await fetch(
      'https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${HUGGINGFACE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: enhancedPrompt,
          options: {
            wait_for_model: true,
          }
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Hugging Face API error: ${error}`);
    }

    // Get image buffer
    const imageBuffer = await response.arrayBuffer();

    // Ensure storyboard directory exists
    const storyboardDir = join(process.cwd(), 'public', 'storyboard');
    if (!existsSync(storyboardDir)) {
      await mkdir(storyboardDir, { recursive: true });
    }

    // Save image
    const timestamp = Date.now();
    const filename = `storyboard-${timestamp}.png`;
    const filepath = join(storyboardDir, filename);
    await writeFile(filepath, Buffer.from(imageBuffer));

    console.log('✅ Image generated:', filename);

    return NextResponse.json({
      success: true,
      imageUrl: `/storyboard/${filename}`,
      prompt: enhancedPrompt
    });

  } catch (error: any) {
    console.error('❌ Image generation error:', error);
    return NextResponse.json({
      error: error.message || 'Image generation failed'
    }, { status: 500 });
  }
}
