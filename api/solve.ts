import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

// This is a Vercel Serverless Function, which runs in a secure Node.js environment.
// The API_KEY is stored securely as an Environment Variable in Vercel, not exposed to the browser.
if (!process.env.API_KEY) {
    // This error will be logged on the server, not shown to the user.
    throw new Error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const PROMPT = `Extract the text from the provided CAPTCHA image. Your response should contain ONLY the characters visible in the image, in the order they appear. Do not include any descriptions, labels, or explanations. If you cannot read the text, return an empty string.`;

// Helper function to fetch image and convert to base64
async function imageUrlToBase64(imageUrl: string): Promise<{ base64: string; mimeType: string }> {
    const response = await fetch(imageUrl);

    if (!response.ok) {
        throw new Error(`Failed to fetch image. Status: ${response.status}`);
    }

    const blob = await response.blob();
    
    if (!blob.type.startsWith('image/')) {
        throw new Error(`Invalid content type: ${blob.type}. URL must point to an image.`);
    }

    const buffer = Buffer.from(await blob.arrayBuffer());
    const base64 = buffer.toString('base64');
    
    return { base64, mimeType: blob.type };
}

// Export a default function to handle requests
export default async function handler(request: Request) {
    // Only allow POST requests
    if (request.method !== 'POST') {
        return new Response(JSON.stringify({ error: 'Method not allowed' }), {
            status: 405,
            headers: { 'Content-Type': 'application/json' },
        });
    }

    try {
        const { imageUrl } = await request.json();

        if (!imageUrl || typeof imageUrl !== 'string') {
            return new Response(JSON.stringify({ error: 'imageUrl is required' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }
        
        // 1. Fetch the image and convert it
        const { base64, mimeType } = await imageUrlToBase64(imageUrl);

        // 2. Call the Gemini API
        const imagePart = {
            inlineData: { mimeType: mimeType, data: base64 },
        };
        const textPart = { text: PROMPT };

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [imagePart, textPart] },
            config: {
                thinkingConfig: { thinkingBudget: 0 },
            },
        });

        const extractedText = response.text.trim();

        // 3. Return the successful result
        return new Response(JSON.stringify({ text: extractedText }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });

    } catch (error) {
        console.error("Error in /api/solve:", error);
        const errorMessage = error instanceof Error ? error.message : "An unknown server error occurred.";
        
        // Return a generic server error
        return new Response(JSON.stringify({ error: errorMessage }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}
