
import { GoogleGenAI, Type } from "@google/genai";
import { FileType, WebFile } from "../types";

export const generateWebsite = async (prompt: string): Promise<WebFile[]> => {
  // Always create a new instance to ensure we use the latest injected API key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const model = "gemini-3-pro-preview";
  
  const response = await ai.models.generateContent({
    model: model,
    contents: `You are an expert full-stack web developer. Generate a complete, modern website based on this request: "${prompt}". 
    Include high-quality frontend (HTML5, Tailwind CSS via CDN, and Vanilla JS) and backend logic (PHP) with a clean MySQL database schema if relevant.
    Focus on responsive design and modern aesthetics. Return only the files in JSON format.`,
    config: {
      thinkingConfig: { thinkingBudget: 4000 },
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
