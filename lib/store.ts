import { create } from 'zustand';
import { supabase } from './supabase';
import { storage } from './storage';

interface StudioState {
  projectId: string | null;
  scriptContent: string;
  scenes: any[];
  isLoading: boolean;
  
  // Actions
  setScriptContent: (content: string) => void;
  setScenes: (scenes: any[]) => void;
  saveToDatabase: () => Promise<void>;
  loadFromDatabase: (projectId: string) => Promise<void>;
  createNewProject: (title: string) => Promise<string>;
  uploadImage: (file: File, sceneId: string) => Promise<string>;
  uploadAudio: (file: File, sceneId: string) => Promise<string>;
  generateAndStoreImage: (prompt: string, sceneId: string) => Promise<string>;
}

export const useStudio = create<StudioState>((set, get) => ({
  projectId: null,
  scriptContent: '',
  scenes: [],
  isLoading: false,
  
  setScriptContent: (content) => {
    set({ scriptContent: content });
    // Auto-save after 2 seconds
    const state = get();
    if (state.projectId) {
      setTimeout(() => state.saveToDatabase(), 2000);
    }
  },
  
  setScenes: (scenes) => {
    set({ scenes });
    const state = get();
    if (state.projectId) {
      setTimeout(() => state.saveToDatabase(), 2000);
    }
  },
  
  saveToDatabase: async () => {
    const { projectId, scriptContent, scenes } = get();
    if (!projectId) return;
    
    // Save project
    await supabase
      .from('projects')
      .update({ 
        script_content: scriptContent,
        updated_at: new Date().toISOString()
      })
      .eq('id', projectId);
    
    // Delete old scenes and insert new ones
    await supabase.from('scenes').delete().eq('project_id', projectId);
    
    if (scenes.length > 0) {
      await supabase.from('scenes').insert(
        scenes.map((scene, idx) => ({
          project_id: projectId,
          order_index: idx,
          heading: scene.heading,
          description: scene.description,
          dialogue: scene.dialogue,
          visual_notes: scene.visualNotes
        }))
      );
    }
  },
  
  loadFromDatabase: async (projectId) => {
    set({ isLoading: true });
    
    // Load project
    const { data: project } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();
    
    // Load scenes
    const { data: scenes } = await supabase
      .from('scenes')
      .select('*')
      .eq('project_id', projectId)
      .order('order_index');
    
    set({
      projectId,
      scriptContent: project?.script_content || '',
      scenes: scenes || [],
      isLoading: false
    });
  },
  
  createNewProject: async (title) => {
    const { data } = await supabase
      .from('projects')
      .insert({ 
        title,
        user_id: 'temp-user', // Replace with Clerk user ID later
        script_content: ''
      })
      .select()
      .single();
    
    set({ projectId: data.id });
    return data.id;
  },

  uploadImage: async (file, sceneId) => {
    const url = await storage.uploadImage(file, sceneId);
    
    // Update scene with image URL
    const scenes = get().scenes;
    const updatedScenes = scenes.map(scene =>
      scene.id === sceneId ? { ...scene, image_url: url } : scene
    );
    set({ scenes: updatedScenes });
    
    // Save to database
    await supabase
      .from('scenes')
      .update({ image_url: url })
      .eq('id', sceneId);
    
    return url;
  },
  
  uploadAudio: async (file, sceneId) => {
    const url = await storage.uploadAudio(file, sceneId);
    
    // Update scene with audio URL
    const scenes = get().scenes;
    const updatedScenes = scenes.map(scene =>
      scene.id === sceneId ? { ...scene, audio_url: url } : scene
    );
    set({ scenes: updatedScenes });
    
    // Save to database
    await supabase
      .from('scenes')
      .update({ audio_url: url })
      .eq('id', sceneId);
    
    return url;
  },
  
  generateAndStoreImage: async (prompt, sceneId) => {
    // Call your AI image generation API
    const response = await fetch('/api/generate-image', {
      method: 'POST',
      body: JSON.stringify({ prompt })
    });
    
    const blob = await response.blob();
    const url = await storage.uploadGenerated(blob, sceneId, 'image');
    
    // Update scene
    const scenes = get().scenes;
    const updatedScenes = scenes.map(scene =>
      scene.id === sceneId ? { ...scene, image_url: url } : scene
    );
    set({ scenes: updatedScenes });
    
    return url;
  }
}));
