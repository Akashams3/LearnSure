import { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Compass,
  Loader2,
  Sparkles,
  Target,
  User,
} from "lucide-react";
import { fetchTopics } from "../../services/api";
import type { OnboardingDraft, TopicItem } from "../../types/learning";

interface OnboardingFlowProps {
  initialDraft?: Partial<OnboardingDraft>;
  onCompleteOnboarding: (draft: OnboardingDraft) => void;
  onCancel: () => void;
}

const COMMON_GOALS = [
  "Build real-world projects from scratch",
  "Prepare for technical interviews",
  "Ace upcoming college coursework & exams",
  "Master core concepts step by step",
];

const DAILY_OPTIONS = [
  { minutes: 15, label: "15 min / day", note: "Light & consistent" },
  { minutes: 30, label: "30 min / day", note: "Recommended pace" },
  { minutes: 45, label: "45 min / day", note: "Focused progress" },
  { minutes: 60, label: "60 min / day", note: "Deep mastery" },
  { minutes: 90, label: "90 min / day", note: "Accelerated track" },
];

export function OnboardingFlow({
  initialDraft,
  onCompleteOnboarding,
  onCancel,
}: OnboardingFlowProps) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState(initialDraft?.name ?? "");
  const [email, setEmail] = useState(initialDraft?.email ?? "");
  const [topic, setTopic] = useState(initialDraft?.topic ?? "");
  const [goal, setGoal] = useState(initialDraft?.goal ?? "");
  const [dailyMinutes, setDailyMinutes] = useState<number>(initialDraft?.dailyMinutes ?? 30);
  const [dbTopics, setDbTopics] = useState<TopicItem[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoadingTopics(true);
    fetchTopics()
      .then((list) => {
        if (!active) return;
        setDbTopics(list || []);
      })
      .finally(() => {
        if (active) setLoadingTopics(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalSteps = 4;
  const progressPct = Math.round((step / totalSteps) * 100);

  const handleNext = () => {
    setError("");
    if (step === 1) {
      if (name.trim().length < 2) {
        setError("Please enter your name (at least 2 characters).");
        return;
      }
      if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError("Please enter a valid email address or leave it blank.");
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!topic.trim()) {
        setError("Please select a learning topic from the database.");
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (goal.trim().length < 3) {
        setError("Please select or describe your learning goal.");
        return;
      }
      setStep(4);
      return;
    }
    if (step === 4) {
      onCompleteOnboarding({
        name: name.trim(),
        email: email.trim(),
        topic: topic.trim(),
        goal: goal.trim(),
        dailyMinutes,
      });
    }
  };

  const handleBack = () => {
    setError("");
    if (step > 1) setStep(step - 1);
    else onCancel();
  };

  return (
    <div className="min-h-screen studio-canvas flex flex-col justify-between px-4 py-8 sm:py-12">
      <div className="max-w-2xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5 font-extrabold text-slate-900">
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-4 h-4" />
          </span>
          <span>
            Learn<span className="text-indigo-600">Sure</span>
          </span>
        </div>
        <span className="text-xs font-bold text-slate-500 tabular-nums px-3 py-1 bg-white rounded-full border border-slate-200">
          Step {step} of {totalSteps}
        </span>
      </div>

      <div className="max-w-2xl w-full mx-auto my-8">
        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-10 shadow-card">
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-8">
            <div
              className="h-full bg-gradient-to-r from-indigo-600 via-violet-500 to-cyan-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {step === 1 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-wider">
                  <User className="w-4 h-4" />
                  <span>Personalize Your Profile</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                  What should we call you?
                </h1>
                <p className="text-sm text-slate-600">
                  Your AI tutor and curriculum roadmap will adapt to your name, pace, and goals.
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="student-name" className="block text-sm font-semibold text-slate-700">
                    Your Name
                  </label>
                  <input
                    id="student-name"
                    type="text"
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleNext()}
                    placeholder="e.g., Maya Patel"
                    className="w-full px-4 py-3 text-base bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="student-email" className="block text-sm font-semibold text-slate-700">
                    Email <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <input
                    id="student-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="maya@university.edu"
                    className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-wider">
                  <BookOpen className="w-4 h-4" />
                  <span>Database Curriculum Tracks</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                  Choose your topic to study
                </h1>
                <p className="text-sm text-slate-600">
                  Select a published curriculum track from the database. You will complete all study days and pass its Admin Final Project before moving to the next topic.
                </p>
              </div>

              {loadingTopics ? (
                <div className="py-10 flex flex-col items-center gap-2 text-slate-500">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                  <span className="text-xs font-medium">Loading database topics...</span>
                </div>
              ) : dbTopics.length === 0 ? (
                <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  No topics are currently available in the database. Please ask your Administrator to add topics.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {dbTopics.map((item) => {
                    const selected = topic === item.title;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTopic(item.title)}
                        className={`text-left p-4 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                          selected
                            ? "bg-indigo-50/90 border-indigo-500 ring-2 ring-indigo-500/15 shadow-sm"
                            : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700">
                            {item.category}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            {item.totalDays || 7} Days · {item.difficulty}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900">{item.title}</p>
                        <p className="text-xs text-slate-600 line-clamp-2">{item.description}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-wider">
                  <Target className="w-4 h-4" />
                  <span>Define Your Outcome</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                  What is your main goal with {topic}?
                </h1>
              </div>

              <div className="space-y-2.5">
                {COMMON_GOALS.map((g) => {
                  const selected = goal === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGoal(g)}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-all cursor-pointer ${
                        selected
                          ? "bg-indigo-50 border-indigo-500 text-indigo-900"
                          : "bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {g}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="custom-goal" className="block text-sm font-semibold text-slate-700">
                  Or describe your specific goal
                </label>
                <input
                  id="custom-goal"
                  type="text"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleNext()}
                  placeholder="e.g., Build and verify my production capstone project"
                  className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-wider">
                  <Clock className="w-4 h-4" />
                  <span>Daily Study Commitment</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                  How much time can you study daily?
                </h1>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DAILY_OPTIONS.map((opt) => {
                  const selected = dailyMinutes === opt.minutes;
                  return (
                    <button
                      key={opt.minutes}
                      type="button"
                      onClick={() => setDailyMinutes(opt.minutes)}
                      className={`flex items-center justify-between px-4 py-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? "bg-indigo-50 border-indigo-500 text-indigo-950"
                          : "bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold tabular-nums">{opt.label}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{opt.note}</p>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          selected ? "border-indigo-600 bg-indigo-600" : "border-slate-300"
                        }`}
                      >
                        {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <p className="mt-4 text-sm font-medium text-rose-600" role="alert">
              {error}
            </p>
          )}

          <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{step === 1 ? "Back to Home" : "Previous"}</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-cyan-600 rounded-xl hover:opacity-95 transition-opacity shadow-md cursor-pointer"
            >
              <span>{step === totalSteps ? "Continue" : "Next Step"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-slate-400">
        Topics are strictly synced from the LearnSure Curriculum Database.
      </div>
    </div>
  );
}

interface WelcomeAssessmentScreenProps {
  draft: OnboardingDraft;
  onStartPlacement: () => void;
  onEditDetails: () => void;
}

export function WelcomeAssessmentScreen({
  draft,
  onStartPlacement,
  onEditDetails,
}: WelcomeAssessmentScreenProps) {
  return (
    <div className="min-h-screen studio-canvas flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-card space-y-6">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white flex items-center justify-center shadow-md">
          <Compass className="w-6 h-6" />
        </div>

        <div className="space-y-2.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Welcome, {draft.name}! Let&apos;s gauge your current level.
          </h1>
          <p className="text-slate-600 leading-relaxed">
            Before generating your personalized study plan for{" "}
            <span className="font-bold text-slate-900">{draft.topic}</span>, LearnSure will give
            you a quick 5-question placement check so your modules start at the right depth.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
          <p className="font-bold text-amber-950">⚠️ Important: Score is Final</p>
          <p className="leading-relaxed text-amber-900">
            This diagnostic placement assessment is single-attempt and cannot be retaken.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-xs text-slate-500">Topic</p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5 truncate">{draft.topic}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-xs text-slate-500">Daily Pace</p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5 tabular-nums">
              {draft.dailyMinutes} min / day
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-xs text-slate-500">Assessment</p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5 tabular-nums">5 questions</p>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            onClick={onStartPlacement}
            className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-cyan-600 rounded-xl hover:opacity-95 transition-opacity shadow-md cursor-pointer"
          >
            <span>Start Placement Quiz</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onEditDetails}
            className="px-4 py-3 text-sm font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Edit Details
          </button>
        </div>
      </div>
    </div>
  );
}
