
import { GoogleGenAI } from "@google/genai";

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Fallback tips for when the API quota is exhausted or offline
const OFFLINE_TIPS = [
  "Radar indicates high volatility. Watch the 2.0x zone.",
  "System check: Engines stable. Next flight looks promising.",
  "Warning: Magnetic interference detected. Cash out early?",
  "Atmospheric pressure rising. Multipliers may spike.",
  "Radar scanning... Pattern recognition suggests a high peak.",
  "Flight path cleared. Ready for maximum thrust.",
  "Sensors picking up a potential crash cluster. Stay sharp.",
  "Engine temperature normal. Optimal for a mid-range run.",
  "Satellite link stable. Target 1.5x for safe returns.",
  "Ghost signal detected. The vector is behaving erratic."
];

let lastSuccessfulCall = 0;
const COOLDOWN_MS = 5000; // Wait at least 5 seconds between successful AI calls
let isQuotaExhausted = false;

export const getFlightAnalysis = async (history: number[], retries = 2, backoff = 2000): Promise<string> => {
  // If we know quota is exhausted, don't even try for a while
  if (isQuotaExhausted && Date.now() - lastSuccessfulCall < 60000) {
    return OFFLINE_TIPS[Math.floor(Math.random() * OFFLINE_TIPS.length)];
  }

  // Rate limiting local calls
  if (Date.now() - lastSuccessfulCall < COOLDOWN_MS) {
    return OFFLINE_TIPS[Math.floor(Math.random() * OFFLINE_TIPS.length)];
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are an AI Analyst for the game VectorX (a crash multiplier game). 
      The last few crash multipliers were: ${history.slice(-5).join(', ')}.
      Give a very short, punchy tip (max 8 words) for the next round. 
      Use a technical 'flight radar' tone. Do not give actual financial advice, just game flavor text.`,
    });

    const text = response.text;
    if (text) {
      lastSuccessfulCall = Date.now();
      isQuotaExhausted = false;
      return text;
    }
    
    return OFFLINE_TIPS[Math.floor(Math.random() * OFFLINE_TIPS.length)];
  } catch (error: any) {
    const errorMessage = error?.message || "";
    const isRateLimit = errorMessage.includes("429") || error?.status === 429 || errorMessage.includes("quota");

    if (isRateLimit) {
      isQuotaExhausted = true;
      lastSuccessfulCall = Date.now(); // Start cooldown
      console.warn("Gemini Quota Exhausted. Switching to local radar data.");
      
      if (retries > 0 && !errorMessage.includes("quota")) {
        await sleep(backoff);
        return getFlightAnalysis(history, retries - 1, backoff * 2);
      }
    }

    // Default return for any error
    return OFFLINE_TIPS[Math.floor(Math.random() * OFFLINE_TIPS.length)];
  }
};
