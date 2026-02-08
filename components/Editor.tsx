
import React from 'react';
import EditorBase from 'react-simple-code-editor';
import Prism from 'prismjs';

// Import Prism core components and languages in correct order
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-sql';
// PHP requires markup and clike to be loaded first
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
      <div className="flex items-center justify-center h-full text-slate-500">
        <div className="text-center">
          <i className="fas fa-code text-4xl mb-4"></i>
          <p>Select a file to start coding</p>
        </div>
      </div>
    );
  }

  const highlight = (code: string) => {
    let lang;
    switch (activeFile.type) {
      case FileType.CSS:
        lang = Prism.languages.css;
        break;
      case FileType.JS:
        lang = Prism.languages.javascript;
        break;
      case FileType.PHP:
        lang = Prism.languages.php;
        break;
      case FileType.SQL:
        lang = Prism.languages.sql;
        break;
      case FileType.HTML:
      default:
        lang = Prism.languages.markup;
        break;
    }
    
    if (!lang) lang = Prism.languages.markup;
    return Prism.highlight(code || '', lang, activeFile.type);
  };

  const copyToClipboard = () => {
    if (activeFile?.content) {
      navigator.clipboard.writeText(activeFile.content);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#0d1117] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 bg-[#161b22] border-b border-slate-700 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 uppercase tracking-tighter">
            {activeFile.type}
          </span>
          <span className="text-sm font-medium text-slate-300 truncate max-w-[200px]">{activeFile.name}</span>
        </div>
        <div className="flex gap-2">
            <button 
              onClick={copyToClipboard}
              className="text-slate-400 hover:text-white transition-colors p-1"
              title="Copy Code"
            >
                <i className="fas fa-copy text-xs"></i>
            </button>
        </div>
      </div>
      
      {/* Scrollable Container */}
      <div className="flex-1 overflow-auto custom-editor-scrollbar">
        <div className="min-w-full min-h-full inline-block">
          <EditorBase
            value={activeFile.content || ''}
            onValueChange={onContentChange}
            highlight={highlight}
            padding={20}
            className="font-mono text-sm leading-relaxed outline-none"
            style={{
              fontFamily: '"Fira Code", "Cascadia Code", monospace',
              minHeight: '100%',
              minWidth: '100%',
              whiteSpace: 'pre', // Ensures horizontal scroll for long lines
            }}
          />
        </div>
      </div>

      <style>{`
        .custom-editor-scrollbar textarea {
            outline: none !important;
            tab-size: 4;
            caret-color: #3b82f6;
        }
        /* Ensure the pre and textarea overlap perfectly and scroll with the container */
        .custom-editor-scrollbar pre {
            pointer-events: none;
            margin: 0 !important;
        }
      `}</style>
    </div>
  );
};

export default Editor;
