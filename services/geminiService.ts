
import { GoogleGenAI, Type } from "@google/genai";

// Circuit breaker state
let isQuotaExceeded = false;

const handleQuotaError = (error: any) => {
  // Check for various forms of 429/Resource Exhausted errors
  const is429 = 
    error?.code === 429 || 
    error?.status === 429 || 
    (error?.message && error.message.includes('429')) || 
    error?.status === 'RESOURCE_EXHAUSTED';

  if (is429) {
    if (!isQuotaExceeded) {
        console.warn("Gemini API Quota Exceeded. Switching to offline/fallback mode temporarily.");
        isQuotaExceeded = true;
        // Automatically reset the flag after 60 seconds
        setTimeout(() => {
            isQuotaExceeded = false;
            console.log("Retrying Gemini API connections...");
        }, 60000);
    }
    return true;
  }
  return false;
};

const getAiClient = () => {
  if (isQuotaExceeded) return null;
  if (!process.env.API_KEY) {
    console.warn("API_KEY not set");
    return null;
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export interface DrinkRecommendation {
  name: string;
  description: string;
  visualKeyword: string;
  type: string; // e.g., "The Usual", "Try Something New", "Chef's Special"
  cookiePairing: string; // New field for cookie suggestion
}

export const generateCoffeeFortune = async (): Promise<string> => {
  const ai = getAiClient();
  if (!ai) return "Enjoy your coffee!";

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: "Write a very short, witty, 1-sentence fortune cookie style message related to coffee, energy, or success. Do not use quotes.",
    });
    return response.text?.trim() || "Enjoy your coffee!";
  } catch (error) {
    if (!handleQuotaError(error)) {
        // Fix: Log string to avoid circular structure errors
        console.error("Error generating fortune:", error instanceof Error ? error.message : String(error));
    }
    return "May your coffee be strong and your Monday be short.";
  }
};

export const suggestDrink = async (weather: string, time: string, historyDescriptions: string[]): Promise<DrinkRecommendation[]> => {
  const ai = getAiClient();
  
  const fallback: DrinkRecommendation[] = [
    {
      name: "Classic Flat White",
      description: "A perfectly balanced classic for any time of day.",
      visualKeyword: "flat white coffee cookie pairing",
      type: "Classic Choice",
      cookiePairing: "Oatmeal Raisin Cookie"
    },
    {
      name: "Espresso Tonic",
      description: "A refreshing kick for a change of pace.",
      visualKeyword: "espresso tonic glass ice chocolate cookie",
      type: "Refresher",
      cookiePairing: "Dark Chocolate Chunk"
    },
    {
      name: "Caramel Macchiato",
      description: "Sweet indulgence for the soul.",
      visualKeyword: "caramel macchiato drizzle cookie side",
      type: "Sweet Treat",
      cookiePairing: "Salted Caramel Cookie"
    }
  ];

  if (!ai) return fallback;

  // Summarize history slightly to save tokens/context
  const recentHistory = historyDescriptions.slice(0, 5).join(", ");
  const historyContext = recentHistory ? `User's past orders: ${recentHistory}.` : "User is new.";

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are an expert barista at a high-end Coffee & Cookie shop. Context: Weather is ${weather}, Time is ${time}. ${historyContext}
      
      Generate exactly 3 distinct pairings in JSON format:
      1. A "Safe Bet" (classic).
      2. An "Adventurous Pick" (unique).
      3. A "Seasonal/Mood Special".

      Return a JSON Array of objects with these fields:
      - name: The name of the drink.
      - description: A short, alluring 1-sentence description.
      - visualKeyword: 2-3 keywords for a cinematic photo showing BOTH the drink AND the paired cookie (e.g. "latte art with chocolate chip cookie on side").
      - type: A short badge text (e.g., "Your Style", "Dare to Try", "Today's Vibe").
      - cookiePairing: A specific type of cookie that pairs perfectly with this drink (e.g. "White Chocolate Macadamia").
      
      Return JSON only.`,
      config: { 
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              description: { type: Type.STRING },
              visualKeyword: { type: Type.STRING },
              type: { type: Type.STRING },
              cookiePairing: { type: Type.STRING }
            },
            required: ["name", "description", "visualKeyword", "type", "cookiePairing"],
            propertyOrdering: ["name", "description", "visualKeyword", "type", "cookiePairing"]
          }
        }
      }
    });
    
    const text = response.text || "[]";
    return JSON.parse(text);
  } catch (error) {
    if (!handleQuotaError(error)) {
        // Fix: Log string to avoid circular structure errors
        console.error("Error getting suggestion:", error instanceof Error ? error.message : String(error));
    }
    return fallback;
  }
};

export const getRewardDetails = async (title: string): Promise<{ story: string; visualKeywords: string[] }> => {
  const ai = getAiClient();
  // Fallback if no API key
  if (!ai) {
    return {
        story: "Experience the rich heritage of our signature blend, crafted with passion using the finest ingredients from around the world.",
        visualKeywords: ["coffee beans", "roasting", "latte art"]
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate a brief, sophisticated origin story (max 2 sentences) and 3 specific visual keywords for an image carousel for a coffee shop reward titled "${title}".
      Return JSON: { "story": "...", "visualKeywords": ["...", "...", "..."] }`,
      config: { 
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            story: { type: Type.STRING },
            visualKeywords: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["story", "visualKeywords"]
        }
      }
    });
    const text = response.text || "{}";
    return JSON.parse(text);
  } catch (error) {
    if (!handleQuotaError(error)) {
        // Fix: Log string to avoid circular structure errors
        console.error("Error generating reward details:", error instanceof Error ? error.message : String(error));
    }
    return {
        story: "Hand-selected for quality and flavor, this reward represents the pinnacle of our coffee craftsmanship.",
        visualKeywords: ["cafe aesthetic", "espresso machine", "coffee cup"]
    };
  }
};

export const generateImagePrompt = async (title: string, description: string): Promise<string> => {
  const ai = getAiClient();
  if (!ai) return `${title} coffee shop cinematic`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Create a comma-separated list of visual keywords to generate a dark, cinematic, photorealistic 8k image for a coffee shop item.
      Item Title: "${title}"
      Item Description: "${description}"
      
      Keywords only (e.g. "steaming cup, dark background, golden light"):`,
    });
    return response.text?.trim() || `${title}, cinematic coffee photography`;
  } catch (error) {
    if (!handleQuotaError(error)) {
        // Fix: Log string to avoid circular structure errors
        console.error("Error generating prompt:", error instanceof Error ? error.message : String(error));
    }
    return `${title}, cinematic coffee photography`;
  }
};

export const generateMenuImagePrompt = async (name: string, category: string): Promise<string> => {
  const ai = getAiClient();
  const fallback = `${name} ${category} food photography photorealistic`;
  
  if (!ai) return fallback;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Create a highly descriptive, photorealistic prompt for generating an image of a food/drink item for a high-end cafe menu. 
      
      Item Name: "${name}"
      Category: "${category}"
      
      Requirements: 
      - Focus on the item centered, appetizing lighting, 8k resolution, cinematic depth of field.
      - Dark, elegant background to match a navy/gold theme.
      - No text in the image.
      
      Output ONLY the prompt string.`,
    });
    return response.text?.trim() || fallback;
  } catch (error) {
    if (!handleQuotaError(error)) {
        console.error("Error generating menu prompt:", error instanceof Error ? error.message : String(error));
    }
    return fallback;
  }
};
