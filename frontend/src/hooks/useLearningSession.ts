import { useState, useEffect, useCallback } from "react";
import {
  clearAuthToken,
  fetchStudyPlansFromBackend,
  fetchTopicStatus,
  generateStudyPlan,
  loginUser,
  registerUser,
  saveQuizAttemptToBackend,
  saveStudyPlanToBackend,
  submitPlacementQuizToBackend,
  updateCurrentProfile,
  updateTaskStatusInBackend,
} from "../services/api";
import {
  clearAppState,
  computeUpdatedStreak,
  getEmptyAppState,
  getTodayISO,
  loadAppState,
  normalizeLevel,
  saveAppState,
  setCurrentStudentId,
} from "../services/storage";
import type {
  ActivityEntry,
  AppView,
  ChatMessage,
  LearningAppState,
  OnboardingDraft,
  PlacementResult,
  QuizAttempt,
  StudentProfile,
  StudyModule,
  StudyPlan,
  ToastMessage,
  TopicStatusInfo,
} from "../types/learning";

interface UseLearningSessionOptions {
  navigateTo: (view: AppView) => void;
  setView: (view: AppView) => void;
  notify: (type: ToastMessage["type"], title: string, description?: string) => void;
}

export function useLearningSession({ navigateTo, setView, notify }: UseLearningSessionOptions) {
  const [appState, setAppState] = useState<LearningAppState>(() => loadAppState());
  const [onboardingDraft, setOnboardingDraft] = useState<OnboardingDraft>({
    name: "",
    email: "",
    topic: "",
    goal: "",
    dailyMinutes: 30,
  });
  const [regeneratingPlan, setRegeneratingPlan] = useState(false);
  const [adminProfile, setAdminProfile] = useState<any>(null);
  const [topicStatus, setTopicStatus] = useState<TopicStatusInfo | null>(null);

  const refreshTopicStatus = useCallback(async () => {
    const status = await fetchTopicStatus();
    if (status) setTopicStatus(status);
  }, []);

  useEffect(() => {
    if (appState.profile && appState.profile.role !== "admin") {
      refreshTopicStatus();
    }
  }, [appState.profile, refreshTopicStatus]);

  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  useEffect(() => {
    if (appState.profile && (window.location.pathname === "/" || window.location.pathname === "")) {
      window.history.replaceState(null, "", "/dashboard");
    }
  }, [appState.profile]);

  const handleStartLearning = () => {
    if (appState.profile) {
      navigateTo("dashboard");
      return;
    }
    setOnboardingDraft({ name: "", email: "", topic: "", goal: "", dailyMinutes: 30 });
    navigateTo("onboarding");
  };

  const handleQuickSignIn = (name: string, email: string) => {
    setOnboardingDraft({ name, email, topic: "", goal: "", dailyMinutes: 30 });
    navigateTo("onboarding");
  };

  const handleCompleteOnboarding = (draft: OnboardingDraft) => {
    setOnboardingDraft(draft);
    navigateTo("welcome-assessment");
  };

  const handleCompletePlacementAndPlan = async (result: PlacementResult, plan: StudyPlan) => {
    const today = getTodayISO();
    const rawEmail = onboardingDraft.email?.trim();
    const cleanEmail =
      rawEmail ||
      `${onboardingDraft.name.toLowerCase().replace(/[^a-z0-9]/g, "") || "student"}@learnmate.ai`;

    let studentId = `student-${Date.now()}`;
    try {
      const regRes = await registerUser({
        name: onboardingDraft.name || "Student",
        email: cleanEmail,
        password: "password123",
        topic: onboardingDraft.topic || "Computer Science",
        goal: onboardingDraft.goal || "Build practical applications",
        dailyMinutes: onboardingDraft.dailyMinutes || 30,
        level: result.assignedLevel,
        role: "student",
      });
      studentId = regRes.student.id;

      try {
        await saveStudyPlanToBackend({
          planTitle: plan.planTitle || onboardingDraft.topic,
          summary: `Personalized curriculum calibrated for ${result.assignedLevel} level.`,
          totalDays: plan.totalDays || plan.modules.length,
          topic: onboardingDraft.topic,
          modules: plan.modules,
        });
      } catch (planErr) {
        console.warn("Could not save study plan to backend:", planErr);
      }

      try {
        await submitPlacementQuizToBackend({
          topic: result.topic || onboardingDraft.topic,
          questions: result.questions,
          selectedAnswers: result.selectedAnswers,
          assignedLevel: result.assignedLevel,
          summary: result.summary,
          score: result.score,
          total: result.total,
          percentage: result.percentage,
        });
      } catch (placementErr) {
        console.warn("Could not submit placement audit to backend:", placementErr);
      }
    } catch (regErr: any) {
      console.warn("User registration note:", regErr?.message || regErr);
      try {
        const loginRes = await loginUser(cleanEmail, "password123");
        studentId = loginRes.student.id;
      } catch {}
    }

    const newProfile: StudentProfile = {
      id: studentId,
      name: onboardingDraft.name,
      email: cleanEmail,
      topic: onboardingDraft.topic,
      goal: onboardingDraft.goal,
      dailyMinutes: onboardingDraft.dailyMinutes,
      level: result.assignedLevel,
      createdAt: new Date().toISOString(),
      streakDays: 1,
      lastActiveDate: today,
    };

    const placementActivity: ActivityEntry = {
      id: `act-placement-${Date.now()}`,
      dateISO: today,
      timestamp: new Date().toISOString(),
      type: "placement",
      title: `Placement Assessment · ${result.topic}`,
      detail: `Assigned ${result.assignedLevel} level`,
      minutes: 10,
      scorePercentage: result.percentage,
    };

    setAppState({
      profile: newProfile,
      placementResult: result,
      studyPlan: plan,
      chatMessages: [],
      suggestedQuestions: [],
      quizAttempts: [],
      activityLog: [placementActivity],
      activeTutorModuleTitle: plan.modules[0]?.title ?? null,
    });

    navigateTo("dashboard");
  };

  const handleStudentLoginSuccess = async (student: any) => {
    const today = getTodayISO();
    setCurrentStudentId(student.id);
    const existingState = loadAppState(student.id);

    let loadedPlan: StudyPlan | null = null;
    try {
      const plans = await fetchStudyPlansFromBackend();
      if (plans && plans.length > 0) {
        const topicPlan = plans.find((p) => p.topic?.toLowerCase() === student.topic?.toLowerCase());
        loadedPlan = topicPlan || plans[0];
      }
    } catch (err) {
      console.warn("Could not fetch remote plans for student:", err);
    }

    if (loadedPlan && existingState.studyPlan) {
      const localMap = new Map(existingState.studyPlan.modules.map((m) => [m.day, m]));
      loadedPlan = {
        ...loadedPlan,
        modules: loadedPlan.modules.map((m) => {
          const local = localMap.get(m.day);
          const isCompleted = m.completed || Boolean(local?.completed);
          return {
            ...m,
            completed: isCompleted,
            completedAt: m.completedAt || local?.completedAt,
            hasStarted: m.hasStarted || local?.hasStarted,
          };
        }),
      };
    }

    if (!loadedPlan) {
      if (
        existingState.studyPlan &&
        existingState.studyPlan.planTitle.toLowerCase().includes((student.topic || "").toLowerCase())
      ) {
        loadedPlan = existingState.studyPlan;
      } else {
        try {
          const studentTopic = student.topic || "Computer Science";
          const studentLevel = normalizeLevel(student.level);
          const gen = await generateStudyPlan({
            studentName: student.name,
            topic: studentTopic,
            goal: student.goal || "Master core concepts and practical application",
            dailyMinutes: student.dailyMinutes || 30,
            level: studentLevel,
            placementScore: 70,
            weakAreas: [],
          });
          const newStudyPlan: StudyPlan = {
            planTitle: gen.planTitle || `${studentTopic} Study Plan`,
            summary: gen.summary || `Personalized curriculum calibrated for ${studentTopic}.`,
            totalDays: gen.totalDays || gen.modules.length,
            generatedAt: new Date().toISOString(),
            modules: gen.modules.map((m) => ({
              ...m,
              difficulty: normalizeLevel(m.difficulty),
              completed: false,
            })),
          };
          try {
            loadedPlan = await saveStudyPlanToBackend({
              planTitle: newStudyPlan.planTitle,
              summary: newStudyPlan.summary,
              totalDays: newStudyPlan.totalDays,
              topic: studentTopic,
              modules: newStudyPlan.modules,
            });
          } catch {
            loadedPlan = newStudyPlan;
          }
        } catch (genErr) {
          console.warn("Could not auto-generate plan on login:", genErr);
        }
      }
    }

    const freshProfile: StudentProfile = {
      id: student.id,
      name: student.name,
      email: student.email,
      topic: student.topic || "Computer Science",
      goal: student.goal || "Build practical applications",
      dailyMinutes: student.dailyMinutes || 30,
      level: normalizeLevel(student.level),
      role: student.role || "student",
      createdAt: student.createdAt || new Date().toISOString(),
      streakDays: student.streakDays || 1,
      lastActiveDate: student.lastActiveDate || today,
    };

    setAppState({
      profile: freshProfile,
      placementResult: existingState.placementResult ?? null,
      studyPlan: loadedPlan,
      chatMessages: existingState.chatMessages ?? [],
      suggestedQuestions: existingState.suggestedQuestions ?? [],
      quizAttempts: existingState.quizAttempts ?? [],
      activityLog: existingState.activityLog ?? [],
      activeTutorModuleTitle: loadedPlan?.modules[0]?.title ?? null,
    });

    navigateTo("dashboard");
    notify("success", "Welcome back", `Signed in as ${student.name}`);
  };

  const handleToggleModuleComplete = async (day: number) => {
    let targetModuleId: string | undefined;
    let nextCompletedState = false;

    setAppState((prev) => {
      if (!prev.studyPlan || !prev.profile) return prev;
      let toggledTitle = "";
      let wasCompleted = false;
      let minutesForModule = prev.profile.dailyMinutes;

      const updatedModules = prev.studyPlan.modules.map((mod) => {
        if (mod.day !== day) return mod;
        targetModuleId = mod.id;
        wasCompleted = mod.completed;
        nextCompletedState = !mod.completed;
        toggledTitle = mod.title;
        minutesForModule = mod.estimatedMinutes || prev.profile!.dailyMinutes;
        return {
          ...mod,
          completed: !mod.completed,
          completedAt: !mod.completed ? new Date().toISOString() : undefined,
        };
      });

      const streakUpdate = !wasCompleted
        ? computeUpdatedStreak(prev.profile.lastActiveDate, prev.profile.streakDays)
        : { streakDays: prev.profile.streakDays, lastActiveDate: prev.profile.lastActiveDate };

      const newActivity: ActivityEntry[] = !wasCompleted
        ? [
            {
              id: `act-mod-${Date.now()}`,
              dateISO: getTodayISO(),
              timestamp: new Date().toISOString(),
              type: "module",
              title: `Day ${day}: ${toggledTitle}`,
              detail: "Completed study module",
              minutes: minutesForModule,
            },
            ...prev.activityLog,
          ]
        : prev.activityLog;

      return {
        ...prev,
        profile: { ...prev.profile, ...streakUpdate },
        studyPlan: { ...prev.studyPlan, modules: updatedModules },
        activityLog: newActivity,
      };
    });

    if (targetModuleId) {
      try {
        await updateTaskStatusInBackend(targetModuleId, nextCompletedState);
        await refreshTopicStatus();
      } catch (err) {
        console.warn("Could not sync module status to backend:", err);
      }
    } else if (appState.studyPlan) {
      try {
        const updatedMods = appState.studyPlan.modules.map((m) =>
          m.day === day ? { ...m, completed: nextCompletedState } : m
        );
        await saveStudyPlanToBackend({
          planTitle: appState.studyPlan.planTitle,
          summary: appState.studyPlan.summary,
          totalDays: appState.studyPlan.totalDays,
          topic: appState.profile?.topic || "Computer Science",
          modules: updatedMods,
        });
        await refreshTopicStatus();
      } catch (saveErr) {
        console.warn("Could not sync updated plan to backend:", saveErr);
      }
    }
  };

  const handleStartModuleTutor = (module: StudyModule) => {
    setAppState((prev) => {
      const updatedModules = prev.studyPlan?.modules.map((m) =>
        m.day === module.day
          ? { ...m, hasStarted: true, startedAt: m.startedAt || new Date().toISOString() }
          : m
      );
      return {
        ...prev,
        studyPlan: prev.studyPlan
          ? { ...prev.studyPlan, modules: updatedModules || prev.studyPlan.modules }
          : null,
        activeTutorModuleTitle: module.title,
      };
    });
    setView("tutor");
  };

  const handleAppendTutorExchange = (
    userMsg: ChatMessage,
    aiMsg: ChatMessage,
    newSuggestions: string[]
  ) => {
    setAppState((prev) => {
      if (!prev.profile) return prev;
      const streakUpdate = computeUpdatedStreak(
        prev.profile.lastActiveDate,
        prev.profile.streakDays
      );
      const tutorEntry: ActivityEntry = {
        id: `act-tutor-${Date.now()}`,
        dateISO: getTodayISO(),
        timestamp: new Date().toISOString(),
        type: "tutor",
        title: `AI Tutor Session · ${userMsg.moduleTitle || prev.profile.topic}`,
        detail: userMsg.content.slice(0, 72),
        minutes: 5,
      };
      return {
        ...prev,
        profile: { ...prev.profile, ...streakUpdate },
        chatMessages: [...prev.chatMessages, userMsg, aiMsg],
        suggestedQuestions: newSuggestions,
        activityLog: [tutorEntry, ...prev.activityLog],
      };
    });
  };

  const handleSaveQuizAttempt = async (attempt: QuizAttempt) => {
    try {
      await saveQuizAttemptToBackend(attempt);
    } catch (saveErr) {
      console.warn("Could not save practice quiz attempt to backend:", saveErr);
    }

    const isPlacement = attempt.quizType === "placement";
    setAppState((prev) => {
      if (!prev.profile) return prev;
      const streakUpdate = computeUpdatedStreak(
        prev.profile.lastActiveDate,
        prev.profile.streakDays
      );
      const quizEntry: ActivityEntry = {
        id: `act-quiz-${Date.now()}`,
        dateISO: getTodayISO(),
        timestamp: new Date().toISOString(),
        type: isPlacement ? "placement" : "quiz",
        title: attempt.quizTitle,
        detail: `${attempt.score}/${attempt.total} correct (${attempt.difficulty})`,
        minutes: Math.max(5, attempt.total * 2),
        scorePercentage: attempt.percentage,
      };

      let updatedPlan = prev.studyPlan;
      if (isPlacement && attempt.moduleDay && prev.studyPlan) {
        updatedPlan = {
          ...prev.studyPlan,
          modules: prev.studyPlan.modules.map((m) =>
            m.day === attempt.moduleDay
              ? { ...m, completed: true, completedAt: new Date().toISOString() }
              : m
          ),
        };
      }

      return {
        ...prev,
        profile: { ...prev.profile, ...streakUpdate },
        studyPlan: updatedPlan,
        quizAttempts: [attempt, ...prev.quizAttempts],
        activityLog: [quizEntry, ...prev.activityLog],
      };
    });

    if (isPlacement && attempt.moduleDay && appState.studyPlan) {
      const targetMod = appState.studyPlan.modules.find((m) => m.day === attempt.moduleDay);
      if (targetMod?.id) {
        try {
          await updateTaskStatusInBackend(targetMod.id, true);
          await refreshTopicStatus();
        } catch (err) {
          console.warn("Could not sync placement module completion to backend:", err);
        }
      }
    }
  };

  const handleSwitchTopic = async (newTopic: string, dailyMinutes: number) => {
    if (!appState.profile) return;
    if (topicStatus && !topicStatus.can_switch_topic) {
      notify(
        "error",
        "Topic Switching Locked",
        "Complete all study days and pass the Admin Final Project before moving to the next topic."
      );
      return;
    }
    setRegeneratingPlan(true);
    try {
      await updateCurrentProfile({ topic: newTopic, dailyMinutes });
      const rawPlan = await generateStudyPlan({
        studentName: appState.profile.name,
        topic: newTopic,
        goal: appState.profile.goal,
        dailyMinutes,
        level: appState.profile.level,
        placementScore: appState.placementResult?.percentage ?? 75,
        weakAreas: [],
      });

      const nextPlan: StudyPlan = {
        planTitle: rawPlan.planTitle || `${newTopic} Curriculum Track`,
        summary: rawPlan.summary || `Personalized day-by-day track for ${newTopic}.`,
        totalDays: rawPlan.totalDays || rawPlan.modules.length,
        generatedAt: new Date().toISOString(),
        modules: rawPlan.modules.map((m) => ({
          ...m,
          difficulty: normalizeLevel(m.difficulty),
          completed: false,
        })),
      };

      try {
        await saveStudyPlanToBackend({
          planTitle: nextPlan.planTitle,
          summary: nextPlan.summary,
          totalDays: nextPlan.totalDays,
          topic: newTopic,
          modules: nextPlan.modules,
        });
      } catch (saveErr) {
        console.warn("Could not save new topic plan to backend:", saveErr);
      }

      const switchedActivity: ActivityEntry = {
        id: `act-topic-${Date.now()}`,
        dateISO: getTodayISO(),
        timestamp: new Date().toISOString(),
        type: "module",
        title: `Started New Learning Track: ${newTopic}`,
        detail: `Target daily study: ${dailyMinutes} minutes`,
        minutes: 0,
      };

      setAppState((prev) => {
        if (!prev.profile) return prev;
        return {
          ...prev,
          profile: { ...prev.profile, topic: newTopic, dailyMinutes },
          studyPlan: nextPlan,
          activeTutorModuleTitle: nextPlan.modules[0]?.title ?? null,
          activityLog: [switchedActivity, ...prev.activityLog],
        };
      });

      notify("success", "New Track Activated!", `Your personalized curriculum for ${newTopic} is ready.`);
      await refreshTopicStatus();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to generate plan for new topic.";
      notify("error", "Failed to switch topic", msg);
    } finally {
      setRegeneratingPlan(false);
    }
  };

  const handleUpdateProfile = (updates: Partial<StudentProfile>) => {
    setAppState((prev) => {
      if (!prev.profile) return prev;
      return { ...prev, profile: { ...prev.profile, ...updates } };
    });
    notify("success", "Settings saved", "Your learning preferences have been updated.");
  };

  const handleRetakePlacement = () => {
    if (!appState.profile) return;
    setOnboardingDraft({
      name: appState.profile.name,
      email: appState.profile.email || "",
      topic: appState.profile.topic,
      goal: appState.profile.goal,
      dailyMinutes: appState.profile.dailyMinutes,
    });
    navigateTo("placement-quiz");
  };

  const handleLogoutStudent = () => {
    clearAuthToken();
    clearAppState();
    setAppState(getEmptyAppState());
    setTopicStatus(null);
    navigateTo("landing");
    notify("info", "Signed out", "You have signed out of your account.");
  };

  const handleLogoutAdmin = () => {
    clearAuthToken();
    setAdminProfile(null);
    navigateTo("landing");
    notify("info", "Logged out", "You have signed out of the Admin Portal.");
  };

  const handleResetAll = () => {
    clearAppState();
    setAppState(getEmptyAppState());
    navigateTo("landing");
    notify("info", "Workspace reset", "All local learning progress has been cleared.");
  };

  return {
    appState,
    setAppState,
    onboardingDraft,
    regeneratingPlan,
    adminProfile,
    setAdminProfile,
    topicStatus,
    refreshTopicStatus,
    handleStartLearning,
    handleQuickSignIn,
    handleCompleteOnboarding,
    handleCompletePlacementAndPlan,
    handleStudentLoginSuccess,
    handleToggleModuleComplete,
    handleStartModuleTutor,
    handleAppendTutorExchange,
    handleSaveQuizAttempt,
    handleSwitchTopic,
    handleUpdateProfile,
    handleRetakePlacement,
    handleLogoutStudent,
    handleLogoutAdmin,
    handleResetAll,
  };
}
