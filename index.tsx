
import React, { useState, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom/client';
import { GoogleGenAI, Type } from "@google/genai";
import EditorBase from 'react-simple-code-editor';
import Prism from 'prismjs';

// Load Prism languages
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-markup-templating';
import 'prismjs/components/prism-php';

/** CONFIG **/
const STORAGE_KEY = 'webforge_projects';
const ACTIVE_PROJECT_KEY = 'webforge_active_id';

const THEMES = [
  { name: "Classic Blue", vars: { primary: "#2563eb", secondary: "#64748b", background: "#ffffff", text: "#0f172a", accent: "#3b82f6" } },
  { name: "Midnight Rose", vars: { primary: "#e11d48", secondary: "#4c0519", background: "#020617", text: "#f1f5f9", accent: "#fb7185" } },
  { name: "Emerald City", vars: { primary: "#10b981", secondary: "#064e3b", background: "#f0fdf4", text: "#064e3b", accent: "#34d399" } },
  { name: "Cyberpunk", vars: { primary: "#f0f", secondary: "#0ff", background: "#120458", text: "#fff", accent: "#ffee00" } }
];

/** AI SERVICE **/
const generateWebsite = async (promptText) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: `Expert full-stack developer. Create a website for: "${promptText}". Use Tailwind. Include HTML, CSS, JS, and if needed PHP/SQL. Return JSON: { "files": [{ "name": "index.html", "type": "html", "content": "..." }] }`,
    config: {
      thinkingConfig: { thinkingBudget: 2000 },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          files: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                type: { type: Type.STRING },
                content: { type: Type.STRING }
              },
              required: ["name", "type", "content"]
            }
          }
        },
        required: ["files"]
      }
    }
  });

  if (!response.text) throw new Error("AI returned empty response");
  const data = JSON.parse(response.text.trim());
  return data.files;
};

/** COMPONENTS **/
const Preview = ({ files }) => {
  const srcDoc = useMemo(() => {
    const htmlFile = files.find(f => f.type === 'html' || f.name.endsWith('.html'));
    if (!htmlFile) return '<html><body style="background:#0f172a;color:#fff;display:flex;justify-content:center;align-items:center;height:100vh;"><h1>No HTML entry point found</h1></body></html>';
    
    let content = htmlFile.content;
    const css = files.filter(f => f.type === 'css').map(f => `<style>${f.content}</style>`).join('\n');
    const js = files.filter(f => f.type === 'js').map(f => `<script>${f.content}<\/script>`).join('\n');
    
    if (!content.includes('tailwindcss.com')) {
      content = content.replace('</head>', `<script src="https://cdn.tailwindcss.com"></script>\n</head>`);
    }
    return content.replace('</head>', `${css}\n</head>`).replace('</body>', `${js}\n</body>`);
  }, [files]);

  return (
    <div className="h-full bg-white rounded-xl overflow-hidden flex flex-col border border-slate-800 shadow-2xl">
      <div className="bg-slate-800 px-3 py-2 flex items-center gap-2 shrink-0 border-b border-slate-700">
        <div className="flex gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div><div className="w-2 h-2 rounded-full bg-yellow-500"></div><div className="w-2 h-2 rounded-full bg-green-500"></div></div>
        <div className="flex-1 text-[10px] text-slate-500 font-mono bg-slate-900 rounded px-2 py-0.5 truncate">preview://localhost:3000</div>
      </div>
      <iframe srcDoc={srcDoc} className="w-full h-full border-none" sandbox="allow-scripts allow-modals allow-forms allow-popups" />
    </div>
  );
};

const Editor = ({ activeFile, onContentChange }) => {
  if (!activeFile) return <div className="h-full flex items-center justify-center text-slate-600">Select a file</div>;

  const highlight = (code) => {
    let lang = Prism.languages.markup;
    if (activeFile.type === 'css') lang = Prism.languages.css;
    if (activeFile.type === 'js') lang = Prism.languages.javascript;
    if (activeFile.type === 'php') lang = Prism.languages.php;
    if (activeFile.type === 'sql') lang = Prism.languages.sql;
    return Prism.highlight(code || '', lang, activeFile.type);
  };

  return (
    <div className="h-full flex flex-col bg-[#0d1117] overflow-hidden">
      <div className="px-4 py-2 bg-[#161b22] border-b border-slate-700 flex justify-between items-center shrink-0">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{activeFile.name}</span>
      </div>
      <div className="flex-1 overflow-auto">
        <div className="min-w-full min-h-full inline-block">
          <EditorBase
            value={activeFile.content || ''}
            onValueChange={onContentChange}
            highlight={highlight}
            padding={20}
            className="font-mono text-sm leading-relaxed outline-none"
            style={{ fontFamily: '"Fira Code", monospace', minHeight: '100%', minWidth: '100%', whiteSpace: 'pre' }}
          />
        </div>
      </div>
    </div>
  );
};

/** APP ROOT **/
const App = () => {
  const [prompt, setPrompt] = useState('');
  const [files, setFiles] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeFileName, setActiveFileName] = useState(null);
  const [viewMode, setViewMode] = useState('preview');
  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      setProjects(parsed);
      const lastId = localStorage.getItem(ACTIVE_PROJECT_KEY);
      if (lastId) {
        const p = parsed.find(x => x.id === lastId);
        if (p) {
          setFiles(p.files);
          setActiveProjectId(p.id);
          setPrompt(p.prompt);
          setActiveFileName(p.files[0]?.name);
        }
      }
    }
  }, []);

  useEffect(() => {
    if (activeProjectId && files.length > 0) {
      const updated = projects.map(p => p.id === activeProjectId ? { ...p, files, lastModified: Date.now() } : p);
      setProjects(updated);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    }
  }, [files]);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const result = await generateWebsite(prompt);
      const newP = { id: crypto.randomUUID(), name: prompt.slice(0, 30), prompt, files: result, lastModified: Date.now() };
      setProjects([newP, ...projects]);
      setActiveProjectId(newP.id);
      setFiles(result);
      setActiveFileName(result[0]?.name);
      localStorage.setItem(ACTIVE_PROJECT_KEY, newP.id);
      setViewMode('preview');
    } catch (e) {
      alert("Error generating site: " + e.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const activeFile = files.find(f => f.name === activeFileName);

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100">
      <header className="h-20 border-b border-slate-800 bg-slate-900 flex items-center px-6 gap-6 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center"><i className="fas fa-hammer"></i></div>
          <span className="text-xl font-bold tracking-tighter">WebForge</span>
        </div>
        <div className="flex-1 max-w-2xl flex gap-2">
          <input 
            value={prompt} 
            onChange={e => setPrompt(e.target.value)} 
            placeholder="Describe your website..." 
            className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
            onKeyDown={e => e.key === 'Enter' && handleGenerate()}
          />
          <button 
            onClick={handleGenerate} 
            disabled={isGenerating} 
            className="bg-blue-600 hover:bg-blue-500 px-6 py-2 rounded-lg font-bold transition-all disabled:opacity-50"
          >
            {isGenerating ? <i className="fas fa-spinner fa-spin"></i> : 'Build'}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-64 bg-slate-900 border-r border-slate-800 p-4 flex flex-col gap-4">
          <div className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">Files</div>
          <div className="flex-1 overflow-y-auto space-y-1">
            {files.map(f => (
              <button 
                key={f.name} 
                onClick={() => setActiveFileName(f.name)}
                className={`w-full text-left px-3 py-2 rounded text-sm truncate transition-colors ${activeFileName === f.name ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
              >
                <i className="fas fa-file-code mr-2 opacity-50"></i> {f.name}
              </button>
            ))}
          </div>
        </aside>

        <main className="flex-1 flex flex-col relative p-4 bg-slate-950">
          <div className="flex gap-2 mb-4">
            <button onClick={() => setViewMode('preview')} className={`px-4 py-1.5 rounded-lg text-xs font-bold ${viewMode === 'preview' ? 'bg-slate-700' : 'text-slate-500'}`}>Preview</button>
            <button onClick={() => setViewMode('code')} className={`px-4 py-1.5 rounded-lg text-xs font-bold ${viewMode === 'code' ? 'bg-slate-700' : 'text-slate-500'}`}>Source</button>
          </div>

          <div className="flex-1 overflow-hidden relative">
            {viewMode === 'preview' ? (
              <Preview files={files} />
            ) : (
              <Editor activeFile={activeFile} onContentChange={c => setFiles(files.map(f => f.name === activeFileName ? { ...f, content: c } : f))} />
            )}
          </div>

          {isGenerating && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center z-50">
              <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="font-bold text-lg">Architecting Your Site...</p>
            </div>
          )}
        </main>
      </div>
      <style>{`
        .custom-editor-scrollbar textarea { outline: none !important; tab-size: 4; caret-color: #3b82f6; }
        .custom-editor-scrollbar pre { pointer-events: none; margin: 0 !important; }
      `}</style>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
