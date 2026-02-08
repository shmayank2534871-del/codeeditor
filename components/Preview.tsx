
import React, { useMemo } from 'react';
import { WebFile, FileType } from '../types';

interface PreviewProps {
  files: WebFile[];
}

const Preview: React.FC<PreviewProps> = ({ files }) => {
  const srcDoc = useMemo(() => {
    const htmlFile = files.find(f => f.type === FileType.HTML);
    const cssFiles = files.filter(f => f.type === FileType.CSS);
    const jsFiles = files.filter(f => f.type === FileType.JS);

    if (!htmlFile) return `
      <html>
        <body style="background: #0f172a; color: #94a3b8; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: sans-serif; margin: 0; text-align: center; padding: 20px;">
          <div style="font-size: 4rem; margin-bottom: 1rem; opacity: 0.2;">🔍</div>
          <h1 style="color: white; margin: 0;">No Entry Point</h1>
          <p>The generated project doesn't have an index.html file yet.</p>
        </body>
      </html>
    `;

    let content = htmlFile.content;

    // Ensure Tailwind script is present in head for dynamic styles
    if (!content.includes('cdn.tailwindcss.com')) {
      const tailwindScript = '<script src="https://cdn.tailwindcss.com"></script>';
      if (content.includes('</head>')) {
        content = content.replace('</head>', `${tailwindScript}\n</head>`);
      } else {
        content = `<head>${tailwindScript}</head>\n${content}`;
      }
    }

    // Inject CSS
    const cssStyles = cssFiles.map(f => `<style data-name="${f.name}">${f.content}</style>`).join('\n');
    if (content.includes('</head>')) {
        content = content.replace('</head>', `${cssStyles}\n</head>`);
    } else {
        content = content.replace('>', `>${cssStyles}`);
    }
    
    // Inject JS (at the end of body)
    const jsScripts = jsFiles.map(f => `<script data-name="${f.name}">${f.content}</script>`).join('\n');
    if (content.includes('</body>')) {
        content = content.replace('</body>', `${jsScripts}\n</body>`);
    } else {
        content += `\n${jsScripts}`;
    }

    return content;
  }, [files]);

  return (
    <div className="h-full bg-slate-900 rounded-xl overflow-hidden shadow-2xl flex flex-col border border-slate-800">
      <div className="bg-slate-800 px-3 py-2 border-b border-slate-700 flex items-center gap-3 md:gap-4 shrink-0 overflow-x-auto no-scrollbar">
        <div className="flex gap-1.5 shrink-0">
          <div className="w-2.5 h-2.5 rounded-full bg-rose-500/50"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500/50"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/50"></div>
        </div>
        <div className="flex-1 min-w-[120px] bg-slate-950/50 border border-slate-700 rounded-md px-3 py-1 text-[10px] text-slate-500 truncate font-mono">
          gemini-webforge-preview://localhost:3000
        </div>
        <div className="flex gap-2 shrink-0">
            <button className="text-slate-500 hover:text-slate-300">
                <i className="fas fa-rotate-right text-[10px]"></i>
            </button>
        </div>
      </div>
      <div className="flex-1 bg-white relative">
        <iframe
            title="Live Preview"
            srcDoc={srcDoc}
            className="w-full h-full border-none"
            sandbox="allow-scripts allow-modals allow-forms allow-popups"
        />
      </div>
    </div>
  );
};

export default Preview;
