import type { InterviewQuestionPrompt, TopicStatusInfo } from "../../types/learning";
import { API_BASE_URL, authHeaders, getAuthToken, safeFetch } from "./client";

export interface ProjectSubmission {
  id: string;
  topic: string;
  project_title: string;
  project_description?: string;
  alignment_score: number;
  overall_alignment: string;
  interview_status?: "processing" | "pending" | "expired" | "completed" | "failed" | string;
  interview_score?: number;
  proctoring_violations?: number;
  questions_generated_at?: string | null;
  interview_available_until?: string | null;
  interview_seconds_remaining?: number;
  analysis_error?: string | null;
  is_final?: boolean;
  within_deadline?: boolean;
  tech_stack?: string[];
  passed: boolean;
  files_analyzed?: number;
  skills_count?: number;
  processing_time_ms?: number;
  submitted_at: string;
}

export async function fetchTopicStatus(): Promise<TopicStatusInfo | null> {
  try {
    return await safeFetch<TopicStatusInfo>("/api/project-verify/topic-status", {
      headers: authHeaders(),
    });
  } catch {
    return null;
  }
}

export async function submitProject(formData: FormData): Promise<any> {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/api/project-verify/submit`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Submission failed (HTTP ${res.status})`);
  }
  return res.json();
}

export async function fetchInterviewQuestions(submissionId: string): Promise<{
  submission_id: string;
  project_title: string;
  topic: string;
  is_final: boolean;
  interview_status: string;
  interview_available_until?: string | null;
  interview_seconds_remaining?: number;
  questions: InterviewQuestionPrompt[];
}> {
  return safeFetch(
    `/api/project-verify/submissions/${encodeURIComponent(submissionId)}/interview-questions`,
    { headers: authHeaders() },
    "Failed to load verification interview questions"
  );
}

export async function submitProjectInterview(
  submissionId: string,
  payload: {
    answers: Array<{ question_id: string; student_answer: string }>;
    proctoring_violations: number;
    forced_violation?: boolean;
  }
): Promise<any> {
  return safeFetch(
    `/api/project-verify/submissions/${encodeURIComponent(submissionId)}/interview`,
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    },
    "Failed to grade project interview"
  );
}

export async function fetchProjectSubmissions(): Promise<ProjectSubmission[]> {
  try {
    return await safeFetch<ProjectSubmission[]>("/api/project-verify/submissions", {
      headers: authHeaders(),
    });
  } catch {
    return [];
  }
}

export async function fetchProjectSubmission(submissionId: string): Promise<any> {
  return safeFetch<any>(`/api/project-verify/submissions/${submissionId}`, {
    headers: authHeaders(),
  });
}
