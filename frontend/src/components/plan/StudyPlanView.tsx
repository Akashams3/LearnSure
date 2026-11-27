import { useState, useMemo } from "react";
import {
  ArrowRight,
  BookOpen,
  Sparkles,
  Trophy,
  FileArchive,
  Award,
  CheckCircle2,
  Hourglass,
  CalendarClock,
  Code2,
} from "lucide-react";
import type {
  QuizAttempt,
  StudentProfile,
  StudyModule,
  StudyPlan,
  TopicStatusInfo,
} from "../../types/learning";
import { StudyPlanSkeleton } from "../ui/Skeleton";
import { TaskVerificationModal } from "../ui/TaskVerificationModal";
import { ChooseNewTopicModal } from "./ChooseNewTopicModal";
import { StudyPlanHeader, type PlanFilter } from "./StudyPlanHeader";
import { StudyModuleCard } from "./StudyModuleCard";
import { ProjectSubmissionView, type ProjectSubmissionResult } from "../project/ProjectSubmissionView";
import { ProjectInterviewView } from "../project/ProjectInterviewView";
import { ProjectResultView } from "../project/ProjectResultView";

interface StudyPlanViewProps {
  profile: StudentProfile;
  studyPlan: StudyPlan | null;
  topicStatus?: TopicStatusInfo | null;
  quizAttempts?: QuizAttempt[];
  regenerating: boolean;
  onToggleComplete: (day: number) => void;
  onStartModuleTutor: (module: StudyModule) => void;
  onQuizModule: (moduleTitle: string, day?: number, quizType?: "placement" | "practice") => void;
  onSwitchTopic?: (newTopic: string, dailyMinutes: number) => void;
  onProjectVerified?: () => void;
  onExamActiveChange?: (active: boolean) => void;
  onNotify?: (
    type: "success" | "error" | "info",
    title: string,
    description?: string
  ) => void;
}

export function StudyPlanView({
  profile,
  studyPlan,
  topicStatus,
  quizAttempts = [],
  regenerating,
  onToggleComplete,
  onStartModuleTutor,
  onQuizModule,
  onSwitchTopic,
  onProjectVerified,
  onExamActiveChange,
  onNotify,
}: StudyPlanViewProps) {
  const [filter, setFilter] = useState<PlanFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [verifyingModule, setVerifyingModule] = useState<StudyModule | null>(null);
  const [showTopicModal, setShowTopicModal] = useState(false);
  const [showProjectSubmit, setShowProjectSubmit] = useState(false);
  const [pendingInterview, setPendingInterview] = useState<ProjectSubmissionResult | null>(null);
  const [projectResult, setProjectResult] = useState<ProjectSubmissionResult | null>(null);

  const modules = studyPlan?.modules ?? [];
  const completedCount = modules.filter((m) => m.completed).length;
  const isAllCompleted = modules.length > 0 && completedCount === modules.length;
  const assigned = topicStatus?.assigned_project ?? null;
  const finalProjectAssigned = Boolean(assigned || topicStatus?.final_project_assigned);
  const finalProjectPassed = Boolean(topicStatus?.final_project_passed);
  const canSwitchTopic = isAllCompleted && finalProjectPassed;

  const totalMinutes = modules.reduce((sum, m) => sum + (m.estimatedMinutes || 0), 0);
  const totalHoursLabel = (totalMinutes / 60).toFixed(1);
  const currentDay = modules.find((m) => !m.completed)?.day ?? null;

  const filteredModules = useMemo(() => {
    return modules.filter((m) => {
      if (filter === "completed" && !m.completed) return false;
      if (filter === "active" && m.completed) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = m.title.toLowerCase().includes(q);
        const matchesDesc = m.description.toLowerCase().includes(q);
        const matchesConcepts = m.keyConcepts?.some((c) => c.toLowerCase().includes(q));
        const matchesGoal = m.practiceGoal?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesConcepts && !matchesGoal) {
          return false;
        }
      }
      return true;
    });
  }, [modules, filter, searchQuery]);

  if (showProjectSubmit && !projectResult && !pendingInterview) {
    return (
      <ProjectSubmissionView
        topic={profile.topic}
        isFinal={true}
        assignedProject={assigned}
        adminProject={topicStatus?.final_project}
        onResult={(res) => {
          setShowProjectSubmit(false);
          if (res.interview_status === "pending" && res.id) {
            setPendingInterview(res);
          } else {
            setProjectResult(res);
            onProjectVerified?.();
          }
        }}
        onCancel={() => {
          setShowProjectSubmit(false);
          onProjectVerified?.();
        }}
      />
    );
  }

  if (pendingInterview?.id) {
    return (
      <ProjectInterviewView
        submissionId={pendingInterview.id}
        projectTitle={pendingInterview.project_title}
        isFinal={pendingInterview.is_final}
        initialQuestions={pendingInterview.interview_questions || []}
        onExamActiveChange={onExamActiveChange}
        onNotify={onNotify}
        onExit={() => setPendingInterview(null)}
        onComplete={(graded) => {
          setPendingInterview(null);
          setProjectResult(graded);
          onProjectVerified?.();
        }}
      />
    );
  }

  if (projectResult) {
    return (
      <>
        <ProjectResultView
          result={projectResult}
          topic={profile.topic}
          onBack={() => setProjectResult(null)}
          onChooseNextTopic={
            projectResult.passed || canSwitchTopic
              ? () => {
                  setProjectResult(null);
                  setShowTopicModal(true);
                }
              : undefined
          }
          onRetry={() => {
            setProjectResult(null);
            setShowProjectSubmit(true);
          }}
        />
        <ChooseNewTopicModal
          isOpen={showTopicModal}
          currentTopic={profile.topic}
          completedTopics={topicStatus?.completed_topics}
          onClose={() => setShowTopicModal(false)}
          onConfirmNewTopic={(newTopic: string, dailyMinutes: number) => {
            onSwitchTopic?.(newTopic, dailyMinutes);
          }}
        />
      </>
    );
  }

  const canSubmitToday = topicStatus?.can_submit_today ?? true;

  return (
    <div className="space-y-6">
      {/* 1. Completion Banner */}
      {isAllCompleted && !finalProjectPassed && (
        <div className="rounded-3xl bg-gradient-to-br from-[#080D1A] via-[#151D36] to-amber-950/90 text-white border border-amber-500/30 p-6 sm:p-7 shadow-xl animate-in fade-in slide-in-from-top-4 duration-300">
          {finalProjectAssigned && assigned ? (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="flex items-start gap-4 flex-1">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shrink-0 shadow-lg">
                  <Award className="w-6 h-6" />
                </div>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-extrabold">
                      <Sparkles className="w-3.5 h-3.5" />
                      All {modules.length} Days Done · Admin Capstone Assigned
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 text-amber-200 text-xs font-bold">
                      <CalendarClock className="w-3.5 h-3.5" />
                      {assigned.days_remaining}d {assigned.hours_remaining}h remaining ({assigned.duration_days}d window)
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold text-white">{assigned.project_name}</h2>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                    {assigned.problem_statement}
                  </p>
                  {assigned.tech_stack && assigned.tech_stack.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] font-bold text-cyan-300 flex items-center gap-1 mr-1">
                        <Code2 className="w-3.5 h-3.5" /> Tech Stack:
                      </span>
                      {assigned.tech_stack.map((tech) => (
                        <span
                          key={tech}
                          className="px-2.5 py-0.5 rounded-lg bg-indigo-500/25 border border-indigo-400/40 text-xs font-bold text-indigo-100"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-start lg:items-end gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={!canSubmitToday}
                  onClick={() => setShowProjectSubmit(true)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-extrabold text-white bg-gradient-to-r from-amber-500 to-orange-600 rounded-2xl shadow-lg hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
                >
                  <FileArchive className="w-4 h-4" />
                  <span>{canSubmitToday ? "Submit Final Project" : "Daily Limit Reached (1/Day)"}</span>
                  {canSubmitToday && <ArrowRight className="w-4 h-4" />}
                </button>
                {!canSubmitToday && (
                  <p className="text-[11px] text-amber-200">
                    1 submission/day used today. Open Project Hub for active interviews.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
                <Hourglass className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-extrabold">
                  All {modules.length} Study Days Complete
                </span>
                <h2 className="text-xl font-extrabold text-white">
                  Awaiting Admin Project Distribution
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                  You have completed all {modules.length} days of {profile.topic}! Your Admin will
                  assign your Final Project (Project Name, Problem Statement, Required Tech Stack,
                  and 1-Week deadline) from Project Distribution. Check the{" "}
                  <strong>Project Submission</strong> sidebar tab anytime.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {canSwitchTopic && (
        <div className="rounded-3xl bg-gradient-to-r from-emerald-50 via-teal-50 to-cyan-50 border border-emerald-200 p-6 shadow-card animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-600 flex items-center justify-center text-white shrink-0 shadow-md">
                <Trophy className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>100% Curriculum &amp; Capstone Verified</span>
                </div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Congratulations, {profile.name}! You mastered {profile.topic}!
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
                  Both your {modules.length} study modules and Admin Final Capstone Project are verified. You can now advance to your next database topic.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowTopicModal(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-extrabold text-white bg-gradient-to-r from-emerald-600 to-cyan-600 rounded-2xl shadow-lg hover:opacity-95 transition-all cursor-pointer whitespace-nowrap self-start sm:self-center shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>Choose Next Topic</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Plan Header */}
      <StudyPlanHeader
        profile={profile}
        studyPlan={studyPlan}
        completedCount={completedCount}
        totalModules={modules.length}
        totalHoursLabel={totalHoursLabel}
        isAllCompleted={isAllCompleted}
        canSwitchTopic={canSwitchTopic}
        filter={filter}
        searchQuery={searchQuery}
        onFilterChange={setFilter}
        onSearchChange={setSearchQuery}
        onOpenTopicModal={() => {
          if (canSwitchTopic) setShowTopicModal(true);
        }}
      />

      {/* 3. Modules */}
      {regenerating ? (
        <StudyPlanSkeleton />
      ) : !studyPlan || modules.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-3">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">No study plan available</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Your study roadmap for {profile.topic} is being prepared.
          </p>
        </div>
      ) : filteredModules.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700">
            No modules match the selected filter.
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
          >
            Show all days
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredModules.map((mod) => (
            <StudyModuleCard
              key={mod.day}
              module={mod}
              isCurrent={!mod.completed && mod.day === currentDay}
              quizAttempts={quizAttempts}
              onToggleComplete={onToggleComplete}
              onVerifyModule={setVerifyingModule}
              onStartModuleTutor={onStartModuleTutor}
              onQuizModule={onQuizModule}
            />
          ))}
        </div>
      )}

      {/* 4. Task Verification Modal */}
      {verifyingModule && (
        <TaskVerificationModal
          isOpen={Boolean(verifyingModule)}
          module={verifyingModule}
          onClose={() => setVerifyingModule(null)}
          onConfirmComplete={(mod) => {
            onToggleComplete(mod.day);
            setVerifyingModule(null);
          }}
          onGoToStudy={(mod) => {
            onStartModuleTutor(mod);
            setVerifyingModule(null);
          }}
          quizAttempts={quizAttempts}
          onTakeQuiz={(mod, day) => {
            onQuizModule(mod.title, day ?? mod.day, "placement");
            setVerifyingModule(null);
          }}
        />
      )}

      <ChooseNewTopicModal
        isOpen={showTopicModal}
        currentTopic={profile.topic}
        completedTopics={topicStatus?.completed_topics}
        onClose={() => setShowTopicModal(false)}
        onConfirmNewTopic={(newTopic: string, dailyMinutes: number) => {
          onSwitchTopic?.(newTopic, dailyMinutes);
        }}
      />
    </div>
  );
}
