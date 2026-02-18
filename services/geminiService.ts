
import { GoogleGenAI, Type } from "@google/genai";
import { FileType, WebFile } from "../types";

export const generateWebsite = async (prompt: string, currentFiles?: WebFile[]): Promise<WebFile[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  // Using gemini-3-flash-preview for maximum speed and efficiency
  const model = "gemini-3-flash-preview";
  
  const systemInstruction = `You are an expert full-stack web developer and UI/UX designer.
  Your goal is to build high-end, responsive, and functional websites.
  - Use HTML5, Tailwind CSS (via CDN), and Vanilla JavaScript.
  - If a backend is needed, provide clean PHP logic.
  - If a database is needed, provide a clear SQL schema.
  - Always focus on modern aesthetics: use gradients, subtle shadows, and clean typography.
  - Return ONLY the file structure in the specified JSON format.`;

  const userContent = currentFiles && currentFiles.length > 0 
    ? `UPDATE REQUEST: "${prompt}"
       CURRENT PROJECT FILES:
       ${currentFiles.map(f => `--- FILE: ${f.name} (${f.type}) ---\n${f.content}`).join('\n\n')}
       
       Please update the files according to the request. You can modify existing files or add new ones. 
       Return the ENTIRE updated file set for the project.`
    : `CREATE REQUEST: "${prompt}"
       Generate a complete, modern project based on this request. Include all necessary files to make it work.`;

  const response = await ai.models.generateContent({
    model: model,
    contents: userContent,
    config: {
      systemInstruction,
      // Disabling thinking budget to minimize latency and respond as fast as possible
      thinkingConfig: { thinkingBudget: 0 },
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
                type: { 
                  type: Type.STRING, 
                  description: "Must be one of: html, css, js, php, sql" 
                },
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

  if (!response.text) {
    throw new Error("The AI failed to generate any content. Please try a different prompt.");
  }

  try {
    const data = JSON.parse(response.text.trim());
    if (!data.files || !Array.isArray(data.files)) {
      throw new Error("Invalid response format from AI.");
    }
    return data.files.map((f: any) => ({
      ...f,
      type: f.type.toLowerCase() as FileType
    }));
  } catch (error) {
    console.error("Failed to parse Gemini response", error);
    throw new Error("The AI returned an invalid project structure. Try being more specific in your prompt.");
  }
};
