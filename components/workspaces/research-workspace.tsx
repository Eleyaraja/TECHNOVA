"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { 
  Plus, X, ExternalLink, Save, Search, Loader2, 
  FileText, Link, Sparkles, Download, Copy, BookmarkPlus,
  Globe, Clock, Tag, Brain, Zap, TrendingUp,
  MessageSquare, Volume2, Mic, ArrowRight,
  AlignLeft, Eye, Film, Wand2, Send
} from "lucide-react"

interface Tab {
  id: string
  title: string
  url: string
  type: "article" | "image" | "video" | "web"
  content?: string
  summary?: string
  keywords?: string[]
  sentiment?: string
  readTime?: number
  scraped: boolean
  entities?: string[]
  relatedTopics?: string[]
}

interface SavedItem {
  id: string
  title: string
  content: string
  url: string
  timestamp: number
  tags: string[]
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface ResearchWorkspaceProps {
  onSwitchToScript?: () => void
}

export default function ResearchWorkspace({ onSwitchToScript }: ResearchWorkspaceProps) {
  const [tabs, setTabs] = useState<Tab[]>([
    {
      id: "1",
      title: "New Research",
      url: "",
      type: "web",
      scraped: false,
    },
  ])
  const [activeTabId, setActiveTabId] = useState("1")
  const [showInspector, setShowInspector] = useState(true)
  const [urlInput, setUrlInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [savedItems, setSavedItems] = useState<SavedItem[]>([])
  const [analyzing, setAnalyzing] = useState(false)
  
  // AI Chat
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState("")
  const [chatting, setChatting] = useState(false)
  const chatScrollRef = useRef<HTMLDivElement>(null)
  
  // Script Generation
  const [generatingScript, setGeneratingScript] = useState(false)
  const [generatedScript, setGeneratedScript] = useState<string | null>(null)
  
  // Reading
  const [readingMode, setReadingMode] = useState<'normal' | 'focus' | 'speed'>('normal')
  const [isReading, setIsReading] = useState(false)

  const activeTab = tabs.find((t) => t.id === activeTabId)

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight
    }
  }, [chatMessages])

  const addTab = () => {
    const newTab: Tab = {
      id: Date.now().toString(),
      title: "New Research",
      url: "",
      type: "web",
      scraped: false,
    }
    setTabs([...tabs, newTab])
    setActiveTabId(newTab.id)
    setUrlInput("")
    setChatMessages([])
    setGeneratedScript(null)
  }

  const closeTab = (id: string) => {
    if (tabs.length === 1) return
    const newTabs = tabs.filter((t) => t.id !== id)
    setTabs(newTabs)
    if (activeTabId === id && newTabs.length > 0) {
      setActiveTabId(newTabs[0].id)
    }
  }

  const scrapeUrl = async () => {
    if (!urlInput.trim() || !activeTab) return

    setLoading(true)
    try {
      const response = await fetch('/api/scrape-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlInput }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to scrape')
      }

      const updatedTab = {
        ...activeTab,
        url: urlInput,
        title: data.title || 'Untitled',
        content: data.content || '',
        scraped: true,
        readTime: Math.ceil((data.content?.split(' ').length || 0) / 200)
      }

      setTabs(tabs.map(t => t.id === activeTab.id ? updatedTab : t))
      setLoading(false)
      
      if (data.content) {
        analyzeContent(data.content)
      }

    } catch (error: any) {
      alert('Error: ' + error.message)
      setLoading(false)
    }
  }

  const analyzeContent = async (content: string) => {
    if (!content) return

    setAnalyzing(true)
    try {
      const response = await fetch('/api/analyze-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })

      const data = await response.json()

      if (!response.ok) throw new Error(data.error)

      setTabs(prevTabs => prevTabs.map(t => 
        t.id === activeTabId 
          ? {
              ...t,
              summary: data.summary,
              keywords: data.keywords || [],
              sentiment: data.sentiment || 'Neutral',
              entities: data.entities || [],
              relatedTopics: data.relatedTopics || [],
            }
          : t
      ))

    } catch (error: any) {
      console.error('Analysis error:', error)
    } finally {
      setAnalyzing(false)
    }
  }

  const generateScriptFromResearch = async () => {
    if (!activeTab?.content) {
      alert('No content to generate script from')
      return
    }

    setGeneratingScript(true)
    try {
      const response = await fetch('/api/generate-script-from-research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content: activeTab.content,
          title: activeTab.title,
          keywords: activeTab.keywords || []
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate script')
      }

      setGeneratedScript(data.script)
      alert('✅ Script generated! Click "Open in Script Editor" to continue working on it.')

    } catch (error: any) {
      console.error('Script generation error:', error)
      alert('Error: ' + error.message)
    } finally {
      setGeneratingScript(false)
    }
  }

  const sendToScriptWorkspace = () => {
    if (!generatedScript) return

    localStorage.setItem('pendingScript', JSON.stringify({
      content: generatedScript,
      title: activeTab?.title || 'Generated Script',
      timestamp: Date.now()
    }))

    if (onSwitchToScript) {
      onSwitchToScript()
    } else {
      alert('✅ Script saved! Switch to Script tab to edit it.')
    }
  }

  const sendChatMessage = async () => {
    if (!chatInput.trim() || !activeTab?.content) return

    const userMsg = chatInput
    setChatInput('')
    setChatMessages([...chatMessages, { role: 'user', content: userMsg }])
    setChatting(true)

    try {
      const response = await fetch('/api/research-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content: activeTab.content,
          message: userMsg,
          history: chatMessages
        }),
      })

      const data = await response.json()
      setChatMessages(prev => [...prev, { role: 'assistant', content: data.response }])
    } catch (error) {
      setChatMessages(prev => [...prev, { role: 'assistant', content: 'Error getting response' }])
    } finally {
      setChatting(false)
    }
  }

  const readAloud = () => {
    if (!activeTab?.content) return
    
    if (isReading) {
      window.speechSynthesis.cancel()
      setIsReading(false)
      return
    }

    const utterance = new SpeechSynthesisUtterance(activeTab.content)
    utterance.rate = 1.0
    utterance.onend = () => setIsReading(false)
    window.speechSynthesis.speak(utterance)
    setIsReading(true)
  }

  const saveToMoodboard = () => {
    if (!activeTab?.content) return

    const newItem: SavedItem = {
      id: Date.now().toString(),
      title: activeTab.title,
      content: activeTab.content,
      url: activeTab.url,
      timestamp: Date.now(),
      tags: activeTab.keywords || []
    }

    setSavedItems([...savedItems, newItem])
    alert('✅ Saved!')
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Tab Bar */}
      <div className="flex items-center gap-2 border-b bg-card/50 backdrop-blur-sm px-4 py-2 shrink-0">
        <div className="flex flex-1 gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={`flex items-center gap-2 px-3 py-2 rounded-t-lg border border-b-0 cursor-pointer transition-all ${
                activeTabId === tab.id
                  ? "bg-background border-border shadow-sm"
                  : "bg-card/50 border-transparent hover:bg-muted/50"
              }`}
              onClick={() => setActiveTabId(tab.id)}
            >
              <Globe className="w-3 h-3 text-muted-foreground" />
              <span className="text-sm truncate max-w-[150px]">{tab.title}</span>
              {tabs.length > 1 && (
                <button onClick={(e) => { e.stopPropagation(); closeTab(tab.id) }} className="hover:text-foreground ml-1">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
        <Button variant="ghost" size="sm" onClick={addTab} className="h-8 w-8 p-0">
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 overflow-auto">
          {activeTab ? (
            <div className="p-6 space-y-4">
              {/* URL Input */}
              <Card className="p-4 bg-card border-border">
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-background border rounded-lg">
                    <Globe className="w-4 h-4 text-muted-foreground" />
                    <Input
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && scrapeUrl()}
                      placeholder="Paste any URL (articles, research, inspiration...)"
                      className="border-none focus-visible:ring-0 p-0 h-auto bg-transparent"
                    />
                  </div>
                  <Button onClick={scrapeUrl} disabled={loading} className="gap-2">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    Scrape
                  </Button>
                </div>
              </Card>

              {activeTab.scraped ? (
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h2 className="text-2xl font-bold mb-2">{activeTab.title}</h2>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground flex-wrap">
                        <div className="flex items-center gap-1">
                          <Link className="w-4 h-4" />
                          <a href={activeTab.url} target="_blank" className="hover:underline truncate max-w-md">
                            {activeTab.url}
                          </a>
                        </div>
                        {activeTab.readTime && (
                          <Badge variant="secondary" className="gap-1">
                            <Clock className="w-3 h-3" />
                            {activeTab.readTime} min
                          </Badge>
                        )}
                        {activeTab.sentiment && (
                          <Badge variant="outline" className="gap-1">
                            <TrendingUp className="w-3 h-3" />
                            {activeTab.sentiment}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={readAloud} className="gap-2">
                        {isReading ? <Volume2 className="w-4 h-4 animate-pulse" /> : <Mic className="w-4 h-4" />}
                        {isReading ? 'Stop' : 'Listen'}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(activeTab.content || '')}>
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Script Generation CTA */}
                  <Card className="p-4 bg-gradient-to-r from-primary/10 to-purple-500/10 border-primary/20">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold mb-1 flex items-center gap-2">
                          <Film className="w-5 h-5 text-primary" />
                          Turn This Into a Script
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          AI will analyze this content and generate a screenplay you can edit
                        </p>
                      </div>
                      <Button 
                        onClick={generateScriptFromResearch}
                        disabled={generatingScript}
                        className="gap-2 bg-gradient-to-r from-primary to-purple-500"
                      >
                        {generatingScript ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Wand2 className="w-4 h-4" />
                            Generate Script
                          </>
                        )}
                      </Button>
                    </div>
                  </Card>

                  {/* Generated Script Preview */}
                  {generatedScript && (
                    <Card className="p-6 bg-card border-border animate-in fade-in slide-in-from-bottom-4">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold flex items-center gap-2">
                          <Sparkles className="w-5 h-5 text-primary" />
                          Generated Script
                        </h3>
                        <Button onClick={sendToScriptWorkspace} className="gap-2">
                          Open in Script Editor
                          <ArrowRight className="w-4 h-4" />
                        </Button>
                      </div>
                      <div className="p-4 bg-muted/30 rounded-lg max-h-64 overflow-auto">
                        <pre className="text-xs font-mono whitespace-pre-wrap">
                          {generatedScript.substring(0, 500)}...
                        </pre>
                      </div>
                    </Card>
                  )}

                  {/* Reading Modes */}
                  <div className="flex gap-2">
                    {['normal', 'focus', 'speed'].map((mode) => (
                      <Button
                        key={mode}
                        variant={readingMode === mode ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setReadingMode(mode as any)}
                        className="capitalize"
                      >
                        {mode === 'normal' && <AlignLeft className="w-4 h-4 mr-1" />}
                        {mode === 'focus' && <Eye className="w-4 h-4 mr-1" />}
                        {mode === 'speed' && <Zap className="w-4 h-4 mr-1" />}
                        {mode}
                      </Button>
                    ))}
                  </div>

                  {/* Content */}
                  <Card className={`p-8 bg-card border-border ${readingMode === 'focus' ? 'max-w-3xl mx-auto' : ''}`}>
                    <div className={`prose prose-sm max-w-none ${readingMode === 'focus' ? 'text-lg leading-relaxed' : ''}`}>
                      <div className="whitespace-pre-wrap leading-relaxed">
                        {activeTab.content}
                      </div>
                    </div>
                  </Card>
                </div>
              ) : (
                <Card className="p-12 bg-muted/30 border-dashed border-2">
                  <div className="text-center max-w-md mx-auto">
                    <Search className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h3 className="text-xl font-bold mb-2">Start Researching</h3>
                    <p className="text-sm text-muted-foreground mb-6">
                      Extract content from any URL and generate scripts with AI
                    </p>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3 bg-background rounded-lg">
                        <Brain className="w-6 h-6 mx-auto mb-2 text-primary" />
                        <p className="font-medium">AI Analysis</p>
                      </div>
                      <div className="p-3 bg-background rounded-lg">
                        <Film className="w-6 h-6 mx-auto mb-2 text-primary" />
                        <p className="font-medium">Script Gen</p>
                      </div>
                      <div className="p-3 bg-background rounded-lg">
                        <MessageSquare className="w-6 h-6 mx-auto mb-2 text-primary" />
                        <p className="font-medium">AI Chat</p>
                      </div>
                      <div className="p-3 bg-background rounded-lg">
                        <Volume2 className="w-6 h-6 mx-auto mb-2 text-primary" />
                        <p className="font-medium">Read Aloud</p>
                      </div>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          ) : null}
        </div>

        {/* AI Inspector */}
        {showInspector && activeTab?.scraped && (
          <div className="w-[400px] border-l bg-card/50 backdrop-blur-sm flex flex-col shrink-0">
            <div className="p-4 border-b flex items-center justify-between shrink-0">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                AI Inspector
              </h3>
              <button onClick={() => setShowInspector(false)} className="hover:bg-muted rounded p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-4 space-y-4">
              {/* Summary */}
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <Brain className="w-4 h-4 text-primary" />
                  Summary
                </h4>
                {analyzing ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analyzing...
                  </div>
                ) : activeTab.summary ? (
                  <p className="text-sm text-muted-foreground leading-relaxed bg-muted/30 p-3 rounded-lg">
                    {activeTab.summary}
                  </p>
                ) : null}
              </div>

              <Separator />

              {/* Keywords */}
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-primary" />
                  Keywords
                </h4>
                {activeTab.keywords && activeTab.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {activeTab.keywords.map((keyword, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs">
                        {keyword}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              {/* AI Chat */}
              <div className="flex flex-col flex-1">
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  Ask AI
                </h4>
                
                <div ref={chatScrollRef} className="flex-1 max-h-64 overflow-auto space-y-2 mb-3">
                  {chatMessages.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic text-center py-4">
                      Ask about the content
                    </p>
                  ) : (
                    chatMessages.map((msg, idx) => (
                      <div key={idx} className={`text-xs p-2 rounded-lg ${
                        msg.role === 'user' ? 'bg-primary text-primary-foreground ml-4' : 'bg-muted mr-4'
                      }`}>
                        {msg.content}
                      </div>
                    ))
                  )}
                  {chatting && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Thinking...
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendChatMessage()}
                    placeholder="Ask anything..."
                    className="text-sm h-9"
                  />
                  <Button size="sm" onClick={sendChatMessage} disabled={chatting} className="h-9 w-9 p-0">
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <Separator />

              <Button onClick={saveToMoodboard} className="w-full gap-2">
                <BookmarkPlus className="w-4 h-4" />
                Save to Moodboard
              </Button>
            </div>

            {/* Saved Items */}
            {savedItems.length > 0 && (
              <>
                <Separator />
                <div className="p-4 shrink-0">
                  <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <Save className="w-4 h-4 text-primary" />
                    Saved ({savedItems.length})
                  </h4>
                  <div className="space-y-2 max-h-32 overflow-auto">
                    {savedItems.slice(-3).reverse().map((item) => (
                      <Card key={item.id} className="p-2 bg-muted/30 cursor-pointer hover:bg-muted/50">
                        <p className="text-xs font-medium truncate">{item.title}</p>
                      </Card>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
