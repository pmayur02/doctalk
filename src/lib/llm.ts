import "server-only";
import OpenAI from "openai";

export const llm = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY!,
});

export const CHAT_MODEL = process.env.OPENROUTER_MODEL ?? "openrouter/free";