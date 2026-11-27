import { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  UserCheck,
  ShieldCheck,
  User,
  UserPlus,
  LogIn,
  BookOpen,
  FileArchive,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import type { StudentProfile, TopicItem } from "../../types/learning";
import { LevelBadge } from "../ui/LevelBadge";
import { loginAdmin, loginStudent, registerUser, fetchTopics } from "../../services/api";

interface LoginViewProps {
  existingProfile: StudentProfile | null;
  onResumeExisting: () => void;
  onQuickSignIn: (name: string, email: string) => void;
  onAdminLogin?: (profile: any) => void;
  onStudentLoginSuccess?: (profile: any) => void;
  onGoToOnboarding: () => void;
  onBackToLanding: () => void;
  onGoToAdminLogin?: () => void;
  initialRole?: "student" | "admin";
}

export function LoginView({
  existingProfile,
  onResumeExisting,
  onQuickSignIn,
  onAdminLogin,
  onStudentLoginSuccess,
  onBackToLanding,
  onGoToAdminLogin,
  initialRole = "student",
}: LoginViewProps) {
  const [role, setRole] = useState<"student" | "admin">(initialRole);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [dbTopics, setDbTopics] = useState<TopicItem[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(true);
  const [topic, setTopic] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Load ONLY topics stored in database
  useEffect(() => {
    let active = true;
    setLoadingTopics(true);
    fetchTopics()
      .then((list) => {
        if (!active) return;
        setDbTopics(list || []);
        if (list && list.length > 0) {
          setTopic((prev) => prev || list[0].title);
        }
      })
      .finally(() => {
        if (active) setLoadingTopics(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (role === "admin") {
      if (!email.trim() || !password.trim()) {
        setError("Please enter the administrator email and password.");
        return;
      }
      setLoading(true);
      try {
        const { student } = await loginAdmin(email.trim(), password);
        if (student.role !== "admin") {
          setError("This account does not have administrative privileges.");
          return;
        }
        onAdminLogin?.(student);
      } catch (err: any) {
        setError(err.message || "Failed to log in as admin.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (role === "student" && authMode === "register") {
      if (!name.trim()) {
        setError("Please enter your full name.");
        return;
      }
      if (!topic.trim()) {
        setError("Please select a curriculum topic from the database.");
        return;
      }
      if (!email.trim() || !password.trim()) {
        setError("Please provide both email and password.");
        return;
      }
      setLoading(true);
      try {
        const { student } = await registerUser({
          name: name.trim(),
          email: email.trim(),
          password: password.trim(),
          topic: topic.trim(),
          role: "student",
        });
        if (onStudentLoginSuccess) onStudentLoginSuccess(student);
        else onQuickSignIn(student.name, student.email);
      } catch (err: any) {
        setError(err.message || "Registration failed.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (role === "student" && authMode === "login") {
      if (!email.trim() || !password.trim()) {
        setError("Please enter your student email address and password.");
        return;
      }
      setLoading(true);
      try {
        const { student } = await loginStudent(email.trim(), password);
        if (onStudentLoginSuccess) onStudentLoginSuccess(student);
        else onQuickSignIn(student.name, student.email);
      } catch (err: any) {
        setError(err.message || "Invalid email or password.");
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Architectural Showcase Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-gradient-to-br from-[#0A1020] via-[#0F172A] to-indigo-950 p-10 flex-col justify-between border-r border-white/10">
        <div className="absolute -top-24 -left-24 w-80 h-80 bg-indigo-600/25 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-10 right-0 w-72 h-72 bg-cyan-500/15 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>

          <div className="flex items-center gap-2.5 text-white font-extrabold">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </span>
            <span>
              Learn<span className="text-cyan-400">Sure</span>
            </span>
          </div>
        </div>

        <div className="relative z-10 space-y-6 my-auto">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-[11px] font-bold text-indigo-300">
              AI Study &amp; Project Verification
            </span>
            <h2 className="text-3xl font-extrabold text-white leading-tight">
              Master one track deeply before advancing to the next.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Follow your structured daily curriculum, experiment freely in the Project Lab, and
              verify your Final Capstone with real AI code review.
            </p>
          </div>

          <div className="space-y-3">
            {[
              { icon: BookOpen, text: "Tracks synced directly with the Admin database" },
              { icon: FileArchive, text: "Unlimited practice project ZIP evaluations" },
              { icon: CheckCircle2, text: "Admin-assigned Final Capstone unlocks next topic" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.text}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.04] border border-white/10"
                >
                  <Icon className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span className="text-xs font-medium text-slate-200">{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          LearnSure Unified Learning &amp; Code Verification Engine
        </p>
      </div>

      {/* Right Auth Form Column */}
      <div className="lg:col-span-7 flex flex-col justify-center px-4 py-10 sm:px-8 studio-canvas">
        <div className="w-full max-w-md mx-auto space-y-5">
          <button
            type="button"
            onClick={onBackToLanding}
            className="lg:hidden inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>

          <div className="relative overflow-hidden bg-white border border-slate-200/90 rounded-3xl p-7 sm:p-9 shadow-card space-y-6">
            <div
              className={`absolute top-0 inset-x-0 h-1.5 ${
                role === "admin"
                  ? "bg-gradient-to-r from-rose-500 to-red-600"
                  : "bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500"
              }`}
            />

            {/* Header */}
            <div className="flex items-center gap-3.5">
              <span
                className={`w-11 h-11 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-md ${
                  role === "admin"
                    ? "bg-gradient-to-br from-rose-600 to-red-700"
                    : "bg-gradient-to-br from-indigo-600 to-cyan-500"
                }`}
              >
                {role === "admin" ? <ShieldCheck className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
              </span>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                  {role === "admin"
                    ? "Administrator Portal"
                    : authMode === "register"
                    ? "Create Student Account"
                    : "Student Sign In"}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  {role === "admin"
                    ? "Manage DB topics, capstones, and project reports"
                    : authMode === "register"
                    ? "Select a database track and start learning"
                    : "Access your study plan, AI tutor, and Project Lab"}
                </p>
              </div>
            </div>

            {/* Role Switcher */}
            <div className="grid grid-cols-2 p-1 bg-slate-100 border border-slate-200/70 rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  setRole("student");
                  setError("");
                }}
                className={`flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  role === "student"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Student</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole("admin");
                  setError("");
                }}
                className={`flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  role === "admin"
                    ? "bg-white text-rose-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
            </div>

            {/* Student Auth Mode Tabs */}
            {role === "student" && (
              <div className="flex border-b border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setError("");
                  }}
                  className={`flex-1 pb-3 text-xs font-bold text-center transition-colors cursor-pointer border-b-2 ${
                    authMode === "login"
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <div className="inline-flex items-center gap-1.5">
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setError("");
                  }}
                  className={`flex-1 pb-3 text-xs font-bold text-center transition-colors cursor-pointer border-b-2 ${
                    authMode === "register"
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <div className="inline-flex items-center gap-1.5">
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Create Account</span>
                  </div>
                </button>
              </div>
            )}

            {/* Existing Session Banner */}
            {role === "student" && existingProfile && authMode === "login" && (
              <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <UserCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {existingProfile.name}
                    </span>
                  </div>
                  <LevelBadge level={existingProfile.level} />
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  Active track:{" "}
                  <span className="font-bold text-slate-800">{existingProfile.topic}</span>
                </p>
                <button
                  type="button"
                  onClick={onResumeExisting}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 rounded-xl hover:opacity-95 transition-opacity cursor-pointer"
                >
                  <span>Continue Session</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {role === "student" && authMode === "register" && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="reg-name" className="block text-xs font-bold text-slate-700">
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Akash"
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-900"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="reg-topic" className="block text-xs font-bold text-slate-700">
                      Curriculum Track (From Database)
                    </label>
                    {loadingTopics ? (
                      <div className="flex items-center gap-2 px-3.5 py-2.5 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Loading topics from database...</span>
                      </div>
                    ) : dbTopics.length === 0 ? (
                      <div className="p-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl">
                        No topics published in database yet. Ask an administrator to create a topic.
                      </div>
                    ) : (
                      <select
                        id="reg-topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-900"
                      >
                        {dbTopics.map((t) => (
                          <option key={t.id} value={t.title}>
                            {t.title} ({t.category})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-xs font-bold text-slate-700">
                  {role === "admin" ? "Administrator Email" : "Email Address"}
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={role === "admin" ? "admin@learnmate.ai" : "student@learnsure.ai"}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="login-password" className="block text-xs font-bold text-slate-700">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-900"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || (role === "student" && authMode === "register" && dbTopics.length === 0)}
                className={`w-full py-3 px-4 text-sm font-bold text-white rounded-xl transition-all cursor-pointer shadow-md hover:-translate-y-0.5 disabled:opacity-40 disabled:pointer-events-none ${
                  role === "admin"
                    ? "bg-gradient-to-r from-rose-600 to-red-600"
                    : "bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600"
                }`}
              >
                {loading
                  ? "Processing..."
                  : role === "admin"
                  ? "Enter Admin Portal"
                  : authMode === "register"
                  ? "Create Account & Start Track"
                  : "Sign In as Student"}
              </button>
            </form>

            {role === "student" && (
              <div className="pt-2 border-t border-slate-100 text-center text-xs text-slate-500">
                {authMode === "login" ? (
                  <p>
                    New student?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("register");
                        setError("");
                      }}
                      className="font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                    >
                      Create student account
                    </button>
                  </p>
                ) : (
                  <p>
                    Already registered?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("login");
                        setError("");
                      }}
                      className="font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                    >
                      Sign in
                    </button>
                  </p>
                )}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 text-center">
              {role === "student" ? (
                <button
                  type="button"
                  onClick={() => {
                    if (onGoToAdminLogin) onGoToAdminLogin();
                    else setRole("admin");
                  }}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                >
                  Administrator? Go to Admin Portal →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setRole("student")}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  ← Back to Student Login
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
