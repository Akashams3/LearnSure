import { useState } from "react";
import { ShieldCheck, ArrowRight, ArrowLeft, Lock, Mail, Loader2, Sparkles } from "lucide-react";
import { loginAdmin } from "../../services/api";

interface AdminLoginViewProps {
  onAdminLoginSuccess: (adminProfile: any) => void;
  onGoToStudentLogin: () => void;
  onBackToLanding: () => void;
}

export function AdminLoginView({
  onAdminLoginSuccess,
  onGoToStudentLogin,
  onBackToLanding,
}: AdminLoginViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your administrator email and password.");
      return;
    }

    setLoading(true);
    try {
      const { student } = await loginAdmin(email.trim(), password);
      if (student.role !== "admin") {
        setError("Access denied: This account does not possess administrative privileges.");
        return;
      }
      onAdminLoginSuccess(student);
    } catch (err: any) {
      setError(err.message || "Failed to log in as administrator.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] bg-grid-dark text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-rose-600/15 rounded-full blur-[130px] pointer-events-none" />

      {/* Top Header */}
      <div className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <span className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider bg-rose-500/15 text-rose-300 rounded-full border border-rose-500/30">
          Admin Security Gateway
        </span>
      </div>

      {/* Main Admin Card */}
      <div className="relative z-10 w-full max-w-md mx-auto my-auto py-8">
        <div className="bg-[#0E1525] border border-white/15 rounded-3xl p-7 sm:p-9 shadow-2xl space-y-6">
          <div className="text-center space-y-2.5">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-rose-500/25">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Admin Portal Login
            </h1>
            <p className="text-xs text-slate-400 max-w-xs mx-auto">
              Manage database topics, assign final capstone projects, and inspect AI project verification reports.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-300">
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@learnmate.ai"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white/5 border border-white/15 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400 transition-all text-white placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-semibold text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white/5 border border-white/15 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400 transition-all text-white placeholder:text-slate-500"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-rose-600 to-red-600 hover:opacity-95 disabled:opacity-50 transition-all cursor-pointer shadow-lg shadow-rose-600/25"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Admin Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-white/10 text-center space-y-2">
            <p className="text-xs text-slate-400">Are you a student learner?</p>
            <button
              type="button"
              onClick={onGoToStudentLogin}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              Go to Student Login Portal →
            </button>
          </div>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-md mx-auto text-center">
        <p className="text-[11px] text-slate-500 inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-rose-400" />
          <span>LearnSure Platform Engine · Role-Based Access Control</span>
        </p>
      </div>
    </div>
  );
}
