'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { 
  Plus, Clock, Film, Sparkles, Zap, Video, 
  Image as ImageIcon, Mic, Trash2, Edit2, MoreVertical,
  TrendingUp, Users, FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Project {
  id: string;
  title: string;
  description: string;
  updated_at: string;
  thumbnail_url: string | null;
}

export default function DashboardPage() {
  const { user } = useUser();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      loadProjects();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadProjects = async () => {
  if (!user?.id) {
    setLoading(false);
    return;
  }

  try {
    console.log('🔵 Loading projects for user:', user.id);
    
    const { data, error } = await supabase
      .from('projects')
      .select('id, user_id, title, description, thumbnail_url, updated_at')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });

    console.log('🔵 Load response:', { data, error });

    if (error) {
      console.error('❌ Load error:', error);
      throw error;
    }

    if (data) {
      setProjects(data);
    }
  } catch (err) {
    console.error('❌ Failed to load projects:', err);
  } finally {
    setLoading(false);
  }
};

const createNewProject = async () => {
  console.log('🔵 BUTTON CLICKED!');
  
  if (!user?.id) {
    console.log('❌ No user!');
    alert('Please sign in first');
    return;
  }

  console.log('🔵 Creating project for user:', user.id);

  try {
    const newProject = {
      user_id: user.id,
      title: `Project ${new Date().toLocaleDateString()}`,
      description: 'A new pre-production project',
      script_content: ''
    };

    console.log('🔵 Inserting:', newProject);
    
    const { data, error } = await supabase
      .from('projects')
      .insert([newProject])  // Changed to array
      .select('id, user_id, title, description, thumbnail_url, updated_at')
      .single();

    console.log('🔵 Insert response:', { data, error });

    if (error) {
      console.error('❌ Insert error:', error);
      alert(`Failed: ${error.message}`);
      return;
    }

    if (data?.id) {
      console.log('✅ Created! Redirecting to:', `/studio/${data.id}`);
      window.location.href = `/studio/${data.id}`;
    } else {
      alert('Project created but no ID returned');
    }
  } catch (err: any) {
    console.error('❌ Error:', err);
    alert(`Error: ${err.message || 'Unknown error'}`);
  }
};

  const deleteProject = async (projectId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!confirm('Are you sure? This will delete all project data.')) {
      return;
    }

    setDeleting(projectId);
    try {
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', projectId);

      if (!error) {
        setProjects(projects.filter(p => p.id !== projectId));
      } else {
        alert('Failed to delete project');
      }
    } catch (err) {
      alert('Failed to delete project');
    } finally {
      setDeleting(null);
    }
  };

  const renameProject = async (projectId: string, currentTitle: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const newTitle = prompt('Enter new project name:', currentTitle);
    if (!newTitle || newTitle === currentTitle) return;

    try {
      const { error } = await supabase
        .from('projects')
        .update({ title: newTitle, updated_at: new Date().toISOString() })
        .eq('id', projectId);

      if (!error) {
        setProjects(projects.map(p => 
          p.id === projectId ? { ...p, title: newTitle } : p
        ));
      }
    } catch (err) {
      alert('Failed to rename project');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
        <div className="text-center">
          <div className="relative w-20 h-20 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full border-4 border-purple-200 animate-ping" />
            <div className="relative rounded-full h-20 w-20 border-4 border-purple-600 border-t-transparent animate-spin" />
          </div>
          <p className="text-gray-600 font-medium">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        <div className="mb-12">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center shadow-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                Welcome back, {user?.firstName || 'Creator'}!
              </h1>
              <p className="text-gray-600 mt-1">Let&apos;s bring your stories to life with AI</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
          <Card className="bg-white rounded-2xl p-6 shadow-lg border border-purple-100 hover:shadow-xl transition-all hover:scale-105 duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Total Projects</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{projects.length}</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <Film className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </Card>

          <Card className="bg-white rounded-2xl p-6 shadow-lg border border-blue-100 hover:shadow-xl transition-all hover:scale-105 duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">AI Generations</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">0</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <Zap className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </Card>

          <Card className="bg-white rounded-2xl p-6 shadow-lg border border-pink-100 hover:shadow-xl transition-all hover:scale-105 duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Hours Saved</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">0</p>
              </div>
              <div className="w-12 h-12 bg-pink-100 rounded-xl flex items-center justify-center">
                <Clock className="w-6 h-6 text-pink-600" />
              </div>
            </div>
          </Card>

          <Card className="bg-white rounded-2xl p-6 shadow-lg border border-green-100 hover:shadow-xl transition-all hover:scale-105 duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Team Members</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">1</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </Card>
        </div>

        <div className="mb-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <FileText className="w-6 h-6 text-purple-600" />
              Your Projects
            </h2>
            <Button
              onClick={createNewProject}
              size="lg"
              className="group bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <Plus className="w-5 h-5 mr-2 group-hover:rotate-90 transition-transform duration-300" />
              New Project
            </Button>
          </div>

          {projects.length === 0 ? (
            <Card className="rounded-3xl p-16 text-center shadow-xl border-2 border-dashed border-gray-200 bg-white">
              <div className="max-w-md mx-auto">
                <div className="relative w-32 h-32 mx-auto mb-8">
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-400 to-blue-400 rounded-full opacity-20 animate-pulse" />
                  <div className="absolute inset-4 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center shadow-2xl">
                    <Film className="w-12 h-12 text-white animate-bounce" />
                  </div>
                </div>

                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  Your Creative Journey Starts Here
                </h3>
                <p className="text-gray-600 mb-8 leading-relaxed">
                  Transform your ideas into stunning pre-production boards with AI-powered tools. 
                  Create scripts, storyboards, and visual references in minutes.
                </p>

                <div className="grid grid-cols-3 gap-4 mb-8">
                  <div className="bg-purple-50 rounded-xl p-4 hover:bg-purple-100 transition-colors">
                    <Video className="w-6 h-6 text-purple-600 mx-auto mb-2" />
                    <p className="text-xs font-medium text-purple-900">Video Scripts</p>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-4 hover:bg-blue-100 transition-colors">
                    <ImageIcon className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                    <p className="text-xs font-medium text-blue-900">Storyboards</p>
                  </div>
                  <div className="bg-pink-50 rounded-xl p-4 hover:bg-pink-100 transition-colors">
                    <Mic className="w-6 h-6 text-pink-600 mx-auto mb-2" />
                    <p className="text-xs font-medium text-pink-900">Transcripts</p>
                  </div>
                </div>

                <Button
                  onClick={createNewProject}
                  size="lg"
                  className="bg-gradient-to-r from-purple-600 via-blue-600 to-pink-600 hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                >
                  <Sparkles className="w-5 h-5 mr-2" />
                  Create Your First Project
                  <Plus className="w-5 h-5 ml-2" />
                </Button>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/studio/${project.id}`}
                  className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border border-gray-100 transform hover:scale-105"
                >
                  <div className="aspect-video bg-gradient-to-br from-purple-100 via-blue-100 to-pink-100 relative overflow-hidden">
                    {project.thumbnail_url ? (
                      <img
                        src={project.thumbnail_url}
                        alt={project.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <Film className="w-16 h-16 text-purple-300 group-hover:scale-110 transition-transform duration-300" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="secondary"
                            size="sm"
                            className="h-8 w-8 p-0 bg-white/90 backdrop-blur-sm hover:bg-white"
                            onClick={(e) => e.preventDefault()}
                          >
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={(e) => renameProject(project.id, project.title, e)}>
                            <Edit2 className="w-4 h-4 mr-2" />
                            Rename
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={(e) => deleteProject(project.id, e)}
                            className="text-destructive focus:text-destructive"
                            disabled={deleting === project.id}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            {deleting === project.id ? 'Deleting...' : 'Delete'}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  <div className="p-5">
                    <h3 className="font-bold text-lg text-gray-900 mb-2 group-hover:text-purple-600 transition-colors line-clamp-1">
                      {project.title}
                    </h3>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                      {project.description || 'No description added yet'}
                    </p>
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <div className="flex items-center space-x-1">
                        <Clock className="w-4 h-4" />
                        <span>
                          {new Date(project.updated_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </span>
                      </div>
                      <span className="text-purple-600 font-medium group-hover:underline flex items-center gap-1">
                        Open
                        <TrendingUp className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
