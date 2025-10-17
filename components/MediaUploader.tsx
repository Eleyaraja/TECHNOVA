'use client';

import { useStudio } from '@/lib/store';
import { useState } from 'react';

export function MediaUploader({ sceneId }: { sceneId: string }) {
  const [uploading, setUploading] = useState(false);
  const uploadImage = useStudio(state => state.uploadImage);
  const uploadAudio = useStudio(state => state.uploadAudio);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadImage(file, sceneId);
      console.log('Uploaded:', url);
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadAudio(file, sceneId);
      console.log('Audio uploaded:', url);
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-2">
          Upload Image
        </label>
        <input
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          disabled={uploading}
          className="block w-full text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          Upload Audio
        </label>
        <input
          type="file"
          accept="audio/*"
          onChange={handleAudioUpload}
          disabled={uploading}
          className="block w-full text-sm"
        />
      </div>

      {uploading && <p className="text-sm text-gray-500">Uploading...</p>}
    </div>
  );
}