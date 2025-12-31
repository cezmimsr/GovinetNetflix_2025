
import { GoogleGenAI } from "@google/genai";
import { SecurityMetrics } from "../types";

// Generates a professional summary using the Gemini API
export const generateSecuritySummary = async (metrics: SecurityMetrics): Promise<string> => {
  // Creating a new instance right before the call ensures the most up-to-date API key is used
  const ai = new GoogleGenAI({
  apiKey: import.meta.env.VITE_GEMINI_API_KEY,
});

  
  // Safe calculation for growth percentage
  const growth = metrics.prevYearVolume > 0 
    ? ((metrics.currentYearVolume - metrics.prevYearVolume) / metrics.prevYearVolume * 100).toFixed(0)
    : "0";
  
  const prompt = `
    Context: Content Security & Piracy Protection Wrapped for ${metrics.customerName} in ${metrics.year}.
    Data: 
    - ${metrics.threatsBlocked} total threats blocked.
    - Growth: from ${metrics.prevYearVolume} to ${metrics.currentYearVolume} (+${growth}%).
    - Top Content: ${metrics.top5Content[0]?.name || 'N/A'}.
    
    Task: Generate a sharp, professional, and powerful 1-sentence summary in English about the success of ${metrics.customerName}'s content protection strategy.
    The tone should be elite, protective, and data-driven.
  `;

  // We let errors bubble up so that the App can handle specific key-related issues
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      temperature: 0.7,
    },
  });

  // Access the .text property directly (getter) and perform necessary cleanups
  return response.text?.trim().replace(/^"|"$/g, '') || "Your intellectual property was defended with world-class precision throughout the year.";
};
