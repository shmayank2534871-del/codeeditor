
import React, { useMemo, useState, useEffect } from 'react';
import { WebFile, FileType } from '../types';

interface PreviewProps {
  files: WebFile[];
}

const Preview: React.FC<PreviewProps> = ({ files }) => {
  const [key, setKey] = useState(0);

  const srcDoc = useMemo(() => {
    const htmlFile = files.find(f => f.type === FileType.HTML);
    const cssFiles = files.filter(f => f.type === FileType.CSS);
    const jsFiles = files.filter(f => f.type === FileType.JS);

    if (!htmlFile) return `
      <html>
        <body style="background: #020617; color: #475569; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: -apple-system, sans-serif; margin: 0; text-align: center; padding: 20px;">
          <div style="font-size: 4rem; margin-bottom: 1rem; opacity: 0.1; transform: rotate(-10deg);">🎨</div>
          <h1 style="color: white; margin: 0; font-weight: 900; letter-spacing: -0.05em; font-size: 1.5rem;">Matrix Empty</h1>
          <p style="font-weight: 500; font-size: 1rem; opacity: 0.5;">No index.html detected.</p>
        </body>
      </html>
    `;

    let content = htmlFile.content;

    if (!content.includes('cdn.tailwindcss.com')) {
      const tailwindScript = '<script src="https://cdn.tailwindcss.com"></script>';
      if (content.includes('</head>')) {
        content = content.replace('</head>', `${tailwindScript}\n</head>`);
      } else {
        content = `<head>${tailwindScript}</head>\n${content}`;
      }
    }

    if (!content.includes('cdnjs.cloudflare.com/ajax/libs/font-awesome')) {
        const fa = '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">';
        content = content.replace('</head>', `${fa}\n</head>`);
    }

    const cssStyles = cssFiles.map(f => `<style data-name="${f.name}">${f.content}</style>`).join('\n');
    content = content.replace('</head>', `${cssStyles}\n</head>`);
    
    const jsScripts = jsFiles.map(f => `<script data-name="${f.name}">${f.content}</script>`).join('\n');
    if (content.includes('</body>')) {
        content = content.replace('</body>', `${jsScripts}\n</body>`);
    } else {
        content += `\n${jsScripts}`;
    }

    return content;
  }, [files]);

  return (
    <div className="h-full bg-white flex flex-col overflow-hidden">
      {/* Responsive Browser Chrome */}
      <div className="bg-[#1e293b] px-3 md:px-4 py-2 md:py-3 flex items-center gap-2 md:gap-4 shrink-0 shadow-xl relative z-20">
        <div className="hidden sm:flex gap-1.5 shrink-0">
          <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-[#27c93f]"></div>
        </div>
        <div className="flex-1 flex items-center justify-center">
            <div className="w-full max-w-xl bg-[#0f172a] border border-white/5 rounded-lg md:rounded-xl px-3 py-1 md:py-1.5 flex items-center gap-2 shadow-inner overflow-hidden">
                <i className="fas fa-lock text-[#27c93f] text-[8px] md:text-[10px]"></i>
                <div className="flex-1 text-[9px] md:text-[11px] text-slate-400 truncate font-mono select-all">
                   forge.workspace/live
                </div>
                <button 
                    onClick={() => setKey(k => k + 1)}
                    className="text-slate-600 hover:text-white transition-all transform active:rotate-180 duration-500"
                >
                    <i className="fas fa-rotate-right text-[9px] md:text-[10px]"></i>
                </button>
            </div>
        </div>
      </div>

      <div className="flex-1 bg-slate-50 relative">
        <iframe
            key={key}
            title="Preview"
            srcDoc={srcDoc}
            className="w-full h-full border-none"
            sandbox="allow-scripts allow-modals allow-forms allow-popups"
        />
      </div>
    </div>
  );
};

export default Preview;
