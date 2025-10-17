'use client';

import { useEffect, useRef } from 'react';

interface ScriptEditorProps {
  content: string;
  onChange: (content: string) => void;
}

export default function ScriptEditor({ content, onChange }: ScriptEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [content]);

  return (
    <div className="h-full bg-white p-8 overflow-y-auto">
      <div className="max-w-4xl mx-auto">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Start writing your script here...

INT. COFFEE SHOP - DAY

SARAH walks through the door carrying a backpack. She drops it near the couch."
          className="w-full min-h-screen p-6 font-mono text-sm border-2 border-gray-200 rounded-xl focus:border-purple-400 focus:ring-4 focus:ring-purple-100 outline-none resize-none transition-all"
          style={{ fontFamily: 'Courier New, monospace' }}
        />
      </div>
    </div>
  );
}
