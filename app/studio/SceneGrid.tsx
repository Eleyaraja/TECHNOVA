'use client';

import { useState } from 'react';
import { Plus, GripVertical, Image as ImageIcon, MoreVertical, Trash2 } from 'lucide-react';
import { useStudio } from '@/lib/store';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface Scene {
  id: string;
  order_index: number;
  heading: string;
  description: string;
  image_url?: string;
}

interface SceneGridProps {
  scenes: Scene[];
  onSceneSelect: (sceneId: string) => void;
  selectedSceneId: string | null;
}

function SortableScene({ scene, isSelected, onClick }: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: scene.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer border-2 ${
        isSelected ? 'border-purple-500 ring-4 ring-purple-100' : 'border-gray-200 hover:border-purple-300'
      }`}
      onClick={onClick}
    >
      {/* Drag Handle */}
      <div
        {...attributes}
        {...listeners}
        className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing z-10"
      >
        <div className="bg-white rounded-md p-1 shadow-md">
          <GripVertical className="w-4 h-4 text-gray-400" />
        </div>
      </div>

      {/* Scene Number */}
      <div className="absolute top-2 right-2 bg-purple-600 text-white text-xs font-bold px-2 py-1 rounded-full">
        {scene.order_index + 1}
      </div>

      {/* Preview Image */}
      <div className="aspect-video bg-gradient-to-br from-purple-50 to-blue-50 rounded-t-xl overflow-hidden">
        {scene.image_url ? (
          <img src={scene.image_url} alt={scene.heading} className="w-full h-full object-cover" />
        ) : (
          <div className="flex items-center justify-center h-full">
            <ImageIcon className="w-12 h-12 text-gray-300" />
          </div>
        )}
      </div>

      {/* Scene Info */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 text-sm mb-1 line-clamp-1">
          {scene.heading || 'Untitled Scene'}
        </h3>
        <p className="text-xs text-gray-600 line-clamp-2">
          {scene.description || 'No description'}
        </p>
      </div>

      {/* Hover Actions */}
      <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button className="bg-white rounded-lg p-2 shadow-md hover:bg-red-50 transition-colors">
          <Trash2 className="w-4 h-4 text-red-500" />
        </button>
      </div>
    </div>
  );
}

export default function SceneGrid({ scenes, onSceneSelect, selectedSceneId }: SceneGridProps) {
  const { setScenes, addScene } = useStudio();
  const sensors = useSensors(useSensor(PointerSensor));

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      const oldIndex = scenes.findIndex((s) => s.id === active.id);
      const newIndex = scenes.findIndex((s) => s.id === over.id);
      
      const newScenes = [...scenes];
      const [moved] = newScenes.splice(oldIndex, 1);
      newScenes.splice(newIndex, 0, moved);
      
      // Update order indices
      const reordered = newScenes.map((scene, idx) => ({
        ...scene,
        order_index: idx
      }));
      
      setScenes(reordered);
    }
  };

  const handleAddScene = () => {
    const newScene = {
      id: `scene-${Date.now()}`,
      order_index: scenes.length,
      heading: `Scene ${scenes.length + 1}`,
      description: '',
      image_url: '',
      dialogue: [],
      visual_notes: ''
    };
    addScene(newScene);
  };

  return (
    <div className="h-full overflow-y-auto p-8 bg-gray-50">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={scenes.map(s => s.id)} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {scenes.map((scene) => (
              <SortableScene
                key={scene.id}
                scene={scene}
                isSelected={selectedSceneId === scene.id}
                onClick={() => onSceneSelect(scene.id)}
              />
            ))}

            {/* Add New Scene Card */}
            <button
              onClick={handleAddScene}
              className="aspect-[4/5] border-2 border-dashed border-gray-300 rounded-xl hover:border-purple-400 hover:bg-purple-50 transition-all flex flex-col items-center justify-center text-gray-400 hover:text-purple-600 group"
            >
              <div className="w-16 h-16 bg-gray-100 group-hover:bg-purple-100 rounded-full flex items-center justify-center mb-3 transition-colors">
                <Plus className="w-8 h-8" />
              </div>
              <span className="text-sm font-medium">Add Scene</span>
            </button>
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
