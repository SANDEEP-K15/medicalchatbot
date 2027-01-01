import { GoogleGenAI } from "@google/genai";

export const CHAT_MODEL = "gemini-3.8-flash";
export const EMBEDDING_MODEL = "gemini-embedding-2";
// Must match the vector size of the AstraDB collection
export const EMBEDDING_DIMENSIONS = 768;

export const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function embed(text: string): Promise<number[]> {
    const response = await genAI.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: text,
        config: { outputDimensionality: EMBEDDING_DIMENSIONS }
    });
    const values = response.embeddings?.[0]?.values;
    if (!values?.length) {
        throw new Error("Gemini returned no embedding");
    }
    return values;
}

// gemini-embedding-2 takes the task as a text prefix. Questions and stored
// documents need different ones for search to work well.
export const embedQuestion = (question: string) =>
    embed(`task: question answering | query: ${question}`);

export const embedDocument = (text: string) =>
    embed(`title: none | text: ${text}`);
