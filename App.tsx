
import React, { useState, useEffect } from 'react';
import { generateWebsite } from './services/geminiService';
import { WebFile, FileType, ViewMode, Project } from './types';
import Editor from './components/Editor';
import Preview from './components/Preview';

const STORAGE_KEY = 'webforge_projects';
const ACTIVE_PROJECT_KEY = 'webforge_active_id';

const THEMES = [
  {
    name: "Classic Blue",
    vars: {
      primary: "#2563eb",
      secondary: "#64748b",
      background: "#ffffff",
      text: "#0f172a",
      accent: "#3b82f6"
    }
  },
  {
    name: "Midnight Rose",
    vars: {
      primary: "#e11d48",
      secondary: "#4c0519",
      background: "#020617",
      text: "#f1f5f9",
      accent: "#fb7185"
    }
  },
  {
    name: "Emerald City",
    vars: {
      primary: "#10b981",
      secondary: "#064e3b",
      background: "#f0fdf4",
      text: "#064e3b",
      accent: "#34d399"
    }
  },
  {
    name: "Cyberpunk",
    vars: {
      primary: "#f0f",
      secondary: "#0ff",
      background: "#120458",
      text: "#fff",
      accent: "#ffee00"
    }
  },
  {
    name: "Nordic Frost",
    vars: {
      primary: "#88c0d0",
      secondary: "#4c566a",
      background: "#eceff4",
      text: "#2e3440",
      accent: "#81a1c1"
    }
  }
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

  const switchToStyles = () => {
    const cssFile = files.find(f => f.type === FileType.CSS);
    if (cssFile) setActiveFileName(cssFile.name);
    setViewMode('styles');
  };

  const applyTheme = (theme: typeof THEMES[0]) => {
    let cssFile = files.find(f => f.type === FileType.CSS);
    if (!cssFile) {
        // Create a new CSS file if none exists
        cssFile = { name: 'styles.css', type: FileType.CSS, content: '' };
        setFiles(prev => [...prev, cssFile!]);
    }

    const themeBlock = `:root {\n` + 
      Object.entries(theme.vars).map(([k, v]) => `  --${k}: ${v};`).join('\n') + 
      `\n}\n\n`;

    // Try to replace existing :root or prepend
    const rootRegex = /:root\s*\{[\s\S]*?\}/;
    const newContent = cssFile.content.match(rootRegex) 
      ? cssFile.content.replace(rootRegex, themeBlock.trim())
      : themeBlock + cssFile.content;

    setFiles(prev => prev.map(f => f.type === FileType.CSS ? { ...f, content: newContent } : f));
    setActiveFileName(cssFile.name);
  };

  const activeFile = files.find(f => f.name === activeFileName) || null;

  return (
    <div className="h-screen flex flex-col font-sans bg-slate-950 text-slate-200">
      {/* Header */}
      <header className="h-auto md:h-20 border-b border-slate-800 bg-slate-900 flex flex-col md:flex-row items-center justify-between px-6 py-4 md:py-0 shrink-0 gap-4">
        <div className="flex items-center justify-between w-full md:w-auto gap-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="md:hidden text-slate-400 hover:text-white p-1">
              <i className={`fas ${isSidebarOpen ? 'fa-times' : 'fa-bars'} text-xl`}></i>
            </button>
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <i className="fas fa-hammer text-white text-lg"></i>
            </div>
            <h1 className="text-xl md:text-2xl font-black bg-gradient-to-br from-white via-slate-200 to-slate-500 bg-clip-text text-transparent truncate tracking-tight">
              WebForge <span className="text-blue-500">AI</span>
            </h1>
          </div>
          <div className="flex md:hidden items-center gap-4">
            <button onClick={() => setShowProjectManager(true)} className="text-slate-400"><i className="fas fa-folder-open"></i></button>
          </div>
        </div>

        <div className="w-full md:flex-1 md:max-w-3xl flex items-center gap-3">
            <div className="relative flex-1 group">
                <i className="fas fa-magic absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors text-lg"></i>
                <input
                    type="text"
                    placeholder="Describe your website project in detail..."
                    className="w-full bg-slate-800/50 border border-slate-700/50 rounded-2xl py-3.5 pl-12 pr-4 text-base md:text-lg focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:text-slate-600 shadow-inner"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                />
            </div>
            <button onClick={handleGenerate} disabled={isGenerating || !prompt}
                className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed text-white px-6 md:px-8 py-3.5 rounded-2xl text-base font-bold transition-all flex items-center gap-3 shrink-0 shadow-xl shadow-blue-900/20 active:scale-95"
            >
                {isGenerating ? <><i className="fas fa-circle-notch fa-spin"></i> Building</> : <><i className="fas fa-rocket"></i> Generate</>}
            </button>
        </div>

        <div className="hidden md:flex items-center gap-6">
            <button onClick={() => setShowProjectManager(true)} className="text-slate-400 hover:text-white transition-colors text-sm font-medium flex items-center gap-2 group">
                <i className="fas fa-folder-open group-hover:text-blue-400"></i> Projects
            </button>
            {files.length > 0 && (
                <button onClick={handleDownload} className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-4 py-2 rounded-xl transition-all text-sm font-semibold flex items-center gap-2">
                    <i className="fas fa-download"></i> Export
                </button>
            )}
        </div>
      </header>

      {/* Project Manager Modal */}
      {showProjectManager && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" onClick={() => setShowProjectManager(false)}></div>
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <div><h2 className="text-xl font-bold text-white">Project Manager</h2><p className="text-slate-500 text-sm">Resume your previous creations</p></div>
              <button onClick={() => setShowProjectManager(false)} className="text-slate-500 hover:text-white transition-colors"><i className="fas fa-times text-xl"></i></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {projects.length === 0 ? (
                <div className="py-20 text-center"><i className="fas fa-folder-open text-5xl text-slate-800 mb-4"></i><p className="text-slate-500">No saved projects found.</p></div>
              ) : (
                projects.map(p => (
                  <div key={p.id} onClick={() => loadProject(p)} className={`flex items-center justify-between p-4 rounded-2xl cursor-pointer transition-all border ${activeProjectId === p.id ? 'bg-blue-600/10 border-blue-500/50' : 'bg-slate-800/50 border-slate-700/50 hover:bg-slate-800 hover:border-slate-600'}`}>
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-12 h-12 bg-slate-700 rounded-xl flex items-center justify-center text-xl text-blue-400"><i className="fas fa-file-code"></i></div>
                      <div className="min-w-0"><h3 className="text-white font-semibold truncate">{p.name}</h3><p className="text-slate-500 text-xs truncate max-w-md">{p.prompt}</p><p className="text-[10px] text-slate-600 mt-1 uppercase font-bold">Modified: {new Date(p.lastModified).toLocaleDateString()}</p></div>
                    </div>
                    <button onClick={(e) => deleteProject(p.id, e)} className="p-3 text-slate-600 hover:text-red-400 transition-colors"><i className="fas fa-trash-alt"></i></button>
                  </div>
                ))
              )}
            </div>
            <div className="p-4 bg-slate-900/50 border-t border-slate-800">
              <button onClick={() => { setFiles([]); setActiveProjectId(null); setPrompt(''); setShowProjectManager(false); }}
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition-all border border-slate-700">+ Start New Project</button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Mobile Sidebar Overlay */}
        {isSidebarOpen && <div className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)}></div>}

        {/* Sidebar - File Explorer */}
        <aside className={`absolute md:relative z-50 md:z-0 w-72 md:w-64 h-full bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
            <div className="p-4 uppercase text-[10px] font-bold text-slate-500 tracking-wider flex justify-between items-center">
                <span>Project Explorer</span>
                {files.length > 0 && <span className="bg-slate-800 px-2 py-0.5 rounded text-blue-400">{files.length}</span>}
            </div>
            <div className="flex-1 overflow-y-auto px-2 space-y-1">
                {files.length === 0 ? (<div className="text-slate-600 text-xs px-2 italic mt-4 text-center">No project files generated yet.</div>) : (
                    files.map(file => (
                        <button key={file.name} onClick={() => { setActiveFileName(file.name); setIsSidebarOpen(false); if (viewMode === 'preview' && (file.type === FileType.PHP || file.type === FileType.SQL)) setViewMode('code'); }}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-all text-left ${activeFileName === file.name ? 'bg-blue-600/15 text-blue-400 border border-blue-600/30 font-medium' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}>
                            <span className="w-5 text-center">
                                {file.type === FileType.HTML && <i className="fab fa-html5 text-orange-400"></i>}
                                {file.type === FileType.CSS && <i className="fab fa-css3-alt text-blue-400"></i>}
                                {file.type === FileType.JS && <i className="fab fa-js text-yellow-400"></i>}
                                {file.type === FileType.PHP && <i className="fab fa-php text-indigo-400"></i>}
                                {file.type === FileType.SQL && <i className="fas fa-database text-emerald-400"></i>}
                            </span>
                            <span className="truncate">{file.name}</span>
                        </button>
                    ))
                )}
            </div>
            {error && <div className="p-4 m-2 bg-red-900/20 border border-red-800/30 rounded-lg text-xs text-red-400"><i className="fas fa-exclamation-circle mr-2"></i>{error}</div>}
        </aside>

        {/* Workspace Area */}
        <section className="flex-1 flex flex-col bg-slate-950 overflow-hidden relative">
            {/* Theme Customizer Drawer */}
            {showThemeDrawer && (
                <div className="absolute top-12 right-4 bottom-4 w-72 bg-slate-900/95 border border-slate-700/50 backdrop-blur-xl z-50 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-300">
                    <div className="p-4 border-b border-slate-800 flex justify-between items-center">
                        <span className="font-bold text-sm">Theme Gallery</span>
                        <button onClick={() => setShowThemeDrawer(false)} className="text-slate-500 hover:text-white"><i className="fas fa-times"></i></button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">Predefined Presets</p>
                        {THEMES.map(theme => (
                            <button 
                                key={theme.name}
                                onClick={() => applyTheme(theme)}
                                className="w-full text-left p-3 rounded-xl bg-slate-800/50 hover:bg-slate-800 border border-slate-700/30 transition-all group"
                            >
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-sm font-medium">{theme.name}</span>
                                    <div className="flex gap-1">
                                        <div className="w-3 h-3 rounded-full border border-white/10" style={{backgroundColor: theme.vars.primary}}></div>
                                        <div className="w-3 h-3 rounded-full border border-white/10" style={{backgroundColor: theme.vars.background}}></div>
                                    </div>
                                </div>
                                <div className="flex h-1 gap-0.5 rounded-full overflow-hidden opacity-50 group-hover:opacity-100 transition-opacity">
                                    <div className="flex-1" style={{backgroundColor: theme.vars.primary}}></div>
                                    <div className="flex-1" style={{backgroundColor: theme.vars.accent}}></div>
                                    <div className="flex-1" style={{backgroundColor: theme.vars.secondary}}></div>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Workspace Controls */}
            <div className="h-12 border-b border-slate-800 bg-slate-900/50 flex items-center px-4 justify-between shrink-0 overflow-x-auto no-scrollbar">
                <div className="flex gap-1 bg-slate-800 p-1 rounded-lg">
                    <button onClick={() => setViewMode('preview')} className={`px-3 md:px-5 py-1 rounded-md text-[10px] md:text-xs font-medium transition-all flex items-center gap-2 shrink-0 ${viewMode === 'preview' ? 'bg-slate-700 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'}`}>
                        <i className="fas fa-eye"></i> <span className="hidden sm:inline">Preview</span>
                    </button>
                    <button onClick={() => switchToStyles()} className={`px-3 md:px-5 py-1 rounded-md text-[10px] md:text-xs font-medium transition-all flex items-center gap-2 shrink-0 ${viewMode === 'styles' ? 'bg-blue-600/20 text-blue-400 shadow-md border border-blue-500/30' : 'text-slate-400 hover:text-slate-200'}`}>
                        <i className="fas fa-brush"></i> <span className="hidden sm:inline">Styles</span>
                    </button>
                    <button onClick={() => setViewMode('code')} className={`px-3 md:px-5 py-1 rounded-md text-[10px] md:text-xs font-medium transition-all flex items-center gap-2 shrink-0 ${viewMode === 'code' ? 'bg-slate-700 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'}`}>
                        <i className="fas fa-code"></i> <span className="hidden sm:inline">Code Editor</span>
                    </button>
                </div>

                <div className="flex items-center gap-3">
                    {viewMode === 'styles' && (
                        <button 
                            onClick={() => setShowThemeDrawer(!showThemeDrawer)}
                            className="bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all flex items-center gap-2"
                        >
                            <i className="fas fa-palette"></i> Themes
                        </button>
                    )}
                    <div className="text-[10px] text-slate-500 font-mono hidden sm:block truncate ml-4">{activeFileName ? activeFileName : 'ready'}</div>
                </div>
            </div>

            {/* Viewport */}
            <div className="flex-1 p-2 md:p-4 relative">
                {viewMode === 'preview' ? (
                    files.length > 0 ? (
                        <div className="w-full h-full relative"><Preview files={files} />
                            {(activeFile?.type === FileType.PHP || activeFile?.type === FileType.SQL) && (
                                <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center rounded-xl border border-slate-800 backdrop-blur-md p-6 text-center z-10">
                                    <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mb-6"><i className={`fas ${activeFile.type === FileType.PHP ? 'fa-server' : 'fa-database'} text-blue-400 text-2xl`}></i></div>
                                    <h3 className="text-lg font-semibold mb-2 text-white">Backend Component: {activeFile.name}</h3><p className="text-slate-400 max-w-sm mb-6 text-sm">Server-side {activeFile.type.toUpperCase()} logic cannot be executed directly in the browser preview.</p>
                                    <button onClick={() => setViewMode('code')} className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-6 py-2 rounded-lg transition-all text-sm font-medium">Edit Backend Code</button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-700 border-2 border-dashed border-slate-800 rounded-2xl p-8 text-center">
                            <div className="relative mb-6"><i className="fas fa-layer-group text-7xl opacity-10"></i><i className="fas fa-wand-magic-sparkles absolute -bottom-2 -right-2 text-2xl text-blue-500/30"></i></div>
                            <h2 className="text-xl font-medium text-slate-500 mb-2">Build your vision</h2><p className="max-w-xs text-sm opacity-60">Enter a description above to generate a full-stack website with HTML, CSS, JS, and PHP.</p>
                        </div>
                    )
                ) : (
                    <div className="w-full h-full rounded-xl overflow-hidden border border-slate-800 shadow-2xl"><Editor activeFile={activeFile} onContentChange={handleFileContentChange} /></div>
                )}
                {isGenerating && (
                    <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-lg flex flex-col items-center justify-center z-[60] p-6 text-center">
                        <div className="relative w-24 h-24 mb-8"><div className="absolute inset-0 border-4 border-blue-500/20 rounded-full"></div><div className="absolute inset-0 border-4 border-t-blue-500 rounded-full animate-spin"></div><div className="absolute inset-0 flex items-center justify-center"><i className="fas fa-hammer text-blue-500 text-2xl animate-pulse"></i></div></div>
                        <h2 className="text-xl font-bold text-white mb-2">WebForge is Crafting</h2><div className="flex gap-1 mb-4"><div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div><div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div><div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div></div>
                        <p className="text-slate-400 text-sm max-w-xs leading-relaxed italic">"Designing responsive layouts, writing optimized JavaScript, and architecting database schemas..."</p>
                    </div>
                )}
            </div>
        </section>
      </main>
    </div>
  );
};

export default App;
