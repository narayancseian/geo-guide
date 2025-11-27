// services/geminiService.ts
import { GoogleGenAI } from "@google/genai";
import { Coordinates, Message } from "../types";

const API_KEY = process.env.API_KEY || '';

const ai = new GoogleGenAI({ apiKey: API_KEY });

/**
 * Sends a message to the Gemini model with Google Maps grounding.
 */
export const sendMessageToGemini = async (
  prompt: string,
  history: Message[],
  userLocation: Coordinates | null
): Promise<{ text: string; groundingChunks: any[] }> => {
  if (!API_KEY) {
    throw new Error("API Key not found. Please check your environment configuration.");
  }

  // Create a simplified history string. 
  // We limit context to the last 10 messages to keep the prompt focused and efficient.
  const recentHistory = history.slice(-10);
  const conversationContext = recentHistory
    .map((msg) => `${msg.role === 'user' ? 'User' : 'Model'}: ${msg.text}`)
    .join('\n');

  const fullPrompt = `Context:\n${conversationContext}\n\nCurrent User Question: ${prompt}`;

  try {
    const model = 'gemini-2.5-flash';

    // Configure tools
    const tools: any[] = [{ googleMaps: {} }];
    
    // Configure retrieval config if location is available
    let toolConfig: any = undefined;
    if (userLocation) {
      toolConfig = {
        retrievalConfig: {
          latLng: {
            latitude: userLocation.latitude,
            longitude: userLocation.longitude,
          },
        },
      };
    }

    const response = await ai.models.generateContent({
      model,
      contents: fullPrompt,
      config: {
        tools,
        toolConfig,
        systemInstruction: `You are GeoGuide, an expert local guide and navigational assistant.
        
        Your Goal: Help users find specific places, restaurants, services, or landmarks using real-time Google Maps data.
        
        Guidelines:
        1. ALWAYS use the Google Maps tool to verify locations before answering.
        2. If you find places, mention them by name in your text so the user knows what you are referring to.
        3. Be concise. Do not list 10 places in text if the UI will show cards. Summarize the top 2-3 options and why they match the user's request.
        4. If the user asks for directions, provide a general idea (e.g., "It's a 10-minute drive north") and encourage them to click the map cards.
        5. Format your response with Markdown. Use bolding for place names.`,
      },
    });

    const text = response.text || "I found some information but couldn't generate a text summary.";
    
    // Extract grounding chunks safely
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    return {
      text,
      groundingChunks,
    };

  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "An error occurred while communicating with Gemini.");
  }
};