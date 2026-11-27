import { useState } from "react";
import { Compass, Lock, Save, Trash2 } from "lucide-react";
import type { SkillLevel, StudentProfile } from "../../types/learning";
import { ConfirmModal } from "../ui/ConfirmModal";

interface SettingsViewProps {
  profile: StudentProfile;
  onUpdateProfile: (updates: Partial<StudentProfile>) => void;
  onRetakePlacement: () => void;
  onResetAll: () => void;
}

export function SettingsView({
  profile,
  onUpdateProfile,
  onRetakePlacement,
  onResetAll,
}: SettingsViewProps) {
  const [name, setName] = useState(profile.name);
  const [goal, setGoal] = useState(profile.goal);
  const [dailyMinutes, setDailyMinutes] = useState(profile.dailyMinutes);
  const [level, setLevel] = useState<SkillLevel>(profile.level);
  const [error, setError] = useState("");
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    setError("");
    onUpdateProfile({
      name: name.trim(),
      goal: goal.trim() || "Master core concepts",
      dailyMinutes: Number(dailyMinutes) || 30,
      level,
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <section className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-card space-y-6 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-indigo-600 to-cyan-500" />
        <div className="pt-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Learning Settings
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Customize your profile, learning goal, and daily study commitment.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="settings-name" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Student Name
              </label>
              <input
                id="settings-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Active Learning Track (Locked Until Completed)
              </label>
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-700 font-semibold">
                <span className="truncate">{profile.topic}</span>
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>
              <p className="text-[11px] text-slate-400">
                Complete all study days and pass the Admin Final Project to switch topics.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="settings-goal" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Learning Goal
            </label>
            <input
              id="settings-goal"
              type="text"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="settings-time" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Daily Study Time
              </label>
              <select
                id="settings-time"
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                <option value={15}>15 minutes / day</option>
                <option value={30}>30 minutes / day</option>
                <option value={45}>45 minutes / day</option>
                <option value={60}>60 minutes / day</option>
                <option value={90}>90 minutes / day</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="settings-level" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Current Skill Level
              </label>
              <select
                id="settings-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          {error && <p className="text-sm font-medium text-rose-600">{error}</p>}

          <div className="pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-cyan-600 rounded-xl hover:opacity-95 transition-opacity cursor-pointer shadow-md"
            >
              <Save className="w-4 h-4" />
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </section>

      <section className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-card space-y-4">
        <h2 className="text-base font-extrabold text-slate-900">Curriculum &amp; Account Actions</h2>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 border-b border-slate-100">
          <div>
            <p className="text-sm font-bold text-slate-900">Retake Placement Assessment</p>
            <p className="text-xs text-slate-500">
              Re-evaluate your starting skill level with a new 5-question diagnostic quiz.
            </p>
          </div>
          <button
            type="button"
            onClick={onRetakePlacement}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>Retake Placement</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div>
            <p className="text-sm font-bold text-rose-700">Reset Learning Workspace</p>
            <p className="text-xs text-slate-500">
              Clear your saved local profile, study plan, quiz history, and chat messages.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Reset Workspace</span>
          </button>
        </div>
      </section>

      <ConfirmModal
        open={confirmResetOpen}
        title="Reset all learning progress?"
        description="This will erase your student profile, study plan, AI tutor history, and quiz records from this browser and return you to the home page."
        confirmLabel="Reset Everything"
        destructive
        onConfirm={() => {
          setConfirmResetOpen(false);
          onResetAll();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
