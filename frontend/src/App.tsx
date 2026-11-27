import { Suspense, lazy, useState } from "react";
import { Loader2 } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { AppShell } from "./components/layout/AppShell";
import { LandingPage } from "./components/landing/LandingPage";
import { ToastContainer } from "./components/ui/ToastContainer";
import { useAppNavigation } from "./hooks/useAppNavigation";
import { useLearningSession } from "./hooks/useLearningSession";
import { useToastQueue } from "./hooks/useToastQueue";
import { clearAuthToken } from "./services/api";

// Route-level code splitting to eliminate monolithic initial bundle bloat
const LoginView = lazy(() =>
  import("./components/auth/LoginView").then((m) => ({ default: m.LoginView }))
);
const AdminLoginView = lazy(() =>
  import("./components/auth/AdminLoginView").then((m) => ({ default: m.AdminLoginView }))
);
const OnboardingFlow = lazy(() =>
  import("./components/auth/OnboardingFlow").then((m) => ({ default: m.OnboardingFlow }))
);
const WelcomeAssessmentScreen = lazy(() =>
  import("./components/auth/OnboardingFlow").then((m) => ({ default: m.WelcomeAssessmentScreen }))
);
const DashboardView = lazy(() =>
  import("./components/dashboard/DashboardView").then((m) => ({ default: m.DashboardView }))
);
const StudyPlanView = lazy(() =>
  import("./components/plan/StudyPlanView").then((m) => ({ default: m.StudyPlanView }))
);
const ProjectHubView = lazy(() =>
  import("./components/project/ProjectHubView").then((m) => ({ default: m.ProjectHubView }))
);
const AITutorView = lazy(() =>
  import("./components/tutor/AITutorView").then((m) => ({ default: m.AITutorView }))
);
const PlacementQuizView = lazy(() =>
  import("./components/quiz/PlacementQuizView").then((m) => ({ default: m.PlacementQuizView }))
);
const PracticeQuizView = lazy(() =>
  import("./components/quiz/PracticeQuizView").then((m) => ({ default: m.PracticeQuizView }))
);
const ProgressView = lazy(() =>
  import("./components/progress/ProgressView").then((m) => ({ default: m.ProgressView }))
);
const SettingsView = lazy(() =>
  import("./components/settings/SettingsView").then((m) => ({ default: m.SettingsView }))
);
const AdminDashboard = lazy(() =>
  import("./components/admin/AdminDashboard").then((m) => ({ default: m.AdminDashboard }))
);

function ViewFallback() {
  return (
    <div className="min-h-[45vh] flex flex-col items-center justify-center gap-3 text-slate-500">
      <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
      <span className="text-xs font-semibold">Loading module…</span>
    </div>
  );
}

export default function App() {
  const { toasts, notify, dismissToast } = useToastQueue();
  const { view, setView, isExamActive, setIsExamActive, navigateTo } = useAppNavigation();
  const {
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
  } = useLearningSession({ navigateTo, setView, notify });

  const [quizFocusTopic, setQuizFocusTopic] = useState<string | null>(null);
  const [quizFocusDay, setQuizFocusDay] = useState<number | null>(null);
  const [quizFocusType, setQuizFocusType] = useState<"placement" | "practice">("practice");
  const [pendingTutorPrompt, setPendingTutorPrompt] = useState<string | null>(null);

  const renderContent = () => {
    if (view === "landing") {
      return (
        <LandingPage
          hasExistingProfile={Boolean(appState.profile)}
          existingStudentName={appState.profile?.name}
          onStartLearning={handleStartLearning}
          onLogin={() => navigateTo("login")}
          onResumeDashboard={() => navigateTo("dashboard")}
        />
      );
    }

    if (view === "admin-login") {
      return (
        <AdminLoginView
          onAdminLoginSuccess={(admin) => {
            setAdminProfile(admin);
            navigateTo("admin");
            notify("success", "Welcome Administrator", `Signed in as ${admin.name}`);
          }}
          onGoToStudentLogin={() => navigateTo("login")}
          onBackToLanding={() => navigateTo("landing")}
        />
      );
    }

    if (view === "login") {
      return (
        <LoginView
          existingProfile={appState.profile}
          onResumeExisting={() => navigateTo("dashboard")}
          onQuickSignIn={handleQuickSignIn}
          onAdminLogin={(admin) => {
            setAdminProfile(admin);
            navigateTo("admin");
            notify("success", "Welcome Administrator", `Signed in as ${admin.name}`);
          }}
          onStudentLoginSuccess={handleStudentLoginSuccess}
          onGoToOnboarding={handleStartLearning}
          onBackToLanding={() => navigateTo("landing")}
          onGoToAdminLogin={() => navigateTo("admin-login")}
        />
      );
    }

    if (view === "admin") {
      if (!adminProfile && appState.profile?.role !== "admin") {
        return (
          <AdminLoginView
            onAdminLoginSuccess={(admin) => {
              setAdminProfile(admin);
              navigateTo("admin");
              notify("success", "Welcome Administrator", `Signed in as ${admin.name}`);
            }}
            onGoToStudentLogin={() => navigateTo("login")}
            onBackToLanding={() => navigateTo("landing")}
          />
        );
      }
      return (
        <AdminDashboard
          adminName={adminProfile?.name || appState.profile?.name || "System Administrator"}
          adminEmail={adminProfile?.email || appState.profile?.email || "admin@learnmate.ai"}
          onLogout={handleLogoutAdmin}
          onNotify={notify}
        />
      );
    }

    if (view === "onboarding") {
      if (appState.profile) {
        navigateTo("dashboard");
        return null;
      }
      return (
        <OnboardingFlow
          initialDraft={onboardingDraft}
          onCompleteOnboarding={handleCompleteOnboarding}
          onCancel={() => navigateTo("landing")}
        />
      );
    }

    if (view === "welcome-assessment") {
      if (appState.profile) {
        navigateTo("dashboard");
        return null;
      }
      return (
        <WelcomeAssessmentScreen
          draft={onboardingDraft}
          onStartPlacement={() => navigateTo("placement-quiz")}
          onEditDetails={() => navigateTo("onboarding")}
        />
      );
    }

    if (view === "placement-quiz") {
      return (
        <PlacementQuizView
          draft={onboardingDraft}
          onCompletePlacementAndPlan={handleCompletePlacementAndPlan}
          onBack={() => navigateTo(appState.profile ? "settings" : "welcome-assessment")}
          onNotify={notify}
        />
      );
    }

    if (!appState.profile) {
      return (
        <LandingPage
          onStartLearning={handleStartLearning}
          onLogin={() => navigateTo("login")}
        />
      );
    }

    return (
      <AppShell
        activeView={view}
        profile={appState.profile}
        topicStatus={topicStatus}
        hideNavigation={isExamActive}
        onNavigate={(next) => {
          setIsExamActive(false);
          if (next === "practice-quiz") {
            setQuizFocusTopic(null);
            setQuizFocusDay(null);
            setQuizFocusType("practice");
          }
          navigateTo(next);
        }}
        onGoToLanding={() => {
          setIsExamActive(false);
          navigateTo("landing");
        }}
        onLogout={() => {
          setIsExamActive(false);
          clearAuthToken();
          handleLogoutStudent();
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            <Suspense fallback={<ViewFallback />}>
              {view === "dashboard" && (
                <DashboardView
                  profile={appState.profile}
                  studyPlan={appState.studyPlan}
                  topicStatus={topicStatus}
                  quizAttempts={appState.quizAttempts}
                  activityLog={appState.activityLog}
                  onNavigate={navigateTo}
                  onStartModuleTutor={handleStartModuleTutor}
                  onToggleModuleComplete={handleToggleModuleComplete}
                />
              )}

              {view === "study-plan" && (
                <StudyPlanView
                  profile={appState.profile}
                  studyPlan={appState.studyPlan}
                  topicStatus={topicStatus}
                  quizAttempts={appState.quizAttempts}
                  regenerating={regeneratingPlan}
                  onToggleComplete={handleToggleModuleComplete}
                  onStartModuleTutor={handleStartModuleTutor}
                  onQuizModule={(moduleTitle, day, qType) => {
                    setQuizFocusTopic(moduleTitle);
                    setQuizFocusDay(day ?? null);
                    setQuizFocusType(qType ?? "practice");
                    navigateTo("practice-quiz");
                  }}
                  onSwitchTopic={handleSwitchTopic}
                  onProjectVerified={refreshTopicStatus}
                  onExamActiveChange={setIsExamActive}
                  onNotify={notify}
                />
              )}

              {view === "project-submission" && (
                <ProjectHubView
                  profile={appState.profile}
                  studyPlan={appState.studyPlan}
                  topicStatus={topicStatus}
                  onRefreshTopicStatus={refreshTopicStatus}
                  onGoToStudyPlan={() => navigateTo("study-plan")}
                  onSwitchTopic={handleSwitchTopic}
                  onExamActiveChange={setIsExamActive}
                  onNotify={notify}
                />
              )}

              {view === "tutor" && (
                <AITutorView
                  profile={appState.profile}
                  studyPlan={appState.studyPlan}
                  activeModuleTitle={appState.activeTutorModuleTitle}
                  messages={appState.chatMessages}
                  suggestedQuestions={appState.suggestedQuestions}
                  pendingPrompt={pendingTutorPrompt}
                  onConsumePendingPrompt={() => setPendingTutorPrompt(null)}
                  onChangeModuleTitle={(title) =>
                    setAppState((prev) => ({ ...prev, activeTutorModuleTitle: title }))
                  }
                  onAppendExchange={handleAppendTutorExchange}
                  onClearHistory={() =>
                    setAppState((prev) => ({
                      ...prev,
                      chatMessages: [],
                      suggestedQuestions: [],
                    }))
                  }
                  onOpenQuizForTopic={(moduleTitle) => {
                    setQuizFocusTopic(moduleTitle ?? null);
                    setQuizFocusDay(null);
                    setQuizFocusType("practice");
                    setView("practice-quiz");
                  }}
                  onNotify={notify}
                />
              )}

              {view === "practice-quiz" && (
                <PracticeQuizView
                  profile={appState.profile}
                  studyPlan={appState.studyPlan}
                  initialFocusTopic={quizFocusTopic}
                  initialFocusDay={quizFocusDay}
                  initialFocusType={quizFocusType}
                  onSaveAttempt={handleSaveQuizAttempt}
                  onBackToPlan={() => navigateTo("study-plan")}
                  onAskTutor={(prompt) => {
                    setPendingTutorPrompt(prompt);
                    navigateTo("tutor");
                  }}
                  onExamActiveChange={setIsExamActive}
                  onNotify={notify}
                />
              )}

              {view === "progress" && (
                <ProgressView
                  profile={appState.profile}
                  placementResult={appState.placementResult}
                  studyPlan={appState.studyPlan}
                  quizAttempts={appState.quizAttempts}
                  activityLog={appState.activityLog}
                  onNavigate={setView}
                  onPracticeTopic={(topic) => {
                    setQuizFocusTopic(topic);
                    setView("practice-quiz");
                  }}
                  onAskTutorTopic={(prompt) => {
                    setPendingTutorPrompt(prompt);
                    setView("tutor");
                  }}
                />
              )}

              {view === "settings" && (
                <SettingsView
                  profile={appState.profile}
                  onUpdateProfile={handleUpdateProfile}
                  onRetakePlacement={handleRetakePlacement}
                  onResetAll={handleResetAll}
                />
              )}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </AppShell>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={<ViewFallback />}>{renderContent()}</Suspense>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </MotionConfig>
  );
}
