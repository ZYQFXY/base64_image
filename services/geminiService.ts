import { GoogleGenAI } from "@google/genai";

// Initialize the Gemini AI client
// Note: This relies on the environment variable API_KEY. 
// In a real deployed app, you would handle this via a backend proxy or user input.
const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const analyzeImage = async (base64Data: string, mimeType: string = 'image/png'): Promise<string> => {
  if (!apiKey) {
    throw new Error("未配置 API Key。无法使用 AI 功能。");
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          },
          {
            text: "请详细描述这张图片的内容。如果图片包含文字，请提取出来。请用中文回答。"
          }
        ]
      }
    });

    return response.text || "无法生成描述。";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("AI 分析失败，请检查网络或 API 配额。");
  }
};