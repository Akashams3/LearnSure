import { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Compass,
  Cpu,
  FileArchive,
  Layers,
  Lock,
  Menu,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trophy,
  X,
} from "lucide-react";

interface LandingPageProps {
  hasExistingProfile?: boolean;
  existingStudentName?: string;
  onStartLearning?: () => void;
  onLogin: () => void;
  onResumeDashboard?: () => void;
}

export function LandingPage({
  hasExistingProfile = false,
  existingStudentName,
  onLogin,
  onResumeDashboard,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const features = [
    {
      icon: Layers,
      accent: "from-indigo-500 to-blue-600",
      bg: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
      title: "Admin-Curated Tracks",
      description:
        "Learn strictly structured curriculum tracks published in the platform database with calibrated daily milestones.",
    },
    {
      icon: Compass,
      accent: "from-cyan-500 to-teal-500",
      bg: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
      title: "Adaptive Study Roadmaps",
      description:
        "Day-by-day plans tailored to your placement diagnostic score, daily minute target, and focus goals.",
    },
    {
      icon: Bot,
      accent: "from-violet-500 to-purple-600",
      bg: "bg-violet-500/10 text-violet-400 border-violet-500/20",
      title: "24/7 Level-Aware AI Tutor",
      description:
        "Interactive mentor grounded in your active module—delivering worked examples, hints, and conceptual clarity.",
    },
    {
      icon: ClipboardCheck,
      accent: "from-amber-500 to-orange-500",
      bg: "bg-amber-500/10 text-amber-400 border-amber-500/20",
      title: "Proctored Milestone Quizzes",
      description:
        "Practice freely or verify each study day with single-attempt proctored milestone assessments.",
    },
    {
      icon: FileArchive,
      accent: "from-emerald-500 to-teal-600",
      bg: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      title: "AI Project Code Verification",
      description:
        "Submit practice ZIPs anytime in Project Lab, then pass the Admin-assigned Final Capstone to unlock your next topic.",
    },
    {
      icon: ShieldCheck,
      accent: "from-rose-500 to-pink-600",
      bg: "bg-rose-500/10 text-rose-400 border-rose-500/20",
      title: "Full Admin Evaluation Reports",
      description:
        "Instructors configure capstone requirements and review deep code-level AI verification reports & interview prompts.",
    },
  ];

  const loopSteps = [
    {
      step: "01",
      title: "Master Daily Curriculum",
      desc: "Work through your personalized daily modules, study with the AI tutor, and clear milestone checks.",
      icon: Compass,
      color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/25",
    },
    {
      step: "02",
      title: "Practice in Project Lab",
      desc: "Upload unlimited sandbox ZIP projects anytime to receive real skill extraction and gap diagnostics.",
      icon: Code2,
      color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/25",
    },
    {
      step: "03",
      title: "Pass Admin Final Project",
      desc: "Once all learning days finish, submit the Admin-assigned Capstone project for strict AI code verification.",
      icon: FileArchive,
      color: "text-amber-400 bg-amber-500/10 border-amber-500/25",
    },
    {
      step: "04",
      title: "Unlock Next Topic",
      desc: "Achieve ≥ 60% alignment score to verify topic mastery and unlock your next database curriculum track.",
      icon: Trophy,
      color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/25",
    },
  ];

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col selection:bg-indigo-500/30 selection:text-white">
      {/* Top Floating Glass Navbar */}
      <header className="sticky top-0 z-40 bg-[#070B14]/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <a
            href="#top"
            className="flex items-center gap-3 text-lg font-extrabold tracking-tight text-white shrink-0"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <Sparkles className="w-4.5 h-4.5" aria-hidden="true" />
            </span>
            <span className="tracking-tight">
              Learn<span className="text-cyan-400">Sure</span>
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">
              Platform
            </a>
            <a href="#workflow" className="hover:text-white transition-colors">
              Mastery Loop
            </a>
            <a href="#verification" className="hover:text-white transition-colors">
              AI Verification
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {hasExistingProfile && onResumeDashboard ? (
              <button
                type="button"
                onClick={onResumeDashboard}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-xl hover:opacity-95 transition-all cursor-pointer shadow-lg shadow-indigo-500/25"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onLogin}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-indigo-500 via-violet-600 to-cyan-500 rounded-xl hover:opacity-95 transition-all cursor-pointer shadow-lg shadow-indigo-500/25"
              >
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#0B101D] px-4 py-4 space-y-3">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-slate-300"
            >
              Platform
            </a>
            <a
              href="#workflow"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-slate-300"
            >
              Mastery Loop
            </a>
            <a
              href="#verification"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-slate-300"
            >
              AI Verification
            </a>
            <div className="pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (hasExistingProfile && onResumeDashboard) onResumeDashboard();
                  else onLogin();
                }}
                className="w-full py-2.5 text-sm font-bold text-white bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-xl"
              >
                {hasExistingProfile ? "Open Dashboard" : "Sign In"}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 relative overflow-hidden">
        {/* Ambient Mesh Glows */}
        <div
          className="absolute top-0 left-1/4 w-[600px] h-[500px] bg-indigo-600/20 rounded-full blur-[130px] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute top-32 right-1/6 w-[480px] h-[420px] bg-cyan-500/15 rounded-full blur-[120px] pointer-events-none"
          aria-hidden="true"
        />

        {/* Hero Section */}
        <section className="relative bg-grid-dark border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-24 lg:pb-28">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Left Copy */}
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-cyan-300">
                  <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Unified AI Study &amp; Real-Code Verification</span>
                </div>

                <h1
                  className="font-extrabold tracking-tight text-white leading-[1.06]"
                  style={{ fontSize: "clamp(2.4rem, 4.8vw, 3.85rem)" }}
                >
                  Learn With AI.{" "}
                  <span className="bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
                    Prove Mastery With Real Code.
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                  LearnSure unites structured daily roadmaps, an adaptive AI tutor, and automated
                  project ZIP verification. Finish every day of your track, build the Admin-assigned
                  final capstone, and unlock your next discipline.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  {hasExistingProfile && onResumeDashboard ? (
                    <button
                      type="button"
                      onClick={onResumeDashboard}
                      className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-bold text-white bg-gradient-to-r from-indigo-500 via-violet-600 to-cyan-500 rounded-2xl shadow-xl shadow-indigo-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <span>
                        Resume Workspace {existingStudentName ? `(${existingStudentName})` : ""}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onLogin}
                      className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-bold text-white bg-gradient-to-r from-indigo-500 via-violet-600 to-cyan-500 rounded-2xl shadow-xl shadow-indigo-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <span>Sign In to Platform</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}

                  <a
                    href="#workflow"
                    className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-slate-200 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-colors"
                  >
                    <span>Explore Workflow</span>
                  </a>
                </div>

                <div className="pt-4 grid grid-cols-3 gap-4 border-t border-white/10 max-w-lg">
                  <div>
                    <p className="text-xl font-extrabold text-white tabular-nums">DB-Driven</p>
                    <p className="text-xs text-slate-400">Admin-managed tracks</p>
                  </div>
                  <div>
                    <p className="text-xl font-extrabold text-cyan-400 tabular-nums">Unlimited</p>
                    <p className="text-xs text-slate-400">Practice lab submissions</p>
                  </div>
                  <div>
                    <p className="text-xl font-extrabold text-emerald-400 tabular-nums">≥ 60%</p>
                    <p className="text-xs text-slate-400">Capstone unlock gate</p>
                  </div>
                </div>
              </div>

              {/* Right Interactive Studio Preview Card */}
              <div className="lg:col-span-6">
                <div className="relative rounded-3xl bg-[#0E1525] border border-white/15 p-6 shadow-2xl space-y-5">
                  <div className="absolute -inset-0.5 rounded-3xl bg-gradient-to-r from-indigo-500/30 via-cyan-500/20 to-emerald-500/30 blur-xl -z-10 opacity-70" />

                  {/* Window Chrome */}
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                      <span className="ml-2 text-xs font-mono text-slate-400">
                        learnsure://verification-engine
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Topic Verified
                    </span>
                  </div>

                  {/* Step 1 preview */}
                  <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">
                          Python Core &amp; Backend Engineering
                        </p>
                        <p className="text-[11px] text-slate-400">
                          7 / 7 Study Days &amp; Milestone Checks Complete
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-emerald-400">100%</span>
                  </div>

                  {/* Step 2 preview: Code Analysis */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-950/60 to-slate-900 border border-indigo-500/25 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-cyan-400" />
                        <span className="text-xs font-bold text-white">
                          Admin Capstone: FastAPI Microservice
                        </span>
                      </div>
                      <span className="text-xs font-mono font-bold text-cyan-300">
                        Score: 92%
                      </span>
                    </div>

                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full w-[92%] bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 rounded-full" />
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {["FastAPI · 96%", "SQLAlchemy · 91%", "JWT Auth · 89%", "Pytest · 85%"].map(
                        (tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-0.5 rounded-lg bg-white/5 border border-white/10 text-[11px] font-mono text-slate-300"
                          >
                            {tag}
                          </span>
                        )
                      )}
                    </div>
                  </div>

                  {/* Step 3 preview: Next topic unlocked */}
                  <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Trophy className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-semibold text-emerald-200">
                        Next Database Topic Unlocked: Data Structures &amp; Algorithms
                      </span>
                    </div>
                    <Lock className="w-3.5 h-3.5 text-emerald-400 hidden" />
                    <ArrowRight className="w-4 h-4 text-emerald-300" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Bento Grid */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <div className="max-w-2xl mb-12 space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
              Complete Learning Architecture
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Built to take you from concept study to verified engineering
            </h2>
            <p className="text-sm sm:text-base text-slate-400">
              Every module, tutor session, quiz, and project evaluation works together in one
              integrated system.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="group relative rounded-3xl bg-[#0D1322] border border-white/10 p-6 hover:border-indigo-400/40 transition-all duration-200 hover:-translate-y-1 space-y-4"
                >
                  <div
                    className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${f.bg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-white">{f.title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{f.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4-Step Mastery Workflow */}
        <section
          id="workflow"
          className="border-y border-white/10 bg-[#0B101D] py-20 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">
                Progression Gate
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                How Topic Progression Works
              </h2>
              <p className="text-sm sm:text-base text-slate-400">
                Students stay focused on one database track at a time—practicing freely and proving
                real mastery before advancing.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {loopSteps.map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.step}
                    className="rounded-3xl bg-[#10182B] border border-white/10 p-6 space-y-4 relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center ${s.color}`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="font-mono text-2xl font-extrabold text-white/15">
                        {s.step}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white">{s.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{s.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Verification Callout */}
        <section
          id="verification"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20"
        >
          <div className="rounded-3xl bg-gradient-to-br from-indigo-950 via-[#0E1629] to-cyan-950/60 border border-indigo-500/30 p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-300">
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Real Source Code AST + AI Evaluation</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                Ready to enter your LearnSure workspace?
              </h2>
              <p className="text-sm sm:text-base text-slate-300">
                Sign in with your student or administrator account to access live database tracks,
                adaptive tutoring, and automated project verification reports.
              </p>
            </div>

            <button
              type="button"
              onClick={hasExistingProfile && onResumeDashboard ? onResumeDashboard : onLogin}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-4 text-sm font-bold text-slate-950 bg-white rounded-2xl hover:bg-slate-100 transition-all shrink-0 cursor-pointer shadow-xl"
            >
              <span>{hasExistingProfile ? "Open Dashboard" : "Sign In Now"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#050810] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-bold text-slate-300">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>LearnSure Platform</span>
          </div>
          <p>Adaptive AI Learning · Automated Code Verification · Admin Curriculum Control</p>
        </div>
      </footer>
    </div>
  );
}
