
import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom/client';
import { generateWebsite } from './services/geminiService';
import { WebFile, FileType, ViewMode, Project } from './types';
import Editor from './components/Editor';
import Preview from './components/Preview';

const STORAGE_KEY = 'webforge_v3_projects';
const ACTIVE_PROJECT_KEY = 'webforge_v3_active_id';

const LOADING_STATUSES = [
  "Forging architecture...",
  "Distilling UI components...",
  "Synthesizing Tailwind styles...",
  "Iterating on logic paths...",
  "Optimizing performance...",
  "Finalizing blueprint assembly..."
];

const App: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [refinePrompt, setRefinePrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [files, setFiles] = useState<WebFile[]>([]);
  const [activeFileName, setActiveFileName] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('preview');
  const [loadingStatusIdx, setLoadingStatusIdx] = useState(0);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [showVault, setShowVault] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const mainInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Project[];
        setProjects(parsed);
        const lastId = localStorage.getItem(ACTIVE_PROJECT_KEY);
        if (lastId) {
          const p = parsed.find(x => x.id === lastId);
          if (p) loadProject(p);
        }
      } catch (e) { console.error("Vault recovery failed", e); }
    }
  }, []);

  useEffect(() => {
    if (projects.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    }
  }, [projects]);

  useEffect(() => {
    let interval: any;
    if (isGenerating) {
      interval = setInterval(() => {
        setLoadingStatusIdx((prev) => (prev + 1) % LOADING_STATUSES.length);
      }, 1500); // Faster status cycling
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  const loadProject = (p: Project) => {
    setFiles(p.files);
    setPrompt(p.prompt);
    setActiveProjectId(p.id);
    localStorage.setItem(ACTIVE_PROJECT_KEY, p.id);
    const index = p.files.find(f => f.name.toLowerCase().includes('index')) || p.files[0];
    if (index) setActiveFileName(index.name);
    setShowVault(false);
    setIsSidebarOpen(false);
  };

  const handleGenerate = async (isRefinement: boolean = false) => {
    const targetPrompt = isRefinement ? refinePrompt : prompt;
    if (!targetPrompt.trim()) return;
    
    setIsGenerating(true);
    try {
      const generated = await generateWebsite(targetPrompt, isRefinement ? files : undefined);
      
      const updatedProject: Project = {
        id: isRefinement && activeProjectId ? activeProjectId : crypto.randomUUID(),
        name: isRefinement ? (projects.find(p => p.id === activeProjectId)?.name || targetPrompt.slice(0, 40)) : targetPrompt.slice(0, 40) + (targetPrompt.length > 40 ? '...' : ''),
        prompt: isRefinement ? (projects.find(p => p.id === activeProjectId)?.prompt || targetPrompt) : targetPrompt,
        files: generated,
        lastModified: Date.now()
      };

      if (isRefinement && activeProjectId) {
        setProjects(prev => prev.map(p => p.id === activeProjectId ? updatedProject : p));
      } else {
        setProjects(prev => [updatedProject, ...prev]);
      }
      
      loadProject(updatedProject);
      setRefinePrompt('');
      setViewMode('preview');
    } catch (err: any) {
      alert("Forge Error: " + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const updateFileContent = (newContent: string) => {
    if (!activeFileName) return;
    const updatedFiles = files.map(f => f.name === activeFileName ? { ...f, content: newContent } : f);
    setFiles(updatedFiles);
    if (activeProjectId) {
      setProjects(projects.map(p => p.id === activeProjectId ? { ...p, files: updatedFiles, lastModified: Date.now() } : p));
    }
  };

  const deleteProject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = projects.filter(p => p.id !== id);
    setProjects(updated);
    if (activeProjectId === id) {
      setActiveProjectId(null);
      setFiles([]);
      setPrompt('');
      localStorage.removeItem(ACTIVE_PROJECT_KEY);
    }
  };

  const activeFile = files.find(f => f.name === activeFileName) || null;

  return (
    <div className="h-screen flex flex-col bg-[#020617] text-slate-200 overflow-hidden font-sans">
      <header className="h-16 md:h-20 border-b border-white/5 bg-slate-950/80 backdrop-blur-md flex items-center justify-between px-4 md:px-6 shrink-0 z-50 shadow-2xl">
        <div className="flex items-center gap-3 cursor-pointer group shrink-0" onClick={() => window.location.reload()}>
          <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-blue-600 to-indigo-500 rounded-lg md:rounded-xl flex items-center justify-center shadow-lg group-hover:rotate-6 transition-transform">
            <i className="fas fa-hammer text-white text-base md:text-xl"></i>
          </div>
          <span className="text-sm md:text-2xl font-black tracking-tighter text-white hidden sm:block">WEBFORGE <span className="text-blue-500">AI</span></span>
        </div>

        <div className="flex-1 max-w-3xl mx-2 md:mx-8 relative flex gap-3">
          {!activeProjectId ? (
            <div className="relative flex-1 group">
              <i className="fas fa-sparkles absolute left-4 top-1/2 -translate-y-1/2 text-blue-400 opacity-50 group-focus-within:opacity-100 transition-opacity hidden md:block"></i>
              <input 
                ref={mainInputRef}
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleGenerate(false)}
                placeholder="Describe your vision..."
                className="w-full bg-white/5 border border-white/10 rounded-xl md:rounded-2xl py-2.5 md:py-4 pl-4 md:pl-12 pr-4 text-sm md:text-xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 transition-all placeholder:text-slate-600 font-medium"
              />
            </div>
          ) : (
            <div className="flex-1 flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-2 md:py-3 overflow-hidden">
                <i className="fas fa-file-invoice text-blue-500/60 hidden sm:block"></i>
                <span className="text-[11px] md:text-lg font-bold truncate text-slate-300">
                    {projects.find(p => p.id === activeProjectId)?.name}
                </span>
                <button 
                    onClick={() => {setActiveProjectId(null); setFiles([]); setPrompt('');}}
                    className="ml-auto text-[10px] md:text-sm font-black text-blue-500 hover:text-blue-400 transition-colors flex items-center gap-1 shrink-0 uppercase tracking-widest"
                >
                    <i className="fas fa-plus"></i> <span className="hidden sm:inline">New Project</span>
                </button>
            </div>
          )}
          {!activeProjectId && (
            <button 
              onClick={() => handleGenerate(false)}
              disabled={isGenerating || !prompt}
              className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 px-4 md:px-10 rounded-xl md:rounded-2xl font-black text-xs md:text-lg transition-all shadow-xl shadow-blue-900/30 active:scale-95 flex items-center gap-2 shrink-0 tracking-tight"
            >
              {isGenerating ? <i className="fas fa-circle-notch fa-spin"></i> : "BUILD"}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 md:gap-3 shrink-0">
            <button 
                onClick={() => setShowVault(true)}
                className="p-2 md:p-4 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl md:rounded-2xl transition-all relative"
            >
                <i className="fas fa-archive text-lg md:text-xl"></i>
                {projects.length > 0 && <span className="absolute top-2 right-2 md:top-3 md:right-3 w-2 h-2 md:w-2.5 md:h-2.5 bg-blue-500 rounded-full border-2 border-slate-950"></span>}
            </button>
            <button 
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="md:hidden p-2 text-slate-400 hover:text-white bg-white/5 rounded-lg"
            >
                <i className="fas fa-bars"></i>
            </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden relative">
        {isSidebarOpen && (
          <div className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-[59]" onClick={() => setIsSidebarOpen(false)} />
        )}

        <aside className={`
          fixed inset-y-0 left-0 z-[60] w-72 md:relative md:translate-x-0 bg-[#020617] border-r border-white/5 flex flex-col transition-transform duration-300
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
            <div className="p-4 flex items-center justify-between border-b border-white/5 shrink-0">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Explorer</span>
                <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-slate-600 hover:text-white p-2">
                    <i className="fas fa-times"></i>
                </button>
            </div>
            
            <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1 custom-scrollbar">
                {files.map(file => (
                    <button 
                        key={file.name}
                        onClick={() => { setActiveFileName(file.name); if(window.innerWidth < 768) setIsSidebarOpen(false); }}
                        className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition-all ${activeFileName === file.name ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-lg' : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'}`}
                    >
                        <span className="w-5 text-center shrink-0">
                            {file.type === FileType.HTML && <i className="fab fa-html5 text-orange-500 text-lg"></i>}
                            {file.type === FileType.CSS && <i className="fab fa-css3-alt text-blue-400 text-lg"></i>}
                            {file.type === FileType.JS && <i className="fab fa-js text-yellow-500 text-lg"></i>}
                            {file.type === FileType.PHP && <i className="fab fa-php text-indigo-400 text-lg"></i>}
                            {file.type === FileType.SQL && <i className="fas fa-database text-emerald-400 text-lg"></i>}
                        </span>
                        <span className="truncate font-bold flex-1 tracking-tight text-left">{file.name}</span>
                    </button>
                ))}
            </div>

            {activeProjectId && (
                <div className="p-4 border-t border-white/5 bg-slate-950/40">
                    <div className="relative group">
                        <textarea 
                            value={refinePrompt}
                            onChange={e => setRefinePrompt(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleGenerate(true))}
                            placeholder="Make changes..."
                            className="w-full bg-slate-900 border border-white/10 rounded-xl p-4 text-sm md:text-base focus:outline-none focus:border-blue-500/50 transition-all resize-none h-32 placeholder:text-slate-600 leading-relaxed font-medium"
                        />
                        <button 
                            disabled={!refinePrompt || isGenerating}
                            onClick={() => handleGenerate(true)}
                            className="absolute bottom-3 right-3 p-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white rounded-xl transition-all shadow-lg shadow-blue-900/40 active:scale-90"
                        >
                            <i className={`fas ${isGenerating ? 'fa-spinner fa-spin' : 'fa-paper-plane'} text-xs md:text-sm`}></i>
                        </button>
                    </div>
                    <p className="text-[10px] text-slate-600 mt-2 font-black uppercase tracking-tighter text-center">Refinement Engine</p>
                </div>
            )}
        </aside>

        <section className="flex-1 flex flex-col overflow-hidden relative">
            <div className="h-14 border-b border-white/5 bg-slate-950/20 flex items-center px-4 justify-between shrink-0">
                <div className="flex bg-white/5 p-1 rounded-xl border border-white/5 shadow-inner">
                    <button 
                        onClick={() => setViewMode('preview')} 
                        className={`px-5 py-1.5 rounded-lg text-[10px] md:text-[12px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${viewMode === 'preview' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        <i className="fas fa-desktop"></i> <span className="hidden sm:inline">Live Preview</span>
                    </button>
                    <button 
                        onClick={() => setViewMode('code')} 
                        className={`px-5 py-1.5 rounded-lg text-[10px] md:text-[12px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${viewMode === 'code' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        <i className="fas fa-code"></i> <span className="hidden sm:inline">Source Code</span>
                    </button>
                </div>
                
                {activeFileName && (
                    <div className="hidden sm:flex items-center gap-4">
                         <div className="px-3 py-1 bg-blue-500/10 rounded-full border border-blue-500/20 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                            <span className="text-[10px] text-blue-400 font-black uppercase tracking-tighter">{activeFileName}</span>
                        </div>
                    </div>
                )}
            </div>

            <div className="flex-1 p-2 md:p-5 overflow-hidden">
                {files.length > 0 ? (
                    <div className="h-full rounded-xl md:rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-[#0d1117]">
                        {viewMode === 'preview' ? (
                            <Preview files={files} />
                        ) : (
                            <Editor activeFile={activeFile} onContentChange={updateFileContent} />
                        )}
                    </div>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center p-4 space-y-8 animate-in fade-in zoom-in duration-1000">
                        <div className="relative">
                            <div className="absolute -inset-10 bg-blue-600/10 rounded-full blur-3xl animate-pulse"></div>
                            <div className="w-24 h-24 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-3xl flex items-center justify-center border border-blue-400/20 shadow-2xl rotate-3">
                                <i className="fas fa-bolt-lightning text-4xl text-white"></i>
                            </div>
                        </div>
                        <div className="max-w-xl">
                            <h2 className="text-3xl md:text-5xl font-black text-white mb-4 tracking-tighter uppercase italic">Synthesis Engine</h2>
                            <p className="text-slate-500 text-sm md:text-lg leading-relaxed px-4 font-medium">
                                Describe any website, app interface, or complex logic. 
                                Our lightning-fast model will forge your blueprint instantly.
                            </p>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl px-4">
                            {[
                                { title: 'Modern SaaS', icon: 'fa-rocket', prompt: 'A SaaS landing page for a cloud host with glassmorphism and animated gradients.' },
                                { title: 'Portfolio Pro', icon: 'fa-palette', prompt: 'Personal portfolio for a developer with grid layout and dark/light toggle logic.' },
                            ].map((item, idx) => (
                                <button key={idx} onClick={() => {setPrompt(item.prompt); mainInputRef.current?.focus();}} 
                                    className="p-5 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 hover:border-blue-500/30 transition-all text-left group flex flex-col gap-3">
                                    <i className={`fas ${item.icon} text-blue-500 group-hover:scale-110 transition-transform`}></i>
                                    <div>
                                        <h4 className="text-sm font-black text-slate-200 uppercase tracking-widest mb-1">{item.title}</h4>
                                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{item.prompt}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {isGenerating && (
                <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-2xl flex flex-col items-center justify-center z-[200] animate-in fade-in duration-300 p-6">
                    <div className="relative w-40 h-40 md:w-56 md:h-56 mb-8 md:mb-12">
                        <div className="absolute inset-0 border-[6px] border-blue-500/10 rounded-full"></div>
                        <div className="absolute inset-0 border-[6px] border-t-blue-500 rounded-full animate-spin"></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <i className="fas fa-microchip text-4xl md:text-6xl text-blue-400 animate-pulse"></i>
                        </div>
                    </div>
                    <div className="text-center">
                        <h3 className="text-2xl md:text-4xl font-black text-white mb-2 tracking-tighter uppercase italic">Forging Matrix</h3>
                        <p className="text-blue-400 font-mono text-[10px] md:text-sm tracking-[0.4em] uppercase animate-pulse">{LOADING_STATUSES[loadingStatusIdx]}</p>
                    </div>
                </div>
            )}
        </section>
      </main>

      {showVault && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-3 md:p-6">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xl transition-all" onClick={() => setShowVault(false)}></div>
          <div className="relative w-full max-w-4xl bg-[#020617] border border-white/10 rounded-3xl md:rounded-[40px] shadow-[0_0_100px_rgba(37,99,235,0.15)] overflow-hidden flex flex-col max-h-[90vh] md:max-h-[85vh] animate-in zoom-in-95 slide-in-from-bottom-10 duration-500">
            <div className="p-6 md:p-10 border-b border-white/5 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-2xl md:text-4xl font-black text-white tracking-tighter uppercase italic">Forge Vault</h2>
                <p className="text-[10px] md:text-xs text-slate-500 font-bold uppercase tracking-[0.2em] mt-1">Synthesis Archives</p>
              </div>
              <button onClick={() => setShowVault(false)} className="w-12 h-12 md:w-16 md:h-16 flex items-center justify-center bg-white/5 hover:bg-rose-500 hover:text-white text-slate-400 rounded-full transition-all">
                <i className="fas fa-times text-lg"></i>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 md:p-10 grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 custom-scrollbar">
              {projects.length === 0 ? (
                <div className="col-span-full py-12 md:py-20 text-center opacity-20">
                  <i className="fas fa-inbox text-5xl md:text-7xl mb-4"></i>
                  <p className="font-mono text-sm md:text-lg">VAULT_EMPTY</p>
                </div>
              ) : (
                projects.map(p => (
                  <div 
                    key={p.id} 
                    onClick={() => loadProject(p)} 
                    className={`group relative p-6 md:p-8 rounded-3xl cursor-pointer transition-all border ${activeProjectId === p.id ? 'bg-blue-600/10 border-blue-500/50 ring-2 ring-blue-500/20' : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'}`}
                  >
                    <div className="flex items-start justify-between mb-4 md:mb-6">
                        <div className="w-12 h-12 md:w-16 md:h-16 bg-slate-900 border border-white/5 rounded-2xl flex items-center justify-center text-blue-500 shadow-xl group-hover:scale-110 transition-transform">
                            <i className="fas fa-code-branch text-xl md:text-2xl"></i>
                        </div>
                        <button 
                            onClick={(e) => deleteProject(p.id, e)} 
                            className="p-3 text-slate-600 hover:text-rose-500 transition-colors opacity-100 md:opacity-0 group-hover:opacity-100"
                        >
                            <i className="fas fa-trash-alt text-sm md:text-base"></i>
                        </button>
                    </div>
                    <div>
                        <h3 className="text-white font-black truncate text-lg md:text-2xl tracking-tighter mb-1 italic">{p.name}</h3>
                        <p className="text-slate-500 text-[10px] md:text-xs uppercase font-black tracking-widest">{new Date(p.lastModified).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
      `}</style>
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);
