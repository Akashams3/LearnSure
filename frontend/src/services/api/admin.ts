import type { InterviewQAItem } from "../../types/learning";
import { authHeaders, safeFetch } from "./client";

export interface AdminAnalyticsData {
  weeklyTrends: Array<{ day: string; date: string; minutes: number; quizzes: number }>;
  topicPerformance: Array<{
    topic: string;
    score: number;
    target: number;
    attempts: number;
    lessons: number;
    category?: string;
  }>;
  velocity: {
    totalStudyMinutes: number;
    totalQuizAttempts: number;
    totalCompletedModules: number;
    avgStreak: number;
    avgDailyCommitment: number;
  };
}

export interface AdminAssessmentItem {
  id: string;
  type: "placement" | "practice";
  studentId: string;
  studentName: string;
  studentEmail: string;
  title: string;
  topic: string;
  difficulty: string;
  score: number;
  total: number;
  percentage: number;
  assignedLevel?: string;
  completedAt: string;
  questionsCount: number;
}

export interface AssessmentReviewBreakdownItem {
  question_id: string;
  question: string;
  options: string[];
  student_answer_index: number;
  student_answer_text: string;
  correct_answer_index: number;
  correct_answer_text: string;
  is_correct: boolean;
  explanation: string;
  concept_tag: string;
}

export interface AdminAssessmentDetail {
  id: string;
  type: "placement" | "practice";
  studentId: string;
  studentName: string;
  studentEmail: string;
  title: string;
  topic: string;
  difficulty: string;
  score: number;
  total: number;
  percentage: number;
  assignedLevel?: string;
  summary?: string;
  weakAreas: string[];
  strongAreas: string[];
  completedAt: string;
  reviewBreakdown: AssessmentReviewBreakdownItem[];
}

export interface AdminProjectSubmissionItem {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  topic: string;
  projectTitle: string;
  projectDescription: string;
  isFinal: boolean;
  withinDeadline?: boolean;
  techStack?: string[];
  alignmentScore: number;
  overallAlignment: string;
  interviewStatus?: string;
  interviewScore?: number;
  proctoringViolations?: number;
  passed: boolean;
  skillsCount: number;
  filesAnalyzed: number;
  processingTimeMs: number;
  submittedAt: string;
}

export interface AdminProjectSubmissionDetail extends AdminProjectSubmissionItem {
  projectOutcomes: string;
  interviewQa?: InterviewQAItem[];
  suggestedSkills: Array<{
    skill_id: string;
    skill_name: string;
    confidence: number;
    rationale: string;
    proof_examples: string[];
  }>;
  evaluationReport: {
    skills: Array<{
      skill_name: string;
      proof_examples: string[];
      questions: Array<{
        id?: string;
        question_text: string;
        question_focus: string;
        file_reference?: string | null;
        line_reference?: string | null;
        code_snippet?: string | null;
        expected_key_points: string[];
        reference_answer?: string | null;
      }>;
    }>;
    summary: {
      overall_alignment: string;
      alignment_score: number;
      narrative: string;
      outcome_evaluation: Array<{
        stated_outcome: string;
        status: string;
        evidence: string | null;
        gap: string | null;
      }>;
      strengths: string[];
      gaps: string[];
    };
    metadata: {
      files_analyzed: number;
      extraction_time_ms: number;
      model_tokens_used: number;
    };
  };
  projectStatistics: Record<string, number>;
}

export interface AdminDistributionStudent {
  studentId: string;
  studentName: string;
  studentEmail: string;
  topic: string;
  level: string;
  completedDays: number;
  totalDays: number;
  allDaysCompleted: boolean;
  readyForDistribution: boolean;
  assignedProject: {
    id: string;
    projectName: string;
    problemStatement: string;
    techStack: string[];
    expectedOutcomes: string[];
    durationDays: number;
    assignedAt: string;
    dueAt: string;
    daysRemaining: number;
    hoursRemaining: number;
    isOverdue: boolean;
    status: string;
  } | null;
  latestFinalSubmission: {
    id: string;
    alignmentScore: number;
    passed: boolean;
    withinDeadline: boolean;
    submittedAt: string | null;
  } | null;
}

export async function fetchAdminOverview(): Promise<{
  totalStudents: number;
  totalTopics: number;
  totalLessons: number;
  totalQuizzes: number;
  totalAttempts: number;
  averageScore: number;
  totalProjectSubmissions?: number;
  passedProjectSubmissions?: number;
}> {
  return safeFetch("/api/admin/overview", { headers: authHeaders() }, "Failed to fetch administrative overview");
}

export async function fetchAdminAnalytics(): Promise<AdminAnalyticsData> {
  return safeFetch("/api/admin/analytics", { headers: authHeaders() }, "Failed to fetch administrative analytics");
}

export async function fetchAdminStudents(): Promise<any[]> {
  return safeFetch("/api/admin/students", { headers: authHeaders() }, "Failed to fetch students list");
}

export async function deleteAdminStudent(id: string): Promise<void> {
  await safeFetch(`/api/admin/students/${id}`, { method: "DELETE", headers: authHeaders() }, "Failed to delete student");
}

export async function createAdminTopic(data: any): Promise<any> {
  return safeFetch("/api/admin/topics", { method: "POST", headers: authHeaders(), body: JSON.stringify(data) }, "Failed to create topic");
}

export async function updateAdminTopic(id: string, data: any): Promise<any> {
  return safeFetch(`/api/admin/topics/${id}`, { method: "PUT", headers: authHeaders(), body: JSON.stringify(data) }, "Failed to update topic");
}

export async function deleteAdminTopic(id: string): Promise<void> {
  await safeFetch(`/api/admin/topics/${id}`, { method: "DELETE", headers: authHeaders() }, "Failed to delete topic");
}

export async function createAdminLesson(data: any): Promise<any> {
  return safeFetch("/api/admin/lessons", { method: "POST", headers: authHeaders(), body: JSON.stringify(data) }, "Failed to create lesson");
}

export async function fetchAdminLessons(topicId?: string): Promise<any[]> {
  const url = topicId ? `/api/admin/lessons?topic_id=${encodeURIComponent(topicId)}` : `/api/admin/lessons`;
  try {
    return await safeFetch<any[]>(url, { headers: authHeaders() });
  } catch {
    return [];
  }
}

export async function updateAdminLesson(lessonId: string, data: any): Promise<any> {
  return safeFetch(`/api/admin/lessons/${lessonId}`, { method: "PUT", headers: authHeaders(), body: JSON.stringify(data) }, "Failed to update lesson");
}

export async function deleteAdminLesson(id: string): Promise<void> {
  await safeFetch(`/api/admin/lessons/${id}`, { method: "DELETE", headers: authHeaders() }, "Failed to delete lesson");
}

export async function fetchAdminStudyPlans(): Promise<any[]> {
  try {
    return await safeFetch<any[]>("/api/admin/study-plans", { headers: authHeaders() });
  } catch {
    return [];
  }
}

export async function updateAdminStudyPlan(planId: string, data: any): Promise<any> {
  return safeFetch(`/api/admin/study-plans/${planId}`, { method: "PUT", headers: authHeaders(), body: JSON.stringify(data) }, "Failed to update study plan");
}

export async function deleteAdminStudyPlan(planId: string): Promise<void> {
  await safeFetch(`/api/admin/study-plans/${planId}`, { method: "DELETE", headers: authHeaders() }, "Failed to delete study plan");
}

export async function fetchAdminAssessments(): Promise<AdminAssessmentItem[]> {
  try {
    return await safeFetch<AdminAssessmentItem[]>("/api/admin/assessments", { headers: authHeaders() });
  } catch {
    return [];
  }
}

export async function fetchAdminAssessmentDetail(type: string, id: string): Promise<AdminAssessmentDetail> {
  return safeFetch<AdminAssessmentDetail>(
    `/api/admin/assessments/${encodeURIComponent(type)}/${encodeURIComponent(id)}`,
    { headers: authHeaders() },
    "Failed to fetch assessment review breakdown"
  );
}

export async function fetchAdminProjectSubmissions(): Promise<AdminProjectSubmissionItem[]> {
  try {
    return await safeFetch<AdminProjectSubmissionItem[]>("/api/admin/project-submissions", { headers: authHeaders() });
  } catch {
    return [];
  }
}

export async function fetchAdminProjectSubmissionDetail(submissionId: string): Promise<AdminProjectSubmissionDetail> {
  return safeFetch<AdminProjectSubmissionDetail>(
    `/api/admin/project-submissions/${encodeURIComponent(submissionId)}`,
    { headers: authHeaders() },
    "Failed to load project verification report"
  );
}

export async function fetchAdminProjectDistribution(): Promise<AdminDistributionStudent[]> {
  try {
    return await safeFetch<AdminDistributionStudent[]>("/api/admin/project-distribution", { headers: authHeaders() });
  } catch {
    return [];
  }
}

export async function assignProjectToStudent(payload: {
  studentId: string;
  topic: string;
  projectName: string;
  problemStatement: string;
  techStack: string[];
  expectedOutcomes: string[];
  durationDays: number;
}): Promise<any> {
  return safeFetch(
    "/api/admin/project-distribution",
    { method: "POST", headers: authHeaders(), body: JSON.stringify(payload) },
    "Failed to assign project to student"
  );
}
