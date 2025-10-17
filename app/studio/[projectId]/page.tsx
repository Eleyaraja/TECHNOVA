"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { useUser } from "@clerk/nextjs"
import { supabase } from "@/lib/supabase"
import Sidebar from "@/components/sidebar"
import ResearchWorkspace from "@/components/workspaces/research-workspace"
import TranscriptsWorkspace from "@/components/workspaces/transcripts-workspace"
import ScriptWorkspace from "@/components/workspaces/script-workspace"
import StoryboardWorkspace from "@/components/workspaces/storyboard-workspace"
import PresentationWorkspace from "@/components/workspaces/presentation-workspace"
import GraphWorkspace from "@/components/workspaces/graph-workspace"
import { Loader2, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"

type Workspace = "research" | "transcripts" | "script" | "storyboard" | "presentation" | "graph"

export default function StudioPage() {
  const params = useParams()
  const router = useRouter()
  const { user } = useUser()
  const projectId = params.projectId as string
  
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace>("research")
  const [loading, setLoading] = useState(true)
  const [project, setProject] = useState<any>(null)
  const [scriptContent, setScriptContent] = useState<string>("")

  useEffect(() => {
    async function loadProject() {
      if (!user) {
        router.push('/sign-in')
        return
      }

      try {
        const { data, error } = await supabase
          .from('projects')
          .select('*')
          .eq('id', projectId)
          .single()

        if (error) {
          console.error('Project load error:', error)
          router.push('/dashboard')
          return
        }

        if (data) {
          if (data.user_id !== user.id) {
            alert('You do not have access to this project')
            router.push('/dashboard')
            return
          }
          setProject(data)
          setScriptContent(data.script_content || "")
        } else {
          router.push('/dashboard')
        }
      } catch (err) {
        console.error('Error loading project:', err)
        router.push('/dashboard')
      } finally {
        setLoading(false)
      }
    }

    if (projectId) {
      loadProject()
    }
  }, [projectId, user, router])

  useEffect(() => {
    if (!project || !scriptContent) return

    const saveTimer = setTimeout(async () => {
      try {
        await supabase
          .from('projects')
          .update({ 
            script_content: scriptContent,
            updated_at: new Date().toISOString()
          })
          .eq('id', projectId)
      } catch (err) {
        console.error('Auto-save failed:', err)
      }
    }, 2000)

    return () => clearTimeout(saveTimer)
  }, [scriptContent, project, projectId])

  const handleScriptChange = (newContent: string) => {
    setScriptContent(newContent)
  }

  const renderWorkspace = () => {
    switch (activeWorkspace) {
      case "research":
        return <ResearchWorkspace onSwitchToScript={() => setActiveWorkspace("script")} />
      case "transcripts":
        return <TranscriptsWorkspace onSwitchToScript={() => setActiveWorkspace("script")} />
      case "script":
        return (
          <ScriptWorkspace 
            scriptContent={scriptContent}
            onScriptChange={handleScriptChange}
          />
        )
      case "storyboard":
        return <StoryboardWorkspace scriptContent={scriptContent} />
      case "presentation":
        return <PresentationWorkspace />
      case "graph":
        return (
          <GraphWorkspace 
            onSwitchToWorkspace={(workspace) => setActiveWorkspace(workspace as Workspace)}
            scriptContent={scriptContent}
          />
        )
      default:
        return <ResearchWorkspace onSwitchToScript={() => setActiveWorkspace("script")} />
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-purple-600 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading project...</p>
        </div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Project not found</p>
          <Link href="/dashboard">
            <Button>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background text-foreground">
      <Sidebar 
        activeWorkspace={activeWorkspace} 
        onWorkspaceChange={setActiveWorkspace}
        projectTitle={project?.title}
      />
      <main className="flex-1 overflow-hidden">{renderWorkspace()}</main>
    </div>
  )
}
