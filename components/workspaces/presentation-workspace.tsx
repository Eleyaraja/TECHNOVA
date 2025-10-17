"use client"

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Download, Presentation, RefreshCw, FileText,
  Film, Wand2, Loader2, Check, Save, Sparkles,
  ImageIcon, Mic, X, Maximize2, Plus, ArrowLeft,
  ArrowRight
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"

interface SlideData {
  id: string
  title: string
  content: string
  imageUrl?: string | null
  audioUrl?: string | null
  notes?: string
  slideNumber: number
  type: string
}

export default function PresentationWorkspace() {
  const params = useParams()
  const projectId = params.projectId as string
  
  const [slides, setSlides] = useState<SlideData[]>([])
  const [selectedSlide, setSelectedSlide] = useState<SlideData | null>(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0)
  const [aiGenerating, setAiGenerating] = useState(false)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [projectTitle, setProjectTitle] = useState('')
  const [customInstruction, setCustomInstruction] = useState('')

  useEffect(() => {
    loadCompleteProject()
  }, [projectId])

  const loadCompleteProject = async () => {
    setLoading(true)
    try {
      const { data: project } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single()

      const { data: scenes } = await supabase
        .from('scenes')
        .select('*')
        .eq('project_id', projectId)
        .order('order_index')

      if (project) {
        setProjectTitle(project.title)
        generatePresentation(project, scenes || [])
      }
      
    } catch (err) {
      console.error('Error loading project:', err)
    } finally {
      setLoading(false)
    }
  }

  const generatePresentation = (project: any, scenes: any[]) => {
    const newSlides: SlideData[] = []
    let slideNum = 1

    // Title slide
    newSlides.push({
      id: 'slide-0',
      title: project.title || 'Production Presentation',
      content: project.description || 'Pre-Production Board',
      slideNumber: slideNum++,
      type: 'title',
      imageUrl: null,
      audioUrl: null,
      notes: 'Opening slide'
    })

    // Overview slide
    if (project.script_content) {
      const wordCount = project.script_content.split(/\s+/).length
      newSlides.push({
        id: 'slide-1',
        title: 'Project Overview',
        content: `Script: ${wordCount} words\nScenes: ${scenes.length}\nEstimated Duration: ${Math.ceil(wordCount / 150)} minutes\nStatus: Pre-Production`,
        slideNumber: slideNum++,
        type: 'content',
        imageUrl: null,
        audioUrl: null,
        notes: 'Project statistics and overview'
      })

      // Full script slides
      const scriptChunks = splitScript(project.script_content, 1500)
      scriptChunks.forEach((chunk, idx) => {
        newSlides.push({
          id: `slide-script-${idx}`,
          title: `Complete Script ${scriptChunks.length > 1 ? `(Part ${idx + 1}/${scriptChunks.length})` : ''}`,
          content: chunk,
          slideNumber: slideNum++,
          type: 'script',
          imageUrl: null,
          audioUrl: null,
          notes: 'Full screenplay content'
        })
      })
    }

    // Scene slides
    scenes.forEach((scene, idx) => {
      newSlides.push({
        id: `slide-scene-${scene.id}`,
        title: scene.title || `Scene ${idx + 1}`,
        content: scene.description || 'Scene description',
        imageUrl: scene.image_url,
        audioUrl: scene.audio_url,
        slideNumber: slideNum++,
        type: 'storyboard',
        notes: `Scene ${idx + 1} storyboard`
      })
    })

    // Closing slide
    newSlides.push({
      id: 'slide-closing',
      title: 'Thank You',
      content: 'Questions?\n\nReady for Production',
      slideNumber: slideNum++,
      type: 'closing',
      imageUrl: null,
      audioUrl: null,
      notes: 'Closing slide with contact info'
    })

    setSlides(newSlides)
  }

  const splitScript = (text: string, chunkSize: number): string[] => {
    const chunks: string[] = []
    for (let i = 0; i < text.length; i += chunkSize) {
      chunks.push(text.substring(i, i + chunkSize))
    }
    return chunks
  }

  const handleCardDoubleClick = (slide: SlideData, index: number) => {
    setSelectedSlide(slide)
    setCurrentSlideIndex(index)
    setEditDialogOpen(true)
  }

  const navigateSlide = (direction: 'prev' | 'next') => {
    const newIndex = direction === 'prev' 
      ? Math.max(0, currentSlideIndex - 1)
      : Math.min(slides.length - 1, currentSlideIndex + 1)
    
    setCurrentSlideIndex(newIndex)
    setSelectedSlide(slides[newIndex])
  }

  const saveSlide = () => {
    if (!selectedSlide) return
    
    setSlides(slides.map(s => 
      s.id === selectedSlide.id ? selectedSlide : s
    ))
    
    alert('Slide saved successfully!')
  }

  const enhanceSlideWithAI = async (instruction: string) => {
    if (!selectedSlide) return
    
    setAiGenerating(true)
    
    try {
      const response = await fetch('/api/enhance-slide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: selectedSlide.content,
          instruction: instruction || customInstruction,
          slideType: selectedSlide.type
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Enhancement failed')
      }

      setSelectedSlide({
        ...selectedSlide,
        content: data.enhanced
      })

      alert('Slide enhanced with AI!')

    } catch (error: any) {
      alert('AI enhancement failed: ' + error.message)
    } finally {
      setAiGenerating(false)
      setCustomInstruction('')
    }
  }

  const exportPowerPoint = async () => {
    setExporting(true)
    
    try {
      const response = await fetch('/api/export-presentation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          slides: slides, 
          projectTitle
        }),
      })

      const result = await response.json()
      if (!response.ok) throw new Error(result.error)

      const binaryString = atob(result.data)
      const bytes = new Uint8Array(binaryString.length)
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i)
      }
      const blob = new Blob([bytes], { 
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' 
      })
      
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = result.filename
      a.click()
      URL.revokeObjectURL(url)

      alert(`Success! ${slides.length} slides exported with all content`)

    } catch (error: any) {
      alert('Export failed: ' + error.message)
    } finally {
      setExporting(false)
    }
  }

  const getSlideColor = (type: string) => {
    const colors: Record<string, string> = {
      title: 'from-purple-500 to-blue-600',
      content: 'from-blue-500 to-cyan-600',
      script: 'from-green-500 to-emerald-600',
      storyboard: 'from-pink-500 to-rose-600',
      closing: 'from-teal-500 to-cyan-600'
    }
    return colors[type] || 'from-gray-500 to-gray-600'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-gradient-to-br from-purple-50 to-blue-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading presentation...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
      {/* Header */}
      <div className="border-b bg-white/80 backdrop-blur-sm shadow-sm px-6 py-4 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Presentation className="w-6 h-6 text-primary" />
              {projectTitle}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {slides.length} slides • Double-click to edit • Export as PowerPoint
            </p>
          </div>

          <div className="flex gap-2">
            <Button onClick={loadCompleteProject} variant="outline" size="sm">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>

            <Button
              onClick={exportPowerPoint}
              disabled={exporting || slides.length === 0}
              className="gap-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              {exporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Export PPT ({slides.length})
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Slide Grid */}
      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {slides.map((slide, index) => (
              <Card 
                key={slide.id}
                className="group cursor-pointer hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 overflow-hidden"
                onDoubleClick={() => handleCardDoubleClick(slide, index)}
              >
                {/* Slide Number Badge */}
                <div className="absolute top-2 left-2 z-10">
                  <div className="w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center">
                    <span className="text-xs font-bold text-primary">{slide.slideNumber}</span>
                  </div>
                </div>

                {/* Edit Hint */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10">
                  <div className="text-center text-white">
                    <Maximize2 className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-sm font-medium">Double-click to edit</p>
                  </div>
                </div>

                {/* Preview Area */}
                <div className={`aspect-video bg-gradient-to-br ${getSlideColor(slide.type)} relative overflow-hidden`}>
                  {slide.imageUrl ? (
                    <img 
                      src={slide.imageUrl} 
                      alt={slide.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-4">
                      {slide.type === 'title' && <Presentation className="w-12 h-12 mb-2 opacity-50" />}
                      {slide.type === 'script' && <FileText className="w-12 h-12 mb-2 opacity-50" />}
                      {slide.type === 'storyboard' && <Film className="w-12 h-12 mb-2 opacity-50" />}
                      {slide.type === 'content' && <Sparkles className="w-12 h-12 mb-2 opacity-50" />}
                      <p className="text-center text-sm font-semibold line-clamp-2">{slide.title}</p>
                    </div>
                  )}
                </div>

                {/* Card Footer */}
                <div className="p-3 bg-white">
                  <h3 className="font-semibold text-sm mb-1 truncate">{slide.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{slide.content}</p>
                  
                  <div className="flex gap-2 items-center flex-wrap">
                    {slide.imageUrl && (
                      <Badge variant="secondary" className="text-xs">
                        <Check className="w-2 h-2 mr-1 text-green-600" />
                        Image
                      </Badge>
                    )}
                    {slide.audioUrl && (
                      <Badge variant="secondary" className="text-xs">
                        <Check className="w-2 h-2 mr-1 text-blue-600" />
                        Audio
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-xs ml-auto">
                      {slide.type}
                    </Badge>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Fullscreen Editor Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-[95vw] max-h-[95vh] w-full h-full p-0 gap-0">
          {/* Dialog Header */}
          <DialogHeader className="px-6 py-4 border-b bg-gradient-to-r from-purple-50 to-blue-50 shrink-0">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                  {selectedSlide?.slideNumber}
                </div>
                <div>
                  <p className="text-lg font-bold">{selectedSlide?.title}</p>
                  <p className="text-xs text-muted-foreground font-normal">Slide {selectedSlide?.slideNumber} of {slides.length}</p>
                </div>
              </DialogTitle>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigateSlide('prev')}
                  disabled={currentSlideIndex === 0}
                >
                  <ArrowLeft className="w-4 h-4 mr-1" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigateSlide('next')}
                  disabled={currentSlideIndex === slides.length - 1}
                >
                  Next
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditDialogOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </DialogHeader>

          {/* Dialog Content */}
          {selectedSlide && (
            <div className="flex-1 overflow-auto p-6">
              <Tabs defaultValue="edit" className="w-full">
                <TabsList className="grid w-full grid-cols-3 mb-6">
                  <TabsTrigger value="edit">Edit Content</TabsTrigger>
                  <TabsTrigger value="ai">AI Assistant</TabsTrigger>
                  <TabsTrigger value="notes">Speaker Notes</TabsTrigger>
                </TabsList>
                
                <TabsContent value="edit" className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    {/* Left Column - Editor */}
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium mb-2 block">Slide Title</label>
                        <Input
                          value={selectedSlide.title}
                          onChange={(e) => setSelectedSlide({ ...selectedSlide, title: e.target.value })}
                          className="text-lg"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-2 block">Content</label>
                        <Textarea
                          value={selectedSlide.content}
                          onChange={(e) => setSelectedSlide({ ...selectedSlide, content: e.target.value })}
                          rows={20}
                          className="font-mono text-sm"
                        />
                      </div>
                    </div>

                    {/* Right Column - Preview & Media */}
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium mb-2 block">Slide Preview</label>
                        <Card className={`aspect-video bg-gradient-to-br ${getSlideColor(selectedSlide.type)} flex items-center justify-center overflow-hidden`}>
                          {selectedSlide.imageUrl ? (
                            <img 
                              src={selectedSlide.imageUrl} 
                              alt={selectedSlide.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="text-white text-center p-6">
                              <p className="text-2xl font-bold mb-2">{selectedSlide.title}</p>
                              <p className="text-sm opacity-80">{selectedSlide.content.substring(0, 100)}...</p>
                            </div>
                          )}
                        </Card>
                      </div>

                      {selectedSlide.imageUrl && (
                        <div>
                          <label className="text-sm font-medium mb-2 block">Storyboard Image</label>
                          <div className="relative group">
                            <img 
                              src={selectedSlide.imageUrl} 
                              alt="Storyboard" 
                              className="w-full rounded-lg border"
                            />
                            <div className="absolute top-2 right-2">
                              <Badge className="bg-green-500">
                                <Check className="w-3 h-3 mr-1" />
                                Image Loaded
                              </Badge>
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">URL: {selectedSlide.imageUrl}</p>
                        </div>
                      )}

                      {selectedSlide.audioUrl && (
                        <div>
                          <label className="text-sm font-medium mb-2 block">Audio Track</label>
                          <audio src={selectedSlide.audioUrl} controls className="w-full" />
                        </div>
                      )}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="ai" className="space-y-4">
                  <Card className="p-6 bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
                    <h4 className="font-semibold mb-4 flex items-center gap-2 text-lg">
                      <Sparkles className="w-5 h-5 text-purple-600" />
                      AI Enhancement Playground
                    </h4>
                    
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium mb-3 block">Quick Actions</label>
                        <div className="grid grid-cols-2 gap-3">
                          <Button 
                            variant="outline" 
                            onClick={() => enhanceSlideWithAI('Make this more engaging and professional')}
                            disabled={aiGenerating}
                            className="justify-start"
                          >
                            <Wand2 className="w-4 h-4 mr-2" />
                            Make Engaging
                          </Button>
                          <Button 
                            variant="outline"
                            onClick={() => enhanceSlideWithAI('Add more visual and cinematic descriptions')}
                            disabled={aiGenerating}
                            className="justify-start"
                          >
                            <ImageIcon className="w-4 h-4 mr-2" />
                            Add Visuals
                          </Button>
                          <Button 
                            variant="outline"
                            onClick={() => enhanceSlideWithAI('Simplify and make concise')}
                            disabled={aiGenerating}
                            className="justify-start"
                          >
                            <FileText className="w-4 h-4 mr-2" />
                            Simplify
                          </Button>
                          <Button 
                            variant="outline"
                            onClick={() => enhanceSlideWithAI('Make more dramatic and emotional')}
                            disabled={aiGenerating}
                            className="justify-start"
                          >
                            <Sparkles className="w-4 h-4 mr-2" />
                            Add Drama
                          </Button>
                        </div>
                      </div>

                      <Separator />

                      <div>
                        <label className="text-sm font-medium mb-2 block">Custom AI Instruction</label>
                        <Textarea
                          value={customInstruction}
                          onChange={(e) => setCustomInstruction(e.target.value)}
                          placeholder="Tell AI what to do... (e.g., 'Add statistics', 'Make it funny', 'Rewrite for investors')"
                          rows={4}
                        />
                        <Button 
                          onClick={() => enhanceSlideWithAI(customInstruction)}
                          disabled={aiGenerating || !customInstruction}
                          className="w-full mt-3 bg-gradient-to-r from-purple-600 to-blue-600"
                        >
                          {aiGenerating ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              AI is working...
                            </>
                          ) : (
                            <>
                              <Wand2 className="w-4 h-4 mr-2" />
                              Apply Custom Enhancement
                            </>
                          )}
                        </Button>
                      </div>

                      <Card className="p-4 bg-white border-purple-200">
                        <p className="text-xs font-semibold mb-2">Pro Tips:</p>
                        <ul className="text-xs text-muted-foreground space-y-1">
                          <li>• Be specific with your instructions</li>
                          <li>• Try: "Add film industry statistics"</li>
                          <li>• Try: "Rewrite in Tarantino style"</li>
                          <li>• Try: "Make suitable for investor pitch"</li>
                        </ul>
                      </Card>
                    </div>
                  </Card>
                </TabsContent>

                <TabsContent value="notes">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Speaker Notes (Private)</label>
                    <Textarea
                      value={selectedSlide.notes || ''}
                      onChange={(e) => setSelectedSlide({ ...selectedSlide, notes: e.target.value })}
                      rows={20}
                      placeholder="Add notes for the presenter that won't appear on the slide..."
                      className="font-sans"
                    />
                  </div>
                </TabsContent>
              </Tabs>

              {/* Save Button */}
              <div className="mt-6 flex gap-3">
                <Button 
                  onClick={saveSlide} 
                  className="flex-1 h-12 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
                <Button 
                  onClick={() => setEditDialogOpen(false)}
                  variant="outline"
                  className="h-12"
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
