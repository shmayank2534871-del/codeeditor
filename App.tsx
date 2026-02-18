
import React, { useState, useEffect } from 'react';
import { generateWebsite } from './services/geminiService';
import { WebFile, FileType, ViewMode, Project } from './types';
import Editor from './components/Editor';
import Preview from './components/Preview';

const STORAGE_KEY = 'webforge_projects';
const ACTIVE_PROJECT_KEY = 'webforge_active_id';

const THEMES = [
  { name: "Classic Blue", vars: { primary: "#2563eb", secondary: "#64748b", background: "#ffffff", text: "#0f172a", accent: "#3b82f6" } },
  { name: "Midnight Rose", vars: { primary: "#e11d48", secondary: "#4c0519", background: "#020617", text: "#f1f5f9", accent: "#fb7185" } },
  { name: "Emerald City", vars: { primary: "#10b981", secondary: "#064e3b", background: "#f0fdf4", text: "#064e3b", accent: "#34d399" } },
  { name: "Cyberpunk", vars: { primary: "#f0f", secondary: "#0ff", background: "#120458", text: "#fff", accent: "#ffee00" } },
  { name: "Nordic Frost", vars: { primary: "#88c0d0", secondary: "#4c566a", background: "#eceff4", text: "#2e3440", accent: "#81a1c1" } }
];

const LOADING_STATUSES = [
  "Analyzing requirements...",
  "Architecting layout structure...",
  "Polishing UI aesthetics...",
  "Writing interactive logic...",
  "Optimizing for responsiveness...",
  "Finalizing project files..."
];

const App: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [files, setFiles] = useState<WebFile[]>([]);
  const [activeFileName, setActiveFileName] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('preview');
  const [error, setError] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showThemeDrawer, setShowThemeDrawer] = useState(false);
  const [loadingStatusIdx, setLoadingStatusIdx] = useState(0);
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [showProjectManager, setShowProjectManager] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Project[];
        setProjects(parsed);
        const lastActiveId = localStorage.getItem(ACTIVE_PROJECT_KEY);
        if (lastActiveId) {
          const project = parsed.find(p => p.id === lastActiveId);
          if (project) loadProject(project);
        }
      } catch (e) { console.error(e); }
    }
  }, []);

  useEffect(() => {
    let interval: any;
    if (isGenerating) {
      interval = setInterval(() => {
        setLoadingStatusIdx((prev) => (prev + 1) % LOADING_STATUSES.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  useEffect(() => {
    if (activeProjectId && files.length > 0) {
      const updatedProjects = projects.map(p => 
        p.id === activeProjectId ? { ...p, files, lastModified: Date.now() } : p
      );
      setProjects(updatedProjects);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedProjects));
    }
  }, [files, activeProjectId]);

  const loadProject = (project: Project) => {
    setActiveProjectId(project.id);
    setFiles(project.files);
    setPrompt(project.prompt);
    const indexFile = project.files.find(f => f.name.toLowerCase().includes('index')) || project.files[0];
    if (indexFile) setActiveFileName(indexFile.name);
    localStorage.setItem(ACTIVE_PROJECT_KEY, project.id);
    setShowProjectManager(false);
  };

  const createNewProject = (promptText: string, generatedFiles: WebFile[]) => {
    const newProject: Project = {
      id: crypto.randomUUID(),
      name: promptText.slice(0, 30) || "Untitled Project",
      prompt: promptText,
      files: generatedFiles,
      lastModified: Date.now()
    };
    const updated = [newProject, ...projects];
    setProjects(updated);
    setActiveProjectId(newProject.id);
    setFiles(generatedFiles);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    localStorage.setItem(ACTIVE_PROJECT_KEY, newProject.id);
  };

  const deleteProject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = projects.filter(p => p.id !== id);
    setProjects(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    if (activeProjectId === id) {
      setActiveProjectId(null);
      setFiles([]);
      setPrompt('');
      localStorage.removeItem(ACTIVE_PROJECT_KEY);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setError(null);
    setIsSidebarOpen(false);
    try {
      const generatedFiles = await generateWebsite(prompt);
      createNewProject(prompt, generatedFiles);
      setViewMode('preview');
      const index = generatedFiles.find(f => f.name.toLowerCase().includes('index')) || generatedFiles[0];
      if (index) setActiveFileName(index.name);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileContentChange = (newContent: string) => {
    if (!activeFileName) return;
    setFiles(prev => prev.map(f => f.name === activeFileName ? { ...f, content: newContent } : f));
  };

  const handleDownload = () => {
    files.forEach(file => {
      const blob = new Blob([file.content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      a.click();
      URL.revokeObjectURL(url);
    });
  };

  const activeFile = files.find(f => f.name === activeFileName) || null;

  return (
    <div className="h-screen flex flex-col font-sans bg-[#020617] text-slate-200 overflow-hidden">
      {/* Dynamic Header */}
      <header className="sticky top-0 z-[70] h-auto lg:h-20 border-b border-white/5 bg-slate-950/60 backdrop-blur-xl flex flex-col lg:flex-row items-center justify-between px-4 lg:px-8 py-3 lg:py-0 shrink-0 gap-3 lg:gap-6">
        <div className="flex items-center justify-between w-full lg:w-auto gap-4">
          <div className="flex items-center gap-2 group cursor-pointer" onClick={() => {setFiles([]); setPrompt(''); setActiveProjectId(null);}}>
            <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
              <i className="fas fa-hammer text-white text-base"></i>
            </div>
            <h1 className="text-xl font-black bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent tracking-tighter">
              WebForge <span className="text-blue-500">AI</span>
            </h1>
          </div>
          <div className="flex lg:hidden items-center gap-3">
            <button onClick={() => setShowProjectManager(true)} className="text-slate-400 p-2 hover:bg-white/5 rounded-lg"><i className="fas fa-folder-open"></i></button>
            <button onClick={() => setIsSidebarOpen(true)} className="text-slate-400 p-2 hover:bg-white/5 rounded-lg"><i className="fas fa-bars"></i></button>
          </div>
        </div>

        <div className="w-full lg:flex-1 lg:max-w-2xl flex items-center gap-2">
            <div className="relative flex-1 group">
                <i className="fas fa-magic absolute left-4 top-1/2 -translate-y-1/2 text-blue-500/50 group-focus-within:text-blue-400 transition-colors"></i>
                <input
                    type="text"
                    placeholder="Describe your vision..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 lg:py-3 pl-11 pr-4 text-sm focus:outline-none focus:border-blue-500/50 transition-all placeholder:text-slate-600"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                />
            </div>
            <button onClick={handleGenerate} disabled={isGenerating || !prompt}
                className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white px-5 lg:px-6 py-2.5 lg:py-3 rounded-xl text-sm font-bold transition-all flex items-center gap-2 shadow-lg active:scale-95"
            >
                {isGenerating ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-wand-magic"></i>}
                <span className="hidden sm:inline">Build</span>
            </button>
        </div>

        <div className="hidden lg:flex items-center gap-4">
            <button onClick={() => setShowProjectManager(true)} className="text-slate-400 hover:text-white transition-all text-sm font-bold flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/5">
                <i className="fas fa-layer-group"></i> Projects
            </button>
            {files.length > 0 && (
                <button onClick={handleDownload} className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 px-4 py-2 rounded-xl transition-all text-sm font-bold flex items-center gap-2">
                    <i className="fas fa-download"></i> Export
                </button>
            )}
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Sidebar Overlay for Mobile */}
        {isSidebarOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[90] lg:hidden" onClick={() => setIsSidebarOpen(false)}></div>
        )}

        {/* Sidebar Explorer */}
        <aside className={`fixed inset-y-0 left-0 z-[100] lg:relative lg:z-0 w-72 lg:w-64 bg-slate-950/90 lg:bg-slate-950/40 backdrop-blur-2xl border-r border-white/5 flex flex-col shrink-0 transition-transform duration-300 lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
            <div className="p-5 flex items-center justify-between border-b border-white/5">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Workspace</span>
                <button className="lg:hidden text-slate-500 p-2" onClick={() => setIsSidebarOpen(false)}><i className="fas fa-times"></i></button>
            </div>
            <div className="flex-1 overflow-y-auto py-3 px-3 space-y-1 custom-scrollbar">
                {files.length === 0 ? (
                    <div className="py-20 px-4 text-center">
                        <i className="fas fa-folder-open text-slate-800 text-3xl mb-4"></i>
                        <p className="text-xs text-slate-600 italic">No files yet</p>
                    </div>
                ) : (
                    files.map(file => (
                        <button key={file.name} 
                            onClick={() => { setActiveFileName(file.name); setIsSidebarOpen(false); }}
                            className={`group w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all text-left ${activeFileName === file.name ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20' : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'}`}>
                            <span className="w-5 text-center flex items-center justify-center">
                                {file.type === FileType.HTML && <i className="fab fa-html5 text-orange-500"></i>}
                                {file.type === FileType.CSS && <i className="fab fa-css3-alt text-blue-400"></i>}
                                {file.type === FileType.JS && <i className="fab fa-js text-yellow-500"></i>}
                                {file.type === FileType.PHP && <i className="fab fa-php text-indigo-400"></i>}
                                {file.type === FileType.SQL && <i className="fas fa-database text-emerald-400"></i>}
                            </span>
                            <span className="truncate font-medium flex-1 tracking-tight">{file.name}</span>
                        </button>
                    ))
                )}
            </div>
        </aside>

        {/* Viewport Area */}
        <section className="flex-1 flex flex-col overflow-hidden">
            {/* Context Switcher Tabs */}
            <div className="h-12 border-b border-white/5 bg-slate-950/20 flex items-center px-4 justify-between shrink-0">
                <div className="flex bg-white/5 p-1 rounded-lg">
                    <button onClick={() => setViewMode('preview')} className={`px-4 py-1 rounded-md text-[11px] font-bold transition-all flex items-center gap-2 ${viewMode === 'preview' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}>
                        <i className="fas fa-eye"></i> Preview
                    </button>
                    <button onClick={() => setViewMode('code')} className={`px-4 py-1 rounded-md text-[11px] font-bold transition-all flex items-center gap-2 ${viewMode === 'code' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}>
                        <i className="fas fa-code"></i> Editor
                    </button>
                </div>
                <div className="hidden sm:block px-3 py-1 bg-white/5 rounded-full border border-white/5">
                    <span className="text-[10px] text-slate-500 font-mono uppercase">{activeFileName || 'Ready'}</span>
                </div>
            </div>

            {/* Content Display */}
            <div className="flex-1 p-2 lg:p-4 overflow-hidden">
                {files.length > 0 ? (
                    <div className="h-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                        {viewMode === 'preview' ? (
                            <Preview files={files} />
                        ) : (
                            <Editor activeFile={activeFile} onContentChange={handleFileContentChange} />
                        )}
                    </div>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 animate-in fade-in zoom-in-95 duration-700">
                        <div className="w-20 h-20 bg-blue-500/10 rounded-3xl flex items-center justify-center border border-blue-500/20 mb-6 animate-pulse">
                            <i className="fas fa-wand-magic-sparkles text-3xl text-blue-500"></i>
                        </div>
                        <h2 className="text-2xl font-black text-white mb-2 tracking-tight">Forge your vision</h2>
                        <p className="max-w-xs text-slate-500 text-sm mb-8 leading-relaxed">Enter a prompt to generate a modern website with clean code and high performance.</p>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
                            {[
                                { title: 'Modern Landing', prompt: 'A minimalist SaaS landing page for a task manager.' },
                                { title: 'Personal Portfolio', prompt: 'Dark themed portfolio for a web developer.' },
                            ].map((item, idx) => (
                                <button key={idx} onClick={() => setPrompt(item.prompt)} 
                                    className="p-3 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 hover:border-blue-500/30 transition-all text-left group">
                                    <h4 className="text-xs font-bold text-slate-300 group-hover:text-blue-400 mb-1">{item.title}</h4>
                                    <p className="text-[10px] text-slate-500 truncate">{item.prompt}</p>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Progress Overlay */}
            {isGenerating && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl flex flex-col items-center justify-center z-[200] p-6 text-center animate-in fade-in">
                    <div className="relative w-32 h-32 mb-8 flex items-center justify-center">
                        <div className="absolute inset-0 border-4 border-t-blue-500 border-white/10 rounded-full animate-spin"></div>
                        <i className="fas fa-hammer text-3xl text-blue-500 animate-pulse"></i>
                    </div>
                    <h3 className="text-xl font-black text-white mb-2 tracking-tight">Forging Blueprint...</h3>
                    <p className="text-blue-400 font-mono text-xs tracking-widest uppercase">{LOADING_STATUSES[loadingStatusIdx]}</p>
                </div>
            )}
        </section>
      </main>

      {/* Responsive Project Modal */}
      {showProjectManager && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setShowProjectManager(false)}></div>
          <div className="relative w-full max-w-2xl bg-slate-900 border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh] animate-in slide-in-from-bottom-4">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h2 className="text-xl font-black text-white">Your Forge Vault</h2>
              <button onClick={() => setShowProjectManager(false)} className="text-slate-500 hover:text-white p-2"><i className="fas fa-times"></i></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {projects.length === 0 ? (
                <div className="py-20 text-center text-slate-600 italic">No projects saved in the vault.</div>
              ) : (
                projects.map(p => (
                  <div key={p.id} onClick={() => loadProject(p)} 
                    className={`group flex items-center justify-between p-4 rounded-2xl cursor-pointer transition-all border ${activeProjectId === p.id ? 'bg-blue-600/10 border-blue-500/30' : 'bg-white/5 border-white/5 hover:bg-white/10'}`}>
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-12 h-12 bg-slate-800 rounded-xl flex items-center justify-center text-slate-500 group-hover:text-blue-400"><i className="fas fa-cube"></i></div>
                      <div className="min-w-0">
                        <h3 className="text-white font-bold truncate text-sm">{p.name}</h3>
                        <p className="text-slate-500 text-[10px] uppercase font-black tracking-widest">{new Date(p.lastModified).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <button onClick={(e) => deleteProject(p.id, e)} className="p-3 text-slate-700 hover:text-rose-500 transition-colors"><i className="fas fa-trash-alt"></i></button>
                  </div>
                ))
              )}
            </div>
            <div className="p-4 bg-slate-950/50 border-t border-white/5">
                <button onClick={() => { setFiles([]); setActiveProjectId(null); setPrompt(''); setShowProjectManager(false); }} className="w-full py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold text-xs uppercase tracking-widest transition-all">New Project</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default App;
