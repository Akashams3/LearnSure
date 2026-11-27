export type SkillLevel = "Beginner" | "Intermediate" | "Advanced";

export type AppView =
  | "landing"
  | "login"
  | "admin-login"
  | "onboarding"
  | "welcome-assessment"
  | "placement-quiz"
  | "dashboard"
  | "study-plan"
  | "project-submission"
  | "tutor"
  | "practice-quiz"
  | "progress"
  | "settings"
  | "admin";

export interface StudentProfile {
  id: string;
  name: string;
  email?: string;
  topic: string;
  goal: string;
  dailyMinutes: number;
  level: SkillLevel;
  role?: "student" | "admin";
  createdAt: string;
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  difficulty?: SkillLevel;
  explanation: string;
  conceptTag: string;
}

export interface GeneratedQuiz {
  quizTitle: string;
  topic: string;
  difficulty?: SkillLevel;
  quizType?: "placement" | "practice";
  questions: QuizQuestion[];
}

export interface PlacementResult {
  id?: string;
  quizTitle: string;
  topic: string;
  score: number;
  total: number;
  percentage: number;
  assignedLevel: SkillLevel;
  summary: string;
  weakAreas: string[];
  strongAreas: string[];
  completedAt: string;
  questions?: QuizQuestion[];
  selectedAnswers?: number[];
  reviewBreakdown?: any[];
}

export interface StudyModule {
  id?: string;
  day: number;
  title: string;
  description: string;
  estimatedMinutes: number;
  difficulty: SkillLevel;
  keyConcepts: string[];
  practiceGoal: string;
  completed: boolean;
  completedAt?: string;
  hasStarted?: boolean;
  startedAt?: string;
}

export interface StudyPlan {
  id?: string;
  planTitle: string;
  topic?: string;
  summary: string;
  totalDays: number;
  modules: StudyModule[];
  generatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  moduleTitle?: string;
}

export interface QuizAttempt {
  id: string;
  quizTitle: string;
  quizType?: "placement" | "practice";
  topic: string;
  difficulty: SkillLevel;
  score: number;
  total: number;
  percentage: number;
  completedAt: string;
  weakAreas: string[];
  strongAreas: string[];
  questions: QuizQuestion[];
  selectedAnswers: number[];
  moduleDay?: number;
}

export interface TopicItem {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  totalLessons?: number;
  totalDays?: number;
  finalProjectTitle?: string;
  finalProjectDescription?: string;
  finalProjectOutcomes?: string[];
}

export interface ActivityEntry {
  id: string;
  dateISO: string; // YYYY-MM-DD
  timestamp: string;
  type: "placement" | "module" | "quiz" | "tutor";
  title: string;
  detail: string;
  minutes: number;
  scorePercentage?: number;
}

export interface OnboardingDraft {
  name: string;
  email: string;
  topic: string;
  goal: string;
  dailyMinutes: number;
}

export interface LearningAppState {
  profile: StudentProfile | null;
  placementResult: PlacementResult | null;
  studyPlan: StudyPlan | null;
  chatMessages: ChatMessage[];
  suggestedQuestions: string[];
  quizAttempts: QuizAttempt[];
  activityLog: ActivityEntry[];
  activeTutorModuleTitle: string | null;
}

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  title: string;
  description?: string;
}


export interface InterviewQuestionPrompt {
  id: string;
  skill_name: string;
  question_focus: string;
  file_reference?: string | null;
  line_reference?: string | null;
  code_snippet?: string | null;
  question_text: string;
}

export interface InterviewQAItem extends InterviewQuestionPrompt {
  expected_key_points: string[];
  reference_answer: string;
  student_answer: string;
  score: number;
  verdict: string;
  comparison_feedback: string;
  matched_points: string[];
  missing_points: string[];
}

export interface ProjectSubmissionRecord {
  id: string;
  topic: string;
  project_title: string;
  project_description?: string;
  project_outcomes?: string;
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
  passed: boolean;
  files_analyzed?: number;
  skills_count?: number;
  processing_time_ms?: number;
  submitted_at: string;
}

export interface AssignedProjectDetail {
  id: string;
  project_name: string;
  problem_statement: string;
  tech_stack: string[];
  expected_outcomes: string[];
  duration_days: number;
  assigned_at: string;
  due_at: string;
  days_remaining: number;
  hours_remaining: number;
  is_overdue: boolean;
  status: string;
  assigned_by?: string;
}

export interface TopicStatusInfo {
  topic: string;
  completed_days: number;
  total_days: number;
  all_days_completed: boolean;
  completed_topics?: string[];
  daily_submissions_used?: number;
  daily_submission_limit?: number;
  can_submit_today?: boolean;
  next_submission_reset_at?: string | null;
  practice_blocked_on_final_day?: boolean;
  practice_block_reason?: string | null;
  final_project_assigned: boolean;
  assigned_project: AssignedProjectDetail | null;
  final_project_unlocked: boolean;
  final_project_passed: boolean;
  can_switch_topic: boolean;
  final_project: {
    title: string;
    description: string;
    problem_statement?: string;
    tech_stack?: string[];
    outcomes: string[];
    duration_days?: number;
    assigned_at?: string;
    due_at?: string;
    is_assigned_by_admin?: boolean;
  };
  total_submissions: number;
  latest_final_submission: {
    id: string;
    project_title: string;
    alignment_score: number;
    overall_alignment: string;
    interview_status?: string;
    interview_score?: number;
    interview_available_until?: string | null;
    interview_seconds_remaining?: number;
    passed: boolean;
    within_deadline?: boolean;
    submitted_at: string | null;
  } | null;
}
