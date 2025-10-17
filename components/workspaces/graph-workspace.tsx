"use client"

import { useState, useCallback, useMemo, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  MarkerType,
  Panel,
} from 'reactflow'
import 'reactflow/dist/style.css'
import {
  Network, Users, Film, Heart, Clock,
  Download, RefreshCw, Edit, ExternalLink,
  Sparkles, GitBranch
} from "lucide-react"

type GraphView = 'workflow' | 'characters' | 'emotional' | 'timeline' | 'scenes'

interface GraphWorkspaceProps {
  scriptContent?: string
  onSwitchToWorkspace?: (workspace: string) => void
}

export default function GraphWorkspace({ scriptContent = "", onSwitchToWorkspace }: GraphWorkspaceProps) {
  const [activeView, setActiveView] = useState<GraphView>('workflow')
  const [scenes, setScenes] = useState<any[]>([])
  const [characters, setCharacters] = useState<any[]>([])
  const [regenerating, setRegenerating] = useState(false)

  // Auto-extract scenes and characters from script
  useEffect(() => {
    if (scriptContent && scriptContent.trim()) {
      extractScenesAndCharacters(scriptContent)
    }
  }, [scriptContent])

  const extractScenesAndCharacters = (script: string) => {
    // Extract scenes (INT./EXT. headers)
    const sceneRegex = /(INT\.|EXT\.)\s+([^-\n]+)\s*-\s*([^\n]+)/g
    const sceneMatches = [...script.matchAll(sceneRegex)]
    
    const extractedScenes = sceneMatches.map((match, idx) => ({
      id: `scene-${idx + 1}`,
      number: idx + 1,
      location: match[2].trim(),
      time: match[3].trim(),
      type: match[1],
      fullText: match[0]
    }))
    
    setScenes(extractedScenes)

    // Extract character names (ALL CAPS before dialogue)
    const characterRegex = /\n([A-Z][A-Z\s]+)\n/g
    const characterMatches = [...script.matchAll(characterRegex)]
    const uniqueCharacters = [...new Set(characterMatches.map(m => m[1].trim()))]
      .filter(name => name.length > 1 && name.length < 30)
    
    const extractedCharacters = uniqueCharacters.map((name, idx) => ({
      id: `char-${idx}`,
      name,
      appearances: (script.match(new RegExp(`\\n${name}\\n`, 'g')) || []).length
    }))
    
    setCharacters(extractedCharacters)
  }

  const regenerateFromScript = () => {
    setRegenerating(true)
    if (scriptContent) {
      extractScenesAndCharacters(scriptContent)
    }
    setTimeout(() => {
      setRegenerating(false)
      alert('✅ Graph synced with script!')
    }, 1000)
  }

  // Scene nodes
  const sceneNodes: Node[] = useMemo(() => 
    scenes.map((scene, idx) => ({
      id: scene.id,
      data: { 
        label: `Scene ${scene.number}\n${scene.location}\n${scene.time}`,
        scene: scene
      },
      position: { x: 100 + (idx % 4) * 250, y: 100 + Math.floor(idx / 4) * 150 },
      style: { 
        background: idx === 0 ? '#10b981' : idx === scenes.length - 1 ? '#ef4444' : '#3b82f6',
        color: 'white', 
        borderRadius: '12px', 
        padding: '20px',
        minWidth: '180px',
        cursor: 'pointer',
      },
    })), [scenes])

  const sceneEdges: Edge[] = useMemo(() => 
    scenes.slice(0, -1).map((scene, idx) => ({
      id: `e-${scene.id}-${scenes[idx + 1].id}`,
      source: scene.id,
      target: scenes[idx + 1].id,
      animated: true,
      style: { strokeWidth: 3 }
    })), [scenes])

  // Character nodes
  const characterNodes: Node[] = useMemo(() => {
    const radius = 250
    const centerX = 400
    const centerY = 300
    
    return characters.map((char, idx) => {
      const angle = (idx / characters.length) * 2 * Math.PI
      const x = centerX + radius * Math.cos(angle)
      const y = centerY + radius * Math.sin(angle)
      const size = 100 + char.appearances * 10
      
      return {
        id: char.id,
        data: { 
          label: `${char.name}\n(${char.appearances} scenes)`,
          character: char
        },
        position: { x, y },
        style: { 
          background: char.appearances > 5 ? '#3b82f6' : '#8b5cf6',
          color: 'white', 
          borderRadius: '50%', 
          padding: '20px',
          width: `${size}px`,
          height: `${size}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          fontSize: char.appearances > 5 ? '14px' : '12px',
          fontWeight: 'bold',
          cursor: 'pointer'
        },
      }
    })
  }, [characters])

  const characterEdges: Edge[] = useMemo(() => {
    const edges: Edge[] = []
    characters.forEach((char1, i) => {
      characters.slice(i + 1).forEach(char2 => {
        if (char1.appearances > 2 && char2.appearances > 2) {
          edges.push({
            id: `${char1.id}-${char2.id}`,
            source: char1.id,
            target: char2.id,
            style: { stroke: '#ec4899', strokeWidth: 2 },
            animated: true
          })
        }
      })
    })
    return edges
  }, [characters])

  // Workflow Graph
  const workflowNodes: Node[] = useMemo(() => [
    {
      id: '1',
      type: 'input',
      data: { label: '📚 Research', workspace: 'research' },
      position: { x: 50, y: 100 },
      style: { background: '#10b981', color: 'white', border: '2px solid #059669', borderRadius: '12px', padding: '20px', cursor: 'pointer' },
    },
    {
      id: '2',
      data: { label: '🎤 Transcripts', workspace: 'transcripts' },
      position: { x: 50, y: 250 },
      style: { background: '#3b82f6', color: 'white', border: '2px solid #2563eb', borderRadius: '12px', padding: '20px', cursor: 'pointer' },
    },
    {
      id: '3',
      data: { label: '✍️ Script', workspace: 'script' },
      position: { x: 300, y: 175 },
      style: { background: '#8b5cf6', color: 'white', border: '2px solid #7c3aed', borderRadius: '12px', padding: '20px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' },
    },
    {
      id: '4',
      data: { label: '🎨 Storyboard', workspace: 'storyboard' },
      position: { x: 550, y: 100 },
      style: { background: '#ec4899', color: 'white', border: '2px solid #db2777', borderRadius: '12px', padding: '20px', cursor: 'pointer' },
    },
    {
      id: '5',
      data: { label: '📊 Presentation', workspace: 'presentation' },
      position: { x: 550, y: 250 },
      style: { background: '#f59e0b', color: 'white', border: '2px solid #d97706', borderRadius: '12px', padding: '20px', cursor: 'pointer' },
    },
    {
      id: '6',
      type: 'output',
      data: { label: '✅ Final Export' },
      position: { x: 800, y: 175 },
      style: { background: '#06b6d4', color: 'white', border: '2px solid #0891b2', borderRadius: '12px', padding: '20px', fontSize: '16px', fontWeight: 'bold' },
    },
  ], [])

  const workflowEdges: Edge[] = useMemo(() => [
    { id: 'e1-3', source: '1', target: '3', animated: true, style: { stroke: '#10b981', strokeWidth: 3 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#10b981' } },
    { id: 'e2-3', source: '2', target: '3', animated: true, style: { stroke: '#3b82f6', strokeWidth: 3 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#3b82f6' } },
    { id: 'e3-4', source: '3', target: '4', animated: true, style: { stroke: '#8b5cf6', strokeWidth: 3 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#8b5cf6' } },
    { id: 'e3-5', source: '3', target: '5', animated: true, style: { stroke: '#8b5cf6', strokeWidth: 3 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#8b5cf6' } },
    { id: 'e4-6', source: '4', target: '6', animated: true, style: { stroke: '#ec4899', strokeWidth: 3 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#ec4899' } },
    { id: 'e5-6', source: '5', target: '6', animated: true, style: { stroke: '#f59e0b', strokeWidth: 3 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#f59e0b' } },
  ], [])

  // Emotional Arc
  const emotionalNodes: Node[] = useMemo(() => {
    const acts = scenes.length > 0 ? [
      { label: 'Setup', scenes: scenes.slice(0, Math.floor(scenes.length * 0.25)), y: 400, color: '#10b981' },
      { label: 'Rising Action', scenes: scenes.slice(Math.floor(scenes.length * 0.25), Math.floor(scenes.length * 0.5)), y: 300, color: '#f59e0b' },
      { label: 'Climax', scenes: scenes.slice(Math.floor(scenes.length * 0.5), Math.floor(scenes.length * 0.65)), y: 150, color: '#ef4444' },
      { label: 'Falling Action', scenes: scenes.slice(Math.floor(scenes.length * 0.65), Math.floor(scenes.length * 0.85)), y: 300, color: '#3b82f6' },
      { label: 'Resolution', scenes: scenes.slice(Math.floor(scenes.length * 0.85)), y: 400, color: '#8b5cf6' },
    ] : []

    return acts.map((act, idx) => ({
      id: `act-${idx}`,
      data: { label: `${act.label}\n${act.scenes.length} scenes` },
      position: { x: 100 + idx * 180, y: act.y },
      style: { background: act.color, color: 'white', borderRadius: '12px', padding: '20px' }
    }))
  }, [scenes])

  const emotionalEdges: Edge[] = useMemo(() => 
    emotionalNodes.slice(0, -1).map((node, idx) => ({
      id: `ea-${idx}`,
      source: node.id,
      target: emotionalNodes[idx + 1].id,
      animated: true,
      style: { strokeWidth: 4 }
    })), [emotionalNodes])

  // Timeline
  const timelineNodes: Node[] = useMemo(() => 
    scenes.map((scene, idx) => ({
      id: `time-${scene.id}`,
      data: { label: `Scene ${scene.number}\n${scene.location}` },
      position: { x: 100 + idx * 200, y: 200 },
      style: { background: '#3b82f6', color: 'white', borderRadius: '8px', padding: '15px', minWidth: '140px', cursor: 'pointer' }
    })), [scenes])

  const timelineEdges: Edge[] = useMemo(() => 
    scenes.slice(0, -1).map((scene, idx) => ({
      id: `te-${idx}`,
      source: `time-${scene.id}`,
      target: `time-${scenes[idx + 1].id}`,
      animated: true,
      style: { strokeWidth: 3 }
    })), [scenes])

  const getNodesAndEdges = () => {
    switch (activeView) {
      case 'workflow':
        return { nodes: workflowNodes, edges: workflowEdges }
      case 'characters':
        return { nodes: characterNodes, edges: characterEdges }
      case 'emotional':
        return { nodes: emotionalNodes, edges: emotionalEdges }
      case 'timeline':
        return { nodes: timelineNodes, edges: timelineEdges }
      case 'scenes':
        return { nodes: sceneNodes, edges: sceneEdges }
      default:
        return { nodes: workflowNodes, edges: workflowEdges }
    }
  }

  const { nodes: currentNodes, edges: currentEdges } = getNodesAndEdges()
  const [nodes, setNodes, onNodesChange] = useNodesState(currentNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(currentEdges)

  useEffect(() => {
    const { nodes: newNodes, edges: newEdges } = getNodesAndEdges()
    setNodes(newNodes)
    setEdges(newEdges)
  }, [activeView, scenes, characters, setNodes, setEdges])

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  )

  const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    const workspace = node.data.workspace
    if (workspace && onSwitchToWorkspace) {
      onSwitchToWorkspace(workspace)
    }
  }, [onSwitchToWorkspace])

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="px-6 py-4 border-b bg-card/50 backdrop-blur-sm shrink-0">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Network className="w-7 h-7 text-primary" />
              Project Graph
            </h2>
            <p className="text-sm text-muted-foreground">
              {scenes.length > 0 ? `${scenes.length} scenes • ${characters.length} characters` : 'Write script to generate graph'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              className="gap-2"
              onClick={regenerateFromScript}
              disabled={!scriptContent || regenerating}
            >
              {regenerating ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              Sync Script
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="w-4 h-4" />
              Export
            </Button>
          </div>
        </div>

        {/* View Selector */}
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={activeView === 'workflow' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveView('workflow')}
            className="gap-2"
          >
            <GitBranch className="w-4 h-4" />
            Workflow
          </Button>
          <Button
            variant={activeView === 'scenes' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveView('scenes')}
            className="gap-2"
            disabled={scenes.length === 0}
          >
            <Film className="w-4 h-4" />
            Scenes ({scenes.length})
          </Button>
          <Button
            variant={activeView === 'characters' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveView('characters')}
            className="gap-2"
            disabled={characters.length === 0}
          >
            <Users className="w-4 h-4" />
            Characters ({characters.length})
          </Button>
          <Button
            variant={activeView === 'emotional' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveView('emotional')}
            className="gap-2"
            disabled={scenes.length === 0}
          >
            <Heart className="w-4 h-4" />
            Emotional Arc
          </Button>
          <Button
            variant={activeView === 'timeline' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveView('timeline')}
            className="gap-2"
            disabled={scenes.length === 0}
          >
            <Clock className="w-4 h-4" />
            Timeline
          </Button>
        </div>
      </div>

      {/* Graph Canvas */}
      <div className="flex-1 relative bg-muted/20">
        {scenes.length === 0 && activeView !== 'workflow' ? (
          <div className="flex items-center justify-center h-full">
            <Card className="p-12 bg-card text-center max-w-md">
              <Sparkles className="w-16 h-16 mx-auto mb-4 text-primary opacity-50" />
              <h3 className="text-lg font-bold mb-2">No Script Yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Go to Script workspace and write your screenplay. The graph will auto-generate!
              </p>
              <Button onClick={() => onSwitchToWorkspace?.('script')} className="gap-2">
                <Edit className="w-4 h-4" />
                Open Script Editor
              </Button>
            </Card>
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            fitView
            attributionPosition="bottom-left"
          >
            <Background />
            <Controls />
            
            <Panel position="top-right" className="bg-card/90 backdrop-blur-sm border rounded-lg p-4 space-y-2">
              <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
                {activeView.charAt(0).toUpperCase() + activeView.slice(1)} View
                <ExternalLink className="w-3 h-3" />
              </h3>
              <div className="space-y-1 text-xs text-muted-foreground">
                <p>• Click nodes to open workspace</p>
                <p>• Drag to reposition</p>
                <p>• Scroll to zoom</p>
              </div>
            </Panel>

            <Panel position="bottom-right" className="space-y-2">
              <Card className="p-3 bg-card/90 backdrop-blur-sm">
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span>Start</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                    <span>Active</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <span>End/Climax</span>
                  </div>
                </div>
              </Card>
            </Panel>
          </ReactFlow>
        )}
      </div>

      {/* Stats Bar */}
      <div className="px-6 py-3 border-t bg-card/50 backdrop-blur-sm flex items-center justify-between shrink-0">
        <div className="flex gap-6 text-sm">
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{nodes.length}</Badge>
            <span className="text-muted-foreground">Nodes</span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{edges.length}</Badge>
            <span className="text-muted-foreground">Connections</span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Sparkles className="w-4 h-4 text-primary" />
          <span>Auto-synced with script</span>
        </div>
      </div>
    </div>
  )
}
