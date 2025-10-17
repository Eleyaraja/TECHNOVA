import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import pdf from 'pdf-parse';

export async function POST(request: NextRequest) {
  try {
    const data = await request.formData();
    const file = data.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    console.log('📄 Uploading source:', file.name);

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Ensure sources directory exists
    const sourcesDir = join(process.cwd(), 'public', 'sources');
    if (!existsSync(sourcesDir)) {
      await mkdir(sourcesDir, { recursive: true });
    }

    // Save file
    const filename = `${Date.now()}-${file.name}`;
    const filepath = join(sourcesDir, filename);
    await writeFile(filepath, buffer);

    // Extract text content based on file type
    let content = '';
    
    if (file.type === 'application/pdf') {
      try {
        const pdfData = await pdf(buffer);
        content = pdfData.text;
        console.log('📖 Extracted PDF text:', content.length, 'characters');
      } catch (pdfError) {
        console.error('PDF parsing error:', pdfError);
        content = 'PDF content (parsing not available)';
      }
    } else if (file.type.includes('text') || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      content = buffer.toString('utf-8');
      console.log('📝 Text file content:', content.length, 'characters');
    } else {
      content = `Document: ${file.name}`;
    }

    console.log('✅ Source saved:', filename);

    return NextResponse.json({
      success: true,
      filename,
      url: `/sources/${filename}`,
      content: content.substring(0, 5000), // Limit to 5000 chars for memory
      size: file.size,
      type: file.type
    });

  } catch (error: any) {
    console.error('❌ Source upload error:', error);
    return NextResponse.json({
      error: error.message || 'Upload failed'
    }, { status: 500 });
  }
}
