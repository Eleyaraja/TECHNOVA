"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { 
  Play, Pause, Volume2, MessageCircle, Upload, Loader2,
  Youtube, Link as LinkIcon, FileAudio, Wand2, ArrowRight,
  Download, Copy, Sparkles
} from "lucide-react"

interface TranscriptLine {
  timestamp: string
  speaker: string
  text: string
}

interface TranscriptsWorkspaceProps {
  onSwitchToScript?: () => void
}

export default function TranscriptsWorkspace({ onSwitchToScript }: TranscriptsWorkspaceProps) {
  const [file, setFile] = useState<File | null>(null)
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [showAssistant, setShowAssistant] = useState(false)
  const [loading, setLoading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('')
  const [transcript, setTranscript] = useState('')
  const [transcriptLines, setTranscriptLines] = useState<TranscriptLine[]>([])
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [inputMode, setInputMode] = useState<'file' | 'youtube'>('file')
  
  // Script generation
  const [generatedScript, setGeneratedScript] = useState<string | null>(null)
  const [generatingScript, setGeneratingScript] = useState(false)
  
  const audioRef = useRef<HTMLAudioElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      const url = URL.createObjectURL(selectedFile)
      setAudioUrl(url)
    }
  }

  const handleUploadAndTranscribe = async () => {
    if (!file) {
      alert('Please select a file first')
      return
    }

    setLoading(true)
    setUploadStatus('Uploading file...')

    try {
      const formData = new FormData()
      formData.append('file', file)
      
      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })
      const uploadData = await uploadRes.json()
      
      if (!uploadRes.ok) {
        throw new Error(uploadData.error || 'Upload failed')
      }

      setUploadStatus('Transcribing audio...')

      const transcribeRes = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: uploadData.filename }),
      })
      
      const transcribeData = await transcribeRes.json()
      
      if (!transcribeRes.ok) {
        throw new Error(transcribeData.error || 'Transcription failed')
      }

      if (!transcribeData.transcript?.text) {
        throw new Error('No transcript returned')
      }

      const fullText = transcribeData.transcript.text
      setTranscript(fullText)
      setUploadStatus('✅ Complete!')

      processTranscriptSegments(transcribeData.transcript.segments || [], fullText)

    } catch (error: any) {
      console.error('Error:', error)
      alert('Error: ' + error.message)
      setUploadStatus('Error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleYoutubeTranscribe = async () => {
    if (!youtubeUrl.trim()) {
      alert('Please enter a YouTube URL')
      return
    }

    setLoading(true)
    setUploadStatus('Downloading YouTube audio...')

    try {
      const transcribeRes = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ youtubeUrl }),
      })
      
      const transcribeData = await transcribeRes.json()
      
      if (!transcribeRes.ok) {
        throw new Error(transcribeData.error || 'Transcription failed')
      }

      const fullText = transcribeData.transcript.text
      setTranscript(fullText)
      setUploadStatus('✅ Complete!')

      processTranscriptSegments(transcribeData.transcript.segments || [], fullText)

    } catch (error: any) {
      console.error('Error:', error)
      alert('Error: ' + error.message)
      setUploadStatus('Error occurred')
    } finally {
      setLoading(false)
    }
  }

  const processTranscriptSegments = (segments: any[], fallbackText: string) => {
    if (segments && segments.length > 0) {
      const lines: TranscriptLine[] = segments.map((seg, idx) => ({
        timestamp: formatTime(seg.start || idx * 5),
        speaker: idx % 2 === 0 ? 'Speaker A' : 'Speaker B',
        text: seg.text?.trim() || '',
      }))
      setTranscriptLines(lines)
    } else {
      const sentences = fallbackText.match(/[^.!?]+[.!?]+/g) || [fallbackText]
      const lines: TranscriptLine[] = sentences.map((sentence, idx) => ({
        timestamp: formatTime(idx * 5),
        speaker: idx % 2 === 0 ? 'Speaker A' : 'Speaker B',
        text: sentence.trim(),
      }))
      setTranscriptLines(lines)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // Generate Script from Transcript
  const generateScriptFromTranscript = async () => {
    if (!transcript) {
      alert('No transcript available')
      return
    }

    setGeneratingScript(true)
    try {
      const response = await fetch('/api/generate-script-from-transcript', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate script')
      }

      setGeneratedScript(data.script)
      alert('✅ Script generated! Click "Open in Script Editor" to continue.')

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
      title: 'Generated from Transcript',
      timestamp: Date.now()
    }))

    if (onSwitchToScript) {
      onSwitchToScript()
    } else {
      alert('✅ Script saved! Switch to Script tab to edit it.')
    }
  }

  const togglePlayPause = () => {
    if (!audioRef.current) return
    
    if (isPlaying) {
      audioRef.current.pause()
    } else {
      audioRef.current.play()
    }
    setIsPlaying(!isPlaying)
  }

  const handleAudioTimeUpdate = () => {
    if (!audioRef.current) return
    const progress = (audioRef.current.currentTime / audioRef.current.duration) * 100
    setCurrentTime(progress || 0)
  }

  return (
    <div className="flex h-full bg-background">
      {/* LEFT SIDEBAR */}
      <div className="w-80 border-r border-border bg-card p-6 flex flex-col shrink-0">
        <h2 className="text-lg font-semibold mb-4">Media Source</h2>

        {/* Input Mode Toggle */}
        <div className="flex gap-2 mb-4">
          <Button
            variant={inputMode === 'file' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setInputMode('file')}
            className="flex-1"
          >
            <FileAudio className="w-4 h-4 mr-1" />
            File
          </Button>
          <Button
            variant={inputMode === 'youtube' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setInputMode('youtube')}
            className="flex-1"
          >
            <Youtube className="w-4 h-4 mr-1" />
            YouTube
          </Button>
        </div>

        {/* File Upload */}
        {inputMode === 'file' && (
          <Card className="p-4 bg-muted mb-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,video/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button
              variant="outline"
              className="w-full mb-3"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
            >
              <Upload className="w-4 h-4 mr-2" />
              {file ? file.name.substring(0, 20) + '...' : 'Select Audio/Video'}
            </Button>

            <Button
              className="w-full bg-primary"
              onClick={handleUploadAndTranscribe}
              disabled={!file || loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Transcribe
                </>
              )}
            </Button>
          </Card>
        )}

        {/* YouTube URL */}
        {inputMode === 'youtube' && (
          <Card className="p-4 bg-muted mb-4">
            <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-background border rounded-lg">
              <LinkIcon className="w-4 h-4 text-muted-foreground" />
              <Input
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className="border-none focus-visible:ring-0 p-0 h-auto bg-transparent"
              />
            </div>

            <Button
              className="w-full bg-red-600 hover:bg-red-700"
              onClick={handleYoutubeTranscribe}
              disabled={!youtubeUrl || loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Youtube className="w-4 h-4 mr-2" />
                  Transcribe YouTube
                </>
              )}
            </Button>
          </Card>
        )}

        {uploadStatus && (
          <Badge variant="secondary" className="mb-4 justify-center py-2">
            {uploadStatus}
          </Badge>
        )}

        <Separator className="my-4" />

        {/* Audio Player */}
        <Card className="p-4 bg-muted mb-4">
          <div className="aspect-video bg-background rounded-lg flex items-center justify-center mb-4">
            <div className="text-center">
              <Volume2 className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                {audioUrl ? 'Audio Loaded' : 'No Audio'}
              </p>
            </div>
          </div>

          {audioUrl && (
            <audio
              ref={audioRef}
              src={audioUrl}
              onTimeUpdate={handleAudioTimeUpdate}
              onEnded={() => setIsPlaying(false)}
            />
          )}

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={togglePlayPause}
                disabled={!audioUrl}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </Button>
              <div className="flex-1 h-2 bg-background rounded-full">
                <div
                  className="h-full bg-primary rounded-full transition-all"
                  style={{ width: `${currentTime}%` }}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground text-center">
              {audioRef.current && audioRef.current.duration
                ? `${Math.floor(audioRef.current.currentTime / 60)}:${Math.floor(audioRef.current.currentTime % 60).toString().padStart(2, '0')} / ${Math.floor(audioRef.current.duration / 60)}:${Math.floor(audioRef.current.duration % 60).toString().padStart(2, '0')}`
                : '0:00 / 0:00'}
            </p>
          </div>
        </Card>

        <Separator className="my-4" />

        {/* Script Generation */}
        {transcript && (
          <Card className="p-4 bg-gradient-to-r from-primary/10 to-purple-500/10 border-primary/20">
            <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-primary" />
              Generate Script
            </h3>
            <p className="text-xs text-muted-foreground mb-3">
              Transform transcript into screenplay format
            </p>
            <Button
              className="w-full"
              onClick={generateScriptFromTranscript}
              disabled={generatingScript}
            >
              {generatingScript ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Script
                </>
              )}
            </Button>
          </Card>
        )}
      </div>

      {/* RIGHT CONTENT */}
      <div className="flex-1 overflow-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Transcript</h2>
          {transcript && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(transcript)}>
                <Copy className="w-4 h-4 mr-1" />
                Copy
              </Button>
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4 mr-1" />
                Export
              </Button>
            </div>
          )}
        </div>

        {/* Generated Script Preview */}
        {generatedScript && (
          <Card className="p-6 mb-6 bg-card border-border animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                Generated Script Preview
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

        {transcriptLines.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <Sparkles className="w-16 h-16 text-muted-foreground opacity-50 mb-4" />
            <p className="text-muted-foreground mb-2 font-medium">No transcript yet</p>
            <p className="text-sm text-muted-foreground">
              Upload a file or paste a YouTube URL to get started
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {transcriptLines.map((line, idx) => (
              <div key={idx} className="flex gap-4 pb-4 border-b border-border">
                <div className="text-sm font-mono text-muted-foreground min-w-fit">
                  {line.timestamp}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-primary mb-1">{line.speaker}</p>
                  <p className="text-sm text-foreground leading-relaxed">{line.text}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
