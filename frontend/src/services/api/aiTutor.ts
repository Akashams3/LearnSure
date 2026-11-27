import type { ChatMessage, SkillLevel } from "../../types/learning";
import { authHeaders, safeFetch } from "./client";

export async function sendTutorMessage(params: {
  studentName: string;
  topic: string;
  goal: string;
  level: SkillLevel;
  moduleTitle?: string | null;
  history: Array<{ role: ChatMessage["role"]; content: string }>;
  message: string;
}): Promise<{ reply: string; suggestedQuestions: string[] }> {
  return safeFetch<{ reply: string; suggestedQuestions: string[] }>(
    "/api/ai/tutor/chat",
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(params),
    },
    "Failed to communicate with AI Tutor API"
  );
}

export const askAITutor = sendTutorMessage;
