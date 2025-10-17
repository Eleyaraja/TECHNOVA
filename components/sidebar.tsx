"use client"

import Link from "next/link"
import { ArrowLeft, BookOpen, Mic, FileText, Image, Network, Presentation } from "lucide-react"
import { cn } from "@/lib/utils"

interface SidebarProps {
  activeWorkspace: string
  onWorkspaceChange: (workspace: string) => void
  projectTitle?: string
}

export default function Sidebar({ 
  activeWorkspace, 
  onWorkspaceChange,
  projectTitle 
}: SidebarProps) {
  
  const workspaces = [
    {
      id: "research",
      name: "Research",
      icon: BookOpen,
      description: "Gather inspiration"
    },
    {
      id: "transcripts",
      name: "Transcripts",
      icon: Mic,
      description: "Audio to text"
    },
    {
      id: "script",
      name: "Script",
      icon: FileText,
      description: "Write screenplay"
    },
    {
      id: "storyboard",
      name: "Storyboard",
      icon: Image,
      description: "Visual planning"
    },
    {
      id: "presentation",
      name: "Presentation",
      icon: Presentation,
      description: "Build & export deck"
    },
    {
      id: "graph",
      name: "Graph",
      icon: Network,
      description: "Project overview"
    }
  ]

  return (
    <div className="w-64 h-full bg-card border-r flex flex-col">
      <div className="px-4 py-4 border-b bg-gradient-to-r from-purple-50 to-blue-50">
        <Link 
          href="/dashboard" 
          className="flex items-center gap-2 mb-3 text-sm text-muted-foreground hover:text-foreground transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Dashboard
        </Link>
        <div>
          <p className="text-xs text-muted-foreground mb-1">Current Project</p>
          <p className="font-bold text-sm truncate text-foreground">
            {projectTitle || 'Untitled Project'}
          </p>
        </div>
      </div>

      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        <p className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Workspaces
        </p>
        
        {workspaces.map((workspace) => {
          const Icon = workspace.icon
          const isActive = activeWorkspace === workspace.id
          
          return (
            <button
              key={workspace.id}
              onClick={() => onWorkspaceChange(workspace.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-all duration-200 group",
                isActive
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "hover:bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn(
                "w-5 h-5 shrink-0 transition-transform group-hover:scale-110",
                isActive && "text-primary-foreground"
              )} />
              <div className="flex-1 text-left">
                <p className={cn(
                  "text-sm font-medium",
                  isActive && "text-primary-foreground"
                )}>
                  {workspace.name}
                </p>
                <p className={cn(
                  "text-xs",
                  isActive ? "text-primary-foreground/80" : "text-muted-foreground"
                )}>
                  {workspace.description}
                </p>
              </div>
            </button>
          )
        })}
      </nav>

      <div className="px-4 py-3 border-t bg-muted/30">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span>Auto-saved</span>
        </div>
      </div>
    </div>
  )
}
