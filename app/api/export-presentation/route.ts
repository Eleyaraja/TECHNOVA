import { NextRequest, NextResponse } from 'next/server'
import PptxGenJS from 'pptxgenjs'

async function fetchImageAsBase64(url: string): Promise<string> {
  try {
    // Handle both local and remote URLs
    const fullUrl = url.startsWith('http') ? url : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${url}`
    const response = await fetch(fullUrl)
    const arrayBuffer = await response.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    return `data:image/png;base64,${buffer.toString('base64')}`
  } catch (err) {
    console.error('Image fetch error for', url, err)
    return ''
  }
}

export async function POST(request: NextRequest) {
  try {
    const { slides, projectTitle, fullScript, transcripts, audioFiles } = await request.json()

    const pptx = new PptxGenJS()
    
    pptx.author = 'Genesis Pre-Production Studio'
    pptx.company = 'Genesis'
    pptx.title = projectTitle || 'Pre-Production Presentation'
    pptx.subject = 'Complete Story Development & Production Board'
    pptx.layout = 'LAYOUT_WIDE'

    // Process each slide
    for (const slideData of slides) {
      const slide = pptx.addSlide()

      // Background color based on type
      const bgColor = slideData.type === 'title' ? '8B5CF6' : 
                      slideData.type === 'closing' ? '10B981' : 
                      slideData.type === 'transcript' ? '0EA5E9' :
                      'FFFFFF'
      
      if (slideData.type !== 'storyboard' && slideData.type !== 'script') {
        slide.background = { fill: bgColor }
      }

      switch (slideData.type) {
        case 'title':
          slide.addText(slideData.title, {
            x: '5%',
            y: '35%',
            w: '90%',
            h: '15%',
            fontSize: 54,
            bold: true,
            color: 'FFFFFF',
            align: 'center',
            fontFace: 'Arial'
          })
          slide.addText(slideData.content, {
            x: '10%',
            y: '52%',
            w: '80%',
            h: '8%',
            fontSize: 24,
            color: 'FFFFFF',
            align: 'center',
            fontFace: 'Arial'
          })
          break

        case 'script':
          // Header
          slide.addShape(pptx.ShapeType.rect, {
            x: 0,
            y: 0,
            w: '100%',
            h: '12%',
            fill: { color: '8B5CF6' }
          })
          
          slide.addText(slideData.title, {
            x: '5%',
            y: '3%',
            w: '90%',
            h: '6%',
            fontSize: 32,
            bold: true,
            color: 'FFFFFF',
            fontFace: 'Arial'
          })
          
          // Script content
          slide.addText(slideData.content, {
            x: '5%',
            y: '15%',
            w: '90%',
            h: '75%',
            fontSize: 12,
            fontFace: 'Courier New',
            valign: 'top',
            color: '1F2937',
            breakLine: true
          })

          if (slideData.notes) {
            slide.addNotes(slideData.notes)
          }
          break

        case 'transcript':
          // Transcript slide
          slide.addShape(pptx.ShapeType.rect, {
            x: 0,
            y: 0,
            w: '100%',
            h: '12%',
            fill: { color: '0EA5E9' }
          })
          
          slide.addText('Transcript', {
            x: '5%',
            y: '3%',
            w: '90%',
            h: '6%',
            fontSize: 32,
            bold: true,
            color: 'FFFFFF'
          })
          
          slide.addText(slideData.content, {
            x: '5%',
            y: '15%',
            w: '90%',
            h: '75%',
            fontSize: 14,
            valign: 'top',
            color: '1F2937'
          })
          break

        case 'storyboard':
          // Header
          slide.addShape(pptx.ShapeType.rect, {
            x: 0,
            y: 0,
            w: '100%',
            h: '12%',
            fill: { color: 'EC4899' }
          })
          
          slide.addText(slideData.title, {
            x: '5%',
            y: '3%',
            w: '90%',
            h: '6%',
            fontSize: 28,
            bold: true,
            color: 'FFFFFF'
          })

          // Image
          if (slideData.imageUrl) {
            try {
              const base64Image = await fetchImageAsBase64(slideData.imageUrl)
              if (base64Image) {
                slide.addImage({
                  data: base64Image,
                  x: '5%',
                  y: '15%',
                  w: '55%',
                  h: '75%',
                  sizing: { type: 'contain', w: '55%', h: '75%' }
                })
              }
            } catch (err) {
              console.error('Failed to add image:', err)
            }
          }

          // Description box
          slide.addShape(pptx.ShapeType.rect, {
            x: '62%',
            y: '15%',
            w: '33%',
            h: '75%',
            fill: { color: 'F3F4F6' }
          })

          slide.addText(slideData.content, {
            x: '64%',
            y: '18%',
            w: '29%',
            h: '69%',
            fontSize: 14,
            valign: 'top',
            color: '374151'
          })

          if (slideData.notes) {
            slide.addNotes(slideData.notes)
          }
          break

        case 'content':
          slide.addShape(pptx.ShapeType.rect, {
            x: 0,
            y: 0,
            w: '100%',
            h: '12%',
            fill: { color: '3B82F6' }
          })

          slide.addText(slideData.title, {
            x: '5%',
            y: '3%',
            w: '90%',
            h: '6%',
            fontSize: 32,
            bold: true,
            color: 'FFFFFF'
          })
          
          slide.addText(slideData.content, {
            x: '5%',
            y: '18%',
            w: '90%',
            h: '70%',
            fontSize: 18,
            valign: 'top',
            color: '1F2937',
            bullet: true
          })
          break

        case 'closing':
          slide.addText(slideData.title, {
            x: '5%',
            y: '30%',
            w: '90%',
            h: '12%',
            fontSize: 48,
            bold: true,
            color: 'FFFFFF',
            align: 'center'
          })
          
          slide.addText(slideData.content, {
            x: '10%',
            y: '48%',
            w: '80%',
            h: '20%',
            fontSize: 24,
            color: 'FFFFFF',
            align: 'center'
          })
          break
      }

      // Footer with slide number
      slide.addText(`Slide ${slideData.slideNumber}`, {
        x: '92%',
        y: '92%',
        w: '6%',
        h: '5%',
        fontSize: 12,
        color: '9CA3AF',
        align: 'right'
      })
    }

    const pptxData = await pptx.write({ outputType: 'base64' })

    return NextResponse.json({
      success: true,
      data: pptxData,
      filename: `${projectTitle.replace(/\s+/g, '-')}.pptx`
    })

  } catch (error: any) {
    console.error('PPT generation error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate PPT' },
      { status: 500 }
    )
  }
}
