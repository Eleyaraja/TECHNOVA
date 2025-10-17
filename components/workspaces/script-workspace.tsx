"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import jsPDF from 'jspdf'
import { 
  Sparkles, Loader2, Radio, Film, Download, Play, Pause,
  MessageSquare, BookOpen, Users, FileText, ChevronRight,
  Volume2, Wand2, Send, X, Check, Lightbulb,
  PanelLeftClose, PanelRightClose, Maximize2, Minimize2
} from "lucide-react"

interface GeneratedVideo {
  sceneId: number
  sceneTitle: string
  videoUrl: string | null
  prompt: string
  status: 'completed' | 'pending' | 'timeout' | 'error'
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface Scene {
  id: number
  title: string
  description: string
  dialogue: string
  duration: number
}

interface Source {
  id: number
  name: string
  type: string
  content: string
  url?: string
  active: boolean
}

interface ScriptWorkspaceProps {
  scriptContent: string;
  onScriptChange: (newContent: string) => void;
}

export default function ScriptWorkspace({ scriptContent, onScriptChange }: ScriptWorkspaceProps) {
  // UI State
  const [showSources, setShowSources] = useState(true)
  const [showStudio, setShowStudio] = useState(true)
  const [activeStudioTab, setActiveStudioTab] = useState<'chat' | 'video' | 'audio'>('chat')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [studioWidth, setStudioWidth] = useState(420)
  const [isResizing, setIsResizing] = useState(false)
  
  const [cursorPosition, setCursorPosition] = useState(0)
  const [wordCount, setWordCount] = useState(0)
  const editorRef = useRef<HTMLTextAreaElement>(null)

  // Sources
  const [sources, setSources] = useState<Source[]>([
    { id: 1, name: 'Coffee Shop Scene', type: 'script', content: '', active: true }
  ])
  const [showAddSourceModal, setShowAddSourceModal] = useState(false)
  const [uploadingSource, setUploadingSource] = useState(false)
  const fileUploadRef = useRef<HTMLInputElement>(null)

  // AI States
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [scenes, setScenes] = useState<Scene[]>([])
  const [generatedVideos, setGeneratedVideos] = useState<GeneratedVideo[]>([])
  const [generatingVideos, setGeneratingVideos] = useState(false)
  const [generatingAudio, setGeneratingAudio] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [audioInfo, setAudioInfo] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [inlineSuggestion, setInlineSuggestion] = useState<string | null>(null)
  const [suggestedChange, setSuggestedChange] = useState<{
    original: string
    replacement: string
    reason: string
  } | null>(null)

  // Audio Player
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioProgress, setAudioProgress] = useState(0)
  const audioRef = useRef<HTMLAudioElement>(null)
  const chatScrollRef = useRef<HTMLDivElement>(null)

  // ✅ Load script from research workspace
  useEffect(() => {
    const pendingScript = localStorage.getItem('pendingScript')
    if (pendingScript) {
      try {
        const data = JSON.parse(pendingScript);
        onScriptChange(data.content);
        localStorage.removeItem('pendingScript')
        setTimeout(() => {
          alert(`✅ Script loaded from research: "${data.title}"`)
        }, 500)
      } catch (error) {
        console.error('Error loading pending script:', error)
      }
    }
  }, [onScriptChange])

   // ✅ NEW: Save script to localStorage for graph sync
  useEffect(() => {
    if (scriptContent) {
      localStorage.setItem('currentScript', JSON.stringify({
        content: scriptContent,
        timestamp: Date.now()
      }))
    }
  }, [scriptContent])


  // Calculate word count
  useEffect(() => {
    const words = scriptContent.trim().split(/\s+/).filter(w => w.length > 0).length
    setWordCount(words)
    setSources(prev => prev.map(s => 
      s.type === 'script' ? { ...s, content: scriptContent } : s
    ))
  }, [scriptContent])

  // Auto-scroll chat
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight
    }
  }, [chatMessages, loading])

  // Resizable sidebar
  const startResize = (e: React.MouseEvent) => {
    setIsResizing(true)
    e.preventDefault()
  }

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return
      const newWidth = window.innerWidth - e.clientX
      if (newWidth >= 300 && newWidth <= 800) {
        setStudioWidth(newWidth)
      }
    }

    const handleMouseUp = () => {
      setIsResizing(false)
    }

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing])

  // Export PDF
  const handleExportPDF = () => {
    try {
      const doc = new jsPDF()
      doc.setFontSize(24)
      doc.text('Genesis Script', 105, 40, { align: 'center' })
      doc.addPage()
      doc.setFontSize(12)
      doc.setFont('courier')
      
      const lines = doc.splitTextToSize(scriptContent, 180)
      let y = 20
      
      lines.forEach((line: string) => {
        if (y > 280) {
          doc.addPage()
          y = 20
        }
        doc.text(line, 15, y)
        y += 7
      })
      
      doc.save('genesis-script.pdf')
      alert('✅ Script exported!')
    } catch (error) {
      alert('Error exporting PDF')
    }
  }

  // Add source
  const handleAddSource = async (file: File) => {
    setUploadingSource(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const response = await fetch('/api/upload-source', { method: 'POST', body: formData })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      
      setSources([...sources, {
        id: Date.now(),
        name: file.name,
        type: file.type.includes('pdf') ? 'pdf' : 'document',
        content: data.content || '',
        url: data.url,
        active: false
      }])
      setShowAddSourceModal(false)
      alert(`✅ Source added!`)
    } catch (error: any) {
      alert('Error: ' + error.message)
    } finally {
      setUploadingSource(false)
    }
  }

  // Generate Videos
  const handleGenerateVideos = async () => {
    if (!scriptContent.trim()) return alert('Write some script first')
    setGeneratingVideos(true)
    try {
      const response = await fetch('/api/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script: scriptContent }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setScenes(data.scenes || [])
      setGeneratedVideos(data.videos || [])
      alert(`✅ Processing ${data.scenes?.length || 0} scenes!`)
    } catch (error: any) {
      alert('Error: ' + error.message)
    } finally {
      setGeneratingVideos(false)
    }
  }

  // Generate Audio
  const handleGenerateAudio = async () => {
    if (!scriptContent.trim()) return alert('Write some script first')
    setGeneratingAudio(true)
    try {
      const response = await fetch('/api/generate-audio-overview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script: scriptContent }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      if (data.audioUrl) {
        setAudioUrl(data.audioUrl)
        setAudioInfo(data)
        alert(`✅ Audio ready!`)
      }
    } catch (error: any) {
      alert('Error: ' + error.message)
    } finally {
      setGeneratingAudio(false)
    }
  }

  // Inline suggestion
  const handleGetInlineSuggestion = async () => {
    if (!scriptContent.trim()) return
    setLoading(true)
    try {
      const response = await fetch('/api/inline-suggestion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script: scriptContent, cursorPosition }),
      })
      if (!response.ok) throw new Error('Failed')
      const text = await response.text()
      if (!text) throw new Error('Empty')
      const data = JSON.parse(text)
      if (data.suggestion) setInlineSuggestion(data.suggestion)
    } catch (error) {
      alert('Could not generate suggestion')
    } finally {
      setLoading(false)
    }
  }

  // AI changes
  const handleAIChange = async (instruction: string) => {
    setLoading(true)
    try {
      const response = await fetch('/api/ai-edit-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script: scriptContent, instruction }),
      })
      const data = await response.json()
      if (data.success) {
        setSuggestedChange({
          original: scriptContent,
          replacement: data.editedScript,
          reason: data.reason
        })
      }
    } catch (error: any) {
      alert('Error: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  // Chat
  const handleChatSend = async () => {
    if (!chatInput.trim()) return
    const userMessage = chatInput
    setChatInput('')
    setChatMessages([...chatMessages, { role: 'user', content: userMessage }])
    setLoading(true)

    try {
      const changeKeywords = ['change', 'edit', 'rewrite', 'make', 'improve', 'fix']
      const wantsChange = changeKeywords.some(k => userMessage.toLowerCase().includes(k))

      if (wantsChange && scriptContent.trim()) {
        await handleAIChange(userMessage)
        setChatMessages(prev => [...prev, { 
          role: 'assistant', 
          content: "I've prepared changes. Review and apply if you approve!" 
        }])
      } else {
        const activeSources = sources.filter(s => s.active)
        const sourceContext = activeSources.map(s => `${s.name}\n${s.content?.substring(0, 1000)}`).join('\n\n')
        const response = await fetch('/api/chat-script', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ script: scriptContent, message: userMessage, history: chatMessages, sources: sourceContext }),
        })
        const data = await response.json()
        if (!response.ok) throw new Error(data.error)
        setChatMessages(prev => [...prev, { role: 'assistant', content: data.response }])
      }
    } catch (error: any) {
      setChatMessages(prev => [...prev, { role: 'assistant', content: `Error: ${error.message}` }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`flex h-screen bg-background ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}>
      {/* LEFT SIDEBAR */}
      {showSources && (
        <div className="w-72 border-r border-border bg-card/50 flex flex-col shrink-0">
          <div className="p-4 border-b flex items-center justify-between shrink-0">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              Sources
            </h3>
            <Badge variant="secondary" className="text-xs">{sources.length}</Badge>
          </div>
          
          <div className="flex-1 overflow-auto p-4 space-y-3">
            {sources.map((source) => (
              <Card 
                key={source.id}
                className={`p-4 cursor-pointer transition-all ${
                  source.active ? 'bg-primary/10 border-primary/20' : 'bg-muted/30'
                }`}
                onClick={() => setSources(sources.map(s => s.id === source.id ? { ...s, active: !s.active } : s))}
              >
                <div className="flex items-start gap-3">
                  <FileText className={`w-5 h-5 ${source.active ? 'text-primary' : 'text-muted-foreground'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{source.name}</p>
                    {source.active && <Badge variant="secondary" className="mt-2 text-xs">Active</Badge>}
                  </div>
                  {source.type !== 'script' && (
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={(e) => {
                      e.stopPropagation()
                      setSources(sources.filter(s => s.id !== source.id))
                    }}>
                      <X className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              </Card>
            ))}
            <Button variant="outline" size="sm" className="w-full" onClick={() => setShowAddSourceModal(true)}>
              Add Source
            </Button>
          </div>
        </div>
      )}

      {/* CENTER */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="px-6 py-3 border-b bg-card/50 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setShowSources(!showSources)}>
                <PanelLeftClose className={`w-4 h-4 ${!showSources ? 'rotate-180' : ''}`} />
              </Button>
              <div>
                <h2 className="text-lg font-bold">Script Editor</h2>
                <p className="text-xs text-muted-foreground">{wordCount} words</p>
              </div>
            </div>
            
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleGetInlineSuggestion} disabled={loading}>
                <Wand2 className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportPDF}>
                <Download className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={handleGenerateAudio} disabled={generatingAudio}>
                {generatingAudio ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radio className="w-4 h-4" />}
              </Button>
              <Button variant="default" size="sm" onClick={handleGenerateVideos} disabled={generatingVideos}>
                {generatingVideos ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setShowStudio(!showStudio)}>
                <PanelRightClose className={`w-4 h-4 ${!showStudio ? 'rotate-180' : ''}`} />
              </Button>
            </div>
          </div>
        </div>

        {/* Editor */}
        <div className="flex-1 overflow-auto p-8 bg-gradient-to-b from-background to-muted/10">
          <div className="max-w-4xl mx-auto">
            <Textarea
              ref={editorRef}
              value={scriptContent}
              onChange={(e) => {
                onScriptChange(e.target.value)
                setCursorPosition(e.target.selectionStart)
              }}
              className="min-h-[700px] font-mono text-sm leading-relaxed resize-none border-none focus-visible:ring-0 bg-transparent p-8"
              placeholder="INT. LOCATION - TIME"
            />
          </div>
        </div>
      </div>

      {/* RIGHT SIDEBAR - RESIZABLE */}
      {showStudio && (
        <>
          {/* Resize handle */}
          <div 
            className="w-1 bg-border hover:bg-primary cursor-col-resize flex-shrink-0 relative group"
            onMouseDown={startResize}
          >
            <div className="absolute inset-0 w-4 -left-1.5" />
          </div>

          <div className="bg-card/50 flex flex-col shrink-0" style={{ width: `${studioWidth}px` }}>
            {/* Tabs */}
            <div className="border-b bg-muted/30 flex shrink-0">
              {['chat', 'video', 'audio'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveStudioTab(tab as any)}
                  className={`flex-1 px-4 py-3 text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                    activeStudioTab === tab ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                  }`}
                >
                  {tab === 'video' && <Film className="w-4 h-4" />}
                  {tab === 'audio' && <Radio className="w-4 h-4" />}
                  {tab === 'chat' && <MessageSquare className="w-4 h-4" />}
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            {/* CHAT */}
            {activeStudioTab === 'chat' && (
              <div className="flex-1 flex flex-col min-h-0">
                <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                  {chatMessages.length === 0 ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center max-w-xs">
                        <MessageSquare className="w-12 h-12 mx-auto mb-3 text-primary opacity-50" />
                        <p className="text-sm font-medium mb-2">AI Assistant</p>
                        <p className="text-xs text-muted-foreground">Ask or request changes</p>
                      </div>
                    </div>
                  ) : (
                    chatMessages.map((msg, idx) => (
                      <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${
                          msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                        }`}>
                          {msg.content}
                        </div>
                      </div>
                    ))
                  )}
                  {loading && <div className="flex gap-2 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" />Thinking...</div>}
                </div>
                
                <div className="p-4 border-t bg-muted/30 shrink-0">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleChatSend()}
                      placeholder="Ask or request changes..."
                      className="flex-1 px-4 py-2 text-sm bg-background border rounded-full focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <Button size="sm" onClick={handleChatSend} disabled={loading || !chatInput.trim()} className="h-10 w-10 p-0 rounded-full shrink-0">
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* VIDEO */}
            {activeStudioTab === 'video' && (
              <div className="flex-1 overflow-auto p-6">
                <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
                  <Film className="w-5 h-5 text-primary" />
                  Scene Videos
                </h3>
                <p className="text-sm text-muted-foreground mb-4">8-second clips per scene</p>
                
                {generatedVideos.length === 0 && !generatingVideos && (
                  <Card className="p-8 bg-primary/5 text-center">
                    <Film className="w-12 h-12 mx-auto mb-3 text-primary opacity-50" />
                    <p className="text-sm">Generate videos to visualize scenes</p>
                  </Card>
                )}

                {generatingVideos && (
                  <Card className="p-8 text-center">
                    <Loader2 className="w-12 h-12 mx-auto mb-3 animate-spin text-primary" />
                    <p className="text-sm">Generating videos...</p>
                  </Card>
                )}

                <div className="space-y-4">
                  {generatedVideos.map((video, idx) => (
                    <Card key={idx}>
                      <div className="p-3 bg-primary/10 border-b flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-primary-foreground">
                          {video.sceneId}
                        </div>
                        <h4 className="text-sm font-semibold flex-1">{video.sceneTitle}</h4>
                        <Badge className="text-xs">{video.status}</Badge>
                      </div>
                      {video.videoUrl && (
                        <>
                          <video src={video.videoUrl} controls className="w-full aspect-video bg-black" />
                          <div className="p-3">
                            <Button size="sm" variant="outline" className="w-full" onClick={() => {
                              const a = document.createElement('a')
                              a.href = video.videoUrl!
                              a.download = `scene-${video.sceneId}.mp4`
                              a.click()
                            }}>
                              <Download className="w-3 h-3 mr-2" />
                              Download
                            </Button>
                          </div>
                        </>
                      )}
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* AUDIO */}
            {activeStudioTab === 'audio' && (
              <div className="flex-1 overflow-auto p-6">
                <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
                  <Radio className="w-5 h-5 text-primary" />
                  Audio Overview
                </h3>
                <p className="text-sm text-muted-foreground mb-4">Multi-voice narration</p>

                {!audioUrl && !generatingAudio && (
                  <Card className="p-8 bg-purple-500/5 text-center">
                    <Volume2 className="w-12 h-12 mx-auto mb-3 text-purple-500 opacity-50" />
                    <p className="text-sm">Generate multi-voice audio</p>
                  </Card>
                )}

                {generatingAudio && (
                  <Card className="p-8 text-center">
                    <Loader2 className="w-12 h-12 mx-auto mb-3 animate-spin text-purple-500" />
                    <p className="text-sm">Generating audio...</p>
                  </Card>
                )}

                {audioUrl && audioUrl !== 'demo-audio' && (
                  <Card className="p-4 bg-accent/10">
                    <div className="flex items-center gap-3 mb-3">
                      <Volume2 className="w-10 h-10 rounded-full bg-accent/20 p-2 text-accent" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">Audio Ready</p>
                        <p className="text-xs text-muted-foreground">Multi-voice</p>
                      </div>
                    </div>
                    <audio ref={audioRef} src={audioUrl} onTimeUpdate={() => {
                      if (audioRef.current) {
                        setAudioProgress((audioRef.current.currentTime / audioRef.current.duration) * 100 || 0)
                      }
                    }} onEnded={() => setIsPlaying(false)} />
                    <div className="mb-3">
                      <div className="h-1.5 bg-muted rounded-full">
                        <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${audioProgress}%` }} />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => {
                        if (!audioRef.current) return
                        if (isPlaying) audioRef.current.pause()
                        else audioRef.current.play()
                        setIsPlaying(!isPlaying)
                      }} className="flex-1">
                        {isPlaying ? <><Pause className="w-4 h-4 mr-1" />Pause</> : <><Play className="w-4 h-4 mr-1" />Play</>}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => {
                        const a = document.createElement('a')
                        a.href = audioUrl
                        a.download = 'audio.mp3'
                        a.click()
                      }}>
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </Card>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Modals */}
      {inlineSuggestion && !suggestedChange && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 max-w-2xl w-full mx-4 z-40">
          <Card className="p-4 bg-accent/95 backdrop-blur border-accent shadow-2xl">
            <div className="flex items-start gap-3">
              <Lightbulb className="w-5 h-5 text-accent-foreground mt-1" />
              <div className="flex-1">
                <p className="text-xs font-semibold mb-2 text-accent-foreground">Suggestion:</p>
                <p className="text-sm mb-3 text-accent-foreground">{inlineSuggestion}</p>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => {
                    onScriptChange(scriptContent.substring(0, cursorPosition) + '\n\n' + inlineSuggestion + scriptContent.substring(cursorPosition))
                    setInlineSuggestion(null)
                  }}>Apply</Button>
                  <Button size="sm" variant="ghost" onClick={() => setInlineSuggestion(null)}>Dismiss</Button>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {suggestedChange && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-6xl max-h-[90vh] bg-background flex flex-col">
            <div className="p-6 border-b shrink-0">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  AI Changes
                </h3>
                <Button variant="ghost" size="sm" onClick={() => setSuggestedChange(null)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="mt-3 p-3 bg-accent/10 rounded">
                <p className="text-sm">{suggestedChange.reason}</p>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-semibold mb-2">Original:</h4>
                  <pre className="text-xs whitespace-pre-wrap font-mono p-4 bg-muted/50 rounded max-h-[500px] overflow-auto">{suggestedChange.original}</pre>
                </div>
                <div>
                  <h4 className="text-sm font-semibold mb-2">Suggested:</h4>
                  <pre className="text-xs whitespace-pre-wrap font-mono p-4 bg-accent/10 rounded max-h-[500px] overflow-auto">{suggestedChange.replacement}</pre>
                </div>
              </div>
            </div>
            <div className="p-6 border-t shrink-0 flex gap-2">
              <Button onClick={() => {
                onScriptChange(suggestedChange.replacement)
                setSuggestedChange(null)
                alert('✅ Applied!')
              }} className="flex-1">Apply</Button>
              <Button variant="outline" onClick={() => setSuggestedChange(null)} className="flex-1">Reject</Button>
            </div>
          </Card>
        </div>
      )}

      {showAddSourceModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-96 bg-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Add Source</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowAddSourceModal(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <input ref={fileUploadRef} type="file" accept=".pdf,.txt,.doc,.docx,.md" onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleAddSource(file)
            }} className="hidden" />
            <Button variant="outline" className="w-full" onClick={() => fileUploadRef.current?.click()} disabled={uploadingSource}>
              {uploadingSource ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Uploading...</> : 'Choose File'}
            </Button>
          </Card>
        </div>
      )}
    </div>
  )
}
