import { supabase } from './supabase';

export const storage = {
  // Upload image
  async uploadImage(file: File, sceneId: string): Promise<string> {
    const fileExt = file.name.split('.').pop();
    const fileName = `${sceneId}-${Date.now()}.${fileExt}`;
    const filePath = `scenes/${fileName}`;

    const { data, error } = await supabase.storage
      .from('project-images')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) throw error;

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('project-images')
      .getPublicUrl(filePath);

    return publicUrl;
  },

  // Upload audio
  async uploadAudio(file: File, sceneId: string): Promise<string> {
    const fileExt = file.name.split('.').pop();
    const fileName = `${sceneId}-${Date.now()}.${fileExt}`;
    const filePath = `audio/${fileName}`;

    const { data, error } = await supabase.storage
      .from('audio-files')
      .upload(filePath, file);

    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from('audio-files')
      .getPublicUrl(filePath);

    return publicUrl;
  },

  // Upload generated content (AI images)
  async uploadGenerated(blob: Blob, sceneId: string, type: 'image' | 'audio'): Promise<string> {
    const ext = type === 'image' ? 'png' : 'mp3';
    const fileName = `generated-${sceneId}-${Date.now()}.${ext}`;
    const filePath = `${type}s/${fileName}`;

    const { data, error } = await supabase.storage
      .from('generated-content')
      .upload(filePath, blob);

    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from('generated-content')
      .getPublicUrl(filePath);

    return publicUrl;
  },

  // Delete file
  async deleteFile(url: string, bucket: string) {
    const path = url.split(`${bucket}/`)[1];
    const { error } = await supabase.storage
      .from(bucket)
      .remove([path]);

    if (error) throw error;
  },

  // Get file info
  async getFileInfo(url: string) {
    // Extract info from URL or fetch metadata
    return {
      size: 0, // You can get this from file metadata
      type: url.includes('.mp3') ? 'audio' : 'image'
    };
  }
};
