
import React from 'react';
import EditorBase from 'react-simple-code-editor';
import Prism from 'prismjs';

import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-markup-templating';
import 'prismjs/components/prism-php';

import { WebFile, FileType } from '../types';

interface EditorProps {
  activeFile: WebFile | null;
  onContentChange: (newContent: string) => void;
}

const Editor: React.FC<EditorProps> = ({ activeFile, onContentChange }) => {
  if (!activeFile) {
    return (
      <div className="flex items-center justify-center h-full text-slate-600 bg-[#0d1117]">
        <div className="text-center animate-pulse">
          <i className="fas fa-file-code text-3xl md:text-5xl mb-4 md:mb-6 opacity-20"></i>
          <p className="text-[10px] md:text-sm font-medium uppercase tracking-widest opacity-40">Empty</p>
        </div>
      </div>
    );
  }

  const highlight = (code: string) => {
    let lang;
    switch (activeFile.type) {
      case FileType.CSS: lang = Prism.languages.css; break;
      case FileType.JS: lang = Prism.languages.javascript; break;
      case FileType.PHP: lang = Prism.languages.php; break;
      case FileType.SQL: lang = Prism.languages.sql; break;
      default: lang = Prism.languages.markup; break;
    }
    return Prism.highlight(code || '', lang, activeFile.type);
  };

  const copyToClipboard = () => {
    if (activeFile?.content) {
      navigator.clipboard.writeText(activeFile.content);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#0d1117] overflow-hidden">
      <div className="flex items-center justify-between px-3 md:px-5 py-2 md:py-3 bg-[#161b22] border-b border-white/5 shrink-0">
        <div className="flex items-center gap-2 md:gap-3">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/5 border border-white/5">
             <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
             <span className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase">{activeFile.type}</span>
          </div>
          <span className="text-[11px] md:text-sm font-bold text-slate-200 truncate max-w-[150px] md:max-w-[300px] tracking-tight">{activeFile.name}</span>
        </div>
        <button onClick={copyToClipboard} className="text-slate-500 hover:text-white p-2 rounded-lg" title="Copy">
            <i className="fas fa-clone text-[10px] md:text-xs"></i>
        </button>
      </div>
      
      <div className="flex-1 overflow-auto custom-editor-scrollbar bg-[#0d1117]">
        <div className="min-w-full min-h-full inline-block">
          <EditorBase
            value={activeFile.content || ''}
            onValueChange={onContentChange}
            highlight={highlight}
            padding={16}
            className="font-mono text-[12px] md:text-sm leading-relaxed outline-none"
            style={{
              fontFamily: '"JetBrains Mono", monospace',
              minHeight: '100%',
              minWidth: '100%',
              whiteSpace: 'pre',
              color: '#c9d1d9'
            }}
          />
        </div>
      </div>

      <style>{`
        .custom-editor-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
        .custom-editor-scrollbar::-webkit-scrollbar-track { background: #0d1117; }
        .custom-editor-scrollbar::-webkit-scrollbar-thumb { background: #21262d; border-radius: 4px; }
        .custom-editor-scrollbar textarea {
            font-size: 12px !important;
            line-height: 1.6 !important;
        }
        @media (min-width: 768px) {
          .custom-editor-scrollbar textarea { font-size: 14px !important; }
        }
      `}</style>
    </div>
  );
};

export default Editor;
