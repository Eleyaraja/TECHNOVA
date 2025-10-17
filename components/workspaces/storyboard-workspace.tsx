"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import { extractScenesFromScript } from "@/lib/script-utils"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { 
  Plus, Trash2, Wand2, Download, Edit2, X, Check, 
  Loader2, Sparkles, Copy, FileDown, Grid3x3, List
} from "lucide-react"

interface StoryboardNode {
  id: string
  title: string
  description: string
  imageUrl: string | null
  imageGenerated: boolean
  generating: boolean
}

interface StoryboardWorkspaceProps {
  scriptContent?: string
}

export default function StoryboardWorkspace({ scriptContent = "" }: StoryboardWorkspaceProps) {
  const params = useParams()
  const projectId = (params?.projectId as string) || ''
  
  const [nodes, setNodes] = useState<StoryboardNode[]>([])
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [editingNode, setEditingNode] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [generatingAll, setGeneratingAll] = useState(false)

  // Load existing scenes from Supabase on mount
  useEffect(() => {
    loadScenesFromDatabase()
  }, [projectId])

  // Also update when script changes
  useEffect(() => {
    if (scriptContent && scriptContent.trim()) {
      const extractedScenes = extractScenesFromScript(scriptContent)
      
      const storyboardNodes: StoryboardNode[] = extractedScenes.map((scene: any) => ({
        id: `scene-${scene.id}`,
        title: scene.title,
        description: scene.description,
        imageUrl: null,
        imageGenerated: false,
        generating: false,
      }))
      
      setNodes(storyboardNodes)
    }
  }, [scriptContent])

  const loadScenesFromDatabase = async () => {
    if (!projectId) return

    try {
      const { data, error } = await supabase
        .from('scenes')
        .select('*')
        .eq('project_id', projectId)
        .order('order_index')

      if (data && data.length > 0) {
        const loadedNodes: StoryboardNode[] = data.map((scene: any) => ({
          id: scene.id,
          title: scene.title,
          description: scene.description,
          imageUrl: scene.image_url,
          imageGenerated: !!scene.image_url,
          generating: false,
        }))
        setNodes(loadedNodes)
      }
    } catch (err) {
      console.error('Error loading scenes:', err)
    }
  }

  const addNode = () => {
    const newNode: StoryboardNode = {
      id: `node-${Date.now()}`,
      title: "New Scene",
      description: "Describe your scene here for AI image generation",
      imageUrl: null,
      imageGenerated: false,
      generating: false,
    }
    setNodes([...nodes, newNode])
  }

  const deleteNode = (id: string) => {
    if (confirm('Delete this scene?')) {
      setNodes(nodes.filter((n) => n.id !== id))
      // Also delete from database
      if (projectId) {
        supabase.from('scenes').delete().eq('id', id).then()
      }
    }
  }

  const duplicateNode = (id: string) => {
    const node = nodes.find(n => n.id === id)
    if (node) {
      const newNode = {
        ...node,
        id: `node-${Date.now()}`,
        title: node.title + ' (Copy)',
        imageGenerated: false,
        imageUrl: null,
      }
      setNodes([...nodes, newNode])
    }
  }

  const startEdit = (node: StoryboardNode) => {
    setEditingNode(node.id)
    setEditTitle(node.title)
    setEditDescription(node.description)
  }

  const saveEdit = async () => {
    if (editingNode) {
      setNodes(nodes.map(n => 
        n.id === editingNode 
          ? { ...n, title: editTitle, description: editDescription }
          : n
      ))

      // Save to database
      if (projectId) {
        await supabase
          .from('scenes')
          .upsert({
            id: editingNode,
            project_id: projectId,
            title: editTitle,
            description: editDescription,
            order_index: nodes.findIndex(n => n.id === editingNode)
          })
      }

      setEditingNode(null)
    }
  }

  const generateImage = async (id: string) => {
    const node = nodes.find(n => n.id === id)
    if (!node) return

    setNodes(nodes.map(n => n.id === id ? { ...n, generating: true } : n))

    try {
      const response = await fetch('/api/generate-storyboard-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          description: node.description,
          title: node.title
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate image')
      }

      // Save to database
      if (projectId) {
        const { error: dbError } = await supabase
          .from('scenes')
          .upsert({
            id: node.id,
            project_id: projectId,
            title: node.title,
            description: node.description,
            image_url: data.imageUrl,
            order_index: nodes.findIndex(n => n.id === id)
          })
        
        if (dbError) console.error("DB save error:", dbError)
      }

      setNodes(nodes.map(n => 
        n.id === id 
          ? { 
              ...n, 
              imageUrl: data.imageUrl, 
              imageGenerated: true, 
              generating: false 
            }
          : n
      ))

    } catch (error: any) {
      console.error('Image generation error:', error)
      alert('Error: ' + error.message)
      setNodes(nodes.map(n => n.id === id ? { ...n, generating: false } : n))
    }
  }

  const generateAllImages = async () => {
    setGeneratingAll(true)
    for (const node of nodes) {
      if (!node.imageGenerated) {
        await generateImage(node.id)
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }
    setGeneratingAll(false)
  }

  const exportStoryboard = () => {
    const data = JSON.stringify(nodes, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'storyboard.json'
    a.click()
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Header */}
      <div className="border-b bg-card/50 backdrop-blur-sm px-6 py-4 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Storyboard</h2>
            <p className="text-sm text-muted-foreground">
              {nodes.length} scenes • {nodes.filter(n => n.imageGenerated).length} images generated
            </p>
          </div>
          
          <div className="flex gap-2">
            <div className="flex border rounded-lg overflow-hidden">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="rounded-none"
              >
                <Grid3x3 className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="rounded-none"
              >
                <List className="w-4 h-4" />
              </Button>
            </div>

            <Button 
              variant="outline" 
              size="sm"
              onClick={generateAllImages}
              disabled={generatingAll || nodes.length === 0}
              className="gap-2"
            >
              {generatingAll ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate All
                </>
              )}
            </Button>

            <Button variant="outline" size="sm" onClick={exportStoryboard} className="gap-2">
              <FileDown className="w-4 h-4" />
              Export
            </Button>

            <Button onClick={addNode} className="gap-2 bg-primary">
              <Plus className="w-4 h-4" />
              Add Scene
            </Button>
          </div>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 overflow-auto p-6">
        {nodes.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <Card className="p-12 text-center max-w-md bg-card">
              <Sparkles className="w-16 h-16 mx-auto mb-4 text-primary opacity-50" />
              <h3 className="text-lg font-bold mb-2">No Scenes Yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Write your script first, or manually add scenes here
              </p>
              <Button onClick={addNode} className="gap-2">
                <Plus className="w-4 h-4" />
                Add First Scene
              </Button>
            </Card>
          </div>
        ) : (
          <div className={viewMode === 'grid' 
            ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" 
            : "space-y-4 max-w-4xl mx-auto"
          }>
            {nodes.map((node) => (
              <Card key={node.id} className={`bg-card border-border p-4 flex ${viewMode === 'list' ? 'flex-row gap-4' : 'flex-col'}`}>
                <div className={`${viewMode === 'list' ? 'w-64 shrink-0' : 'w-full'} aspect-video bg-muted rounded-lg mb-4 flex items-center justify-center relative overflow-hidden group`}>
                  {node.generating ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-primary/5">
                      <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
                      <p className="text-xs text-muted-foreground">Generating...</p>
                    </div>
                  ) : node.imageGenerated && node.imageUrl ? (
                    <>
                      <img 
                        src={node.imageUrl} 
                        alt={node.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => generateImage(node.id)}
                        >
                          <Wand2 className="w-4 h-4 mr-1" />
                          Regenerate
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            const a = document.createElement('a')
                            a.href = node.imageUrl!
                            a.download = `${node.title}.png`
                            a.click()
                          }}
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      </div>
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => generateImage(node.id)}
                    >
                      <Wand2 className="w-4 h-4" />
                      Generate Image
                    </Button>
                  )}

                  {node.imageGenerated && !node.generating && (
                    <Badge className="absolute top-2 right-2 bg-green-500">
                      <Check className="w-3 h-3 mr-1" />
                      Generated
                    </Badge>
                  )}
                </div>

                <div className="flex-1 flex flex-col">
                  {editingNode === node.id ? (
                    <div className="space-y-2 flex-1">
                      <Input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Scene title"
                        className="font-semibold"
                      />
                      <Textarea
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder="Scene description for AI"
                        className="flex-1 min-h-[80px]"
                      />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={saveEdit} className="flex-1">
                          <Check className="w-4 h-4 mr-1" />
                          Save
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingNode(null)}>
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-lg">{node.title}</h3>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => startEdit(node)}
                        >
                          <Edit2 className="w-3 h-3" />
                        </Button>
                      </div>
                      <p className="text-sm text-muted-foreground mb-4 flex-1 line-clamp-3">
                        {node.description}
                      </p>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => generateImage(node.id)}
                          disabled={node.generating}
                        >
                          {node.imageGenerated ? 'Regenerate' : 'Generate'}
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => duplicateNode(node.id)}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => deleteNode(node.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </Card>
            ))}

            <Card 
              className="bg-muted/30 border-dashed border-2 border-muted-foreground/20 p-8 flex items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={addNode}
            >
              <div className="text-center">
                <Plus className="w-12 h-12 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm font-medium">Add New Scene</p>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
