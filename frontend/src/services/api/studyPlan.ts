import type {
  GeneratedQuiz,
  PlacementResult,
  QuizAttempt,
  QuizQuestion,
  SkillLevel,
  StudyPlan,
} from "../../types/learning";
import { authHeaders, safeFetch } from "./client";

export async function generatePlacementQuiz(params: {
  studentName: string;
  topic: string;
  goal: string;
  dailyMinutes: number;
}): Promise<GeneratedQuiz> {
  const cleanTopic = params.topic || "Computer Science";
  try {
    const liveData = await safeFetch<GeneratedQuiz>(
      "/api/ai/placement/generate",
      {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ topic: cleanTopic, difficulty: "Intermediate" }),
      },
      "Failed to generate live placement quiz from AI"
    );
    if (liveData?.questions?.length) return liveData;
  } catch (err) {
    console.warn("Live placement quiz AI generation notice, trying alternative endpoint:", err);
  }

  try {
    const questions = await safeFetch<QuizQuestion[]>(
      `/api/placement/questions?topic=${encodeURIComponent(cleanTopic)}`,
      { headers: authHeaders() },
      "Failed to fetch placement questions"
    );
    if (questions && Array.isArray(questions) && questions.length > 0) {
      return {
        quizTitle: `${cleanTopic} Diagnostic Placement Assessment`,
        topic: cleanTopic,
        difficulty: "Intermediate",
        quizType: "placement",
        questions,
      };
    }
    throw new Error("AI did not return any placement questions.");
  } catch (err: any) {
    throw new Error(
      err?.message || "AI Placement Assessment is currently unavailable. Please verify your AI API key."
    );
  }
}

export async function submitPlacementQuizToBackend(
  topicOrPayload:
    | string
    | {
        topic: string;
        answers?: Array<{ questionId: string; selectedIndex: number }>;
        selectedAnswers?: number[];
        questions?: QuizQuestion[];
        assignedLevel?: SkillLevel;
        summary?: string;
        score?: number;
        total?: number;
        percentage?: number;
      },
  answers?: Array<{ questionId: string; selectedIndex: number }>
): Promise<PlacementResult> {
  const bodyPayload =
    typeof topicOrPayload === "string"
      ? { topic: topicOrPayload, answers: answers || [] }
      : topicOrPayload;

  return safeFetch<PlacementResult>(
    "/api/placement/submit",
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(bodyPayload),
    },
    "Failed to submit placement assessment to backend"
  );
}

export async function saveQuizAttemptToBackend(attempt: QuizAttempt): Promise<QuizAttempt> {
  return safeFetch<QuizAttempt>(
    "/api/quizzes/attempts",
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        quizTitle: attempt.quizTitle,
        quizType: attempt.quizType || "practice",
        topic: attempt.topic,
        difficulty: attempt.difficulty,
        moduleDay: attempt.moduleDay,
        questions: attempt.questions,
        selectedAnswers: attempt.selectedAnswers,
        score: attempt.score,
        total: attempt.total,
        percentage: attempt.percentage,
        strongAreas: attempt.strongAreas,
        weakAreas: attempt.weakAreas,
      }),
    },
    "Failed to save quiz attempt to backend"
  );
}

export async function fetchLatestPlacementResult(): Promise<PlacementResult | null> {
  try {
    return await safeFetch<PlacementResult>("/api/placement/result", {
      headers: authHeaders(),
    });
  } catch {
    return null;
  }
}

export async function generateStudyPlan(params: {
  studentName: string;
  topic: string;
  goal: string;
  dailyMinutes: number;
  level: SkillLevel;
  placementScore: number;
  weakAreas: string[];
  totalDays?: number;
}): Promise<
  Omit<StudyPlan, "generatedAt" | "modules"> & {
    modules: Array<Omit<StudyPlan["modules"][number], "completed">>;
  }
> {
  return safeFetch(
    "/api/ai/study-plan/generate",
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(params),
    },
    "Failed to generate study plan from backend"
  );
}

export async function saveStudyPlanToBackend(plan: {
  planTitle: string;
  summary: string;
  totalDays: number;
  topic: string;
  modules: any[];
}): Promise<StudyPlan> {
  return safeFetch<StudyPlan>(
    "/api/study-plans",
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(plan),
    },
    "Failed to save study plan to backend"
  );
}

export async function fetchStudyPlansFromBackend(): Promise<StudyPlan[]> {
  try {
    return await safeFetch<StudyPlan[]>("/api/study-plans", { headers: authHeaders() });
  } catch {
    return [];
  }
}

export async function updateTaskStatusInBackend(taskId: string, completed: boolean): Promise<any> {
  return safeFetch(
    `/api/study-plans/tasks/${taskId}`,
    {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ completed }),
    },
    "Failed to update task status"
  );
}

export async function generatePracticeQuiz(params: {
  topic: string;
  level: SkillLevel;
  focusModule?: string;
  questionCount?: number;
}): Promise<GeneratedQuiz> {
  const cleanTopic = params.topic || "Computer Science";
  const cleanLevel = params.level || "Intermediate";
  const cleanFocus = params.focusModule || cleanTopic;
  const count = params.questionCount || 5;

  const liveData = await safeFetch<GeneratedQuiz>(
    "/api/ai/quiz/generate",
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        topic: cleanTopic,
        level: cleanLevel,
        focusModule: cleanFocus,
        questionCount: count,
      }),
    },
    "Failed to generate live practice quiz from AI"
  );
  if (liveData?.questions?.length) return liveData;
  throw new Error("AI did not return any quiz questions.");
}

export async function fetchAvailableQuizzes(): Promise<any[]> {
  try {
    return await safeFetch<any[]>("/api/quizzes", { headers: authHeaders() });
  } catch {
    return [];
  }
}

export async function submitQuizAnswersToBackend(
  quizId: string,
  answers: Array<{ questionId?: string; selectedIndex: number }>
): Promise<QuizAttempt> {
  return safeFetch<QuizAttempt>(
    `/api/quizzes/${quizId}/submit`,
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ answers }),
    },
    "Failed to submit quiz answers"
  );
}

export async function fetchQuizResultsFromBackend(): Promise<QuizAttempt[]> {
  try {
    return await safeFetch<QuizAttempt[]>("/api/results", { headers: authHeaders() });
  } catch {
    return [];
  }
}

export async function fetchTopics(): Promise<any[]> {
  try {
    return await safeFetch<any[]>("/api/topics");
  } catch {
    return [];
  }
}

export async function fetchLessonById(lessonId: string): Promise<any> {
  return safeFetch(`/api/lessons/${lessonId}`, {}, "Failed to fetch lesson content");
}

export async function fetchProgressFromBackend(): Promise<any> {
  try {
    return await safeFetch("/api/progress", { headers: authHeaders() });
  } catch {
    return null;
  }
}
