import type { LearningAppState, SkillLevel } from "../types/learning";

const CURRENT_STUDENT_ID_KEY = "learnmate_current_student_id";
const GUEST_STORAGE_KEY = "learnmate_ai_state_guest";

export function getStudentStorageKey(studentId?: string | null): string {
  if (!studentId) return GUEST_STORAGE_KEY;
  return `learnmate_ai_state_student_${studentId}`;
}

export function getCurrentStudentId(): string | null {
  return localStorage.getItem(CURRENT_STUDENT_ID_KEY);
}

export function setCurrentStudentId(studentId: string | null): void {
  if (studentId) {
    localStorage.setItem(CURRENT_STUDENT_ID_KEY, studentId);
  } else {
    localStorage.removeItem(CURRENT_STUDENT_ID_KEY);
  }
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getEmptyAppState(): LearningAppState {
  return {
    profile: null,
    placementResult: null,
    studyPlan: null,
    chatMessages: [],
    suggestedQuestions: [],
    quizAttempts: [],
    activityLog: [],
    activeTutorModuleTitle: null,
  };
}

export function loadAppState(studentId?: string | null): LearningAppState {
  try {
    const activeId = studentId !== undefined ? studentId : getCurrentStudentId();
    const key = getStudentStorageKey(activeId);
    const raw = localStorage.getItem(key);
    if (!raw) return getEmptyAppState();
    const parsed = JSON.parse(raw) as Partial<LearningAppState>;
    return {
      profile: parsed.profile ?? null,
      placementResult: parsed.placementResult ?? null,
      studyPlan: parsed.studyPlan ?? null,
      chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
      suggestedQuestions: Array.isArray(parsed.suggestedQuestions) ? parsed.suggestedQuestions : [],
      quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : [],
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
      activeTutorModuleTitle: parsed.activeTutorModuleTitle ?? null,
    };
  } catch {
    return getEmptyAppState();
  }
}

export function saveAppState(state: LearningAppState): void {
  try {
    const studentId = state.profile?.id;
    const key = getStudentStorageKey(studentId);
    localStorage.setItem(key, JSON.stringify(state));
    if (studentId) {
      setCurrentStudentId(studentId);
    }
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function clearAppState(): void {
  try {
    const activeId = getCurrentStudentId();
    if (activeId) {
      localStorage.removeItem(getStudentStorageKey(activeId));
    }
    localStorage.removeItem(GUEST_STORAGE_KEY);
    localStorage.removeItem(CURRENT_STUDENT_ID_KEY);
    // Also clean legacy global key if present
    localStorage.removeItem("learnmate_ai_state_v1");
  } catch {
    // Ignore
  }
}

export function normalizeLevel(raw: string | undefined): SkillLevel {
  const lower = (raw || "").toLowerCase();
  if (lower.includes("adv")) return "Advanced";
  if (lower.includes("inter")) return "Intermediate";
  return "Beginner";
}

export function computeUpdatedStreak(lastActiveDate: string, currentStreak: number): {
  streakDays: number;
  lastActiveDate: string;
} {
  const today = getTodayISO();
  if (lastActiveDate === today) {
    return { streakDays: Math.max(1, currentStreak), lastActiveDate: today };
  }

  const prev = new Date(`${lastActiveDate}T00:00:00`);
  const curr = new Date(`${today}T00:00:00`);
  const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 1) {
    return { streakDays: Math.max(1, currentStreak) + 1, lastActiveDate: today };
  }
  return { streakDays: 1, lastActiveDate: today };
}

export function getLast7DaysActivity(
  activityLog: LearningAppState["activityLog"]
): Array<{ dayLabel: string; dateISO: string; minutes: number }> {
  const result: Array<{ dayLabel: string; dateISO: string; minutes: number }> = [];
  const today = new Date();
  const weekdayFormatter = new Intl.DateTimeFormat("en-US", { weekday: "short" });

  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - offset);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const d = String(dt.getDate()).padStart(2, "0");
    const dateISO = `${y}-${m}-${d}`;
    const minutes = activityLog
      .filter((item) => item.dateISO === dateISO)
      .reduce((sum, item) => sum + (Number(item.minutes) || 0), 0);

    result.push({
      dayLabel: weekdayFormatter.format(dt),
      dateISO,
      minutes,
    });
  }

  return result;
}
