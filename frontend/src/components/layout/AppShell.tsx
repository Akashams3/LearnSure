import { useState, type ReactNode } from "react";
import {
  BarChart3,
  Bot,
  CalendarDays,
  ClipboardCheck,
  LayoutDashboard,
  Menu,
  Settings,
  Sparkles,
  ShieldCheck,
  X,
  ChevronDown,
  LogOut,
  Flame,
  Clock,
  ChevronRight,
  FolderGit2,
  CheckCircle2,
} from "lucide-react";
import type { AppView, StudentProfile, TopicStatusInfo } from "../../types/learning";
import { LevelBadge } from "../ui/LevelBadge";

interface AppShellProps {
  activeView: AppView;
  profile: StudentProfile;
  topicStatus?: TopicStatusInfo | null;
  onNavigate: (view: AppView) => void;
  onGoToLanding: () => void;
  onLogout?: () => void;
  hideNavigation?: boolean;
  children: ReactNode;
}

interface NavSection {
  label: string;
  items: Array<{
    view: AppView;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: string;
    badgeTone?: "emerald" | "amber" | "cyan";
  }>;
}

export function AppShell({
  activeView,
  profile,
  topicStatus,
  onNavigate,
  onGoToLanding,
  onLogout,
  hideNavigation = false,
  children,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const projectBadge = topicStatus?.final_project_passed
    ? { badge: "Verified", badgeTone: "emerald" as const }
    : topicStatus?.final_project_unlocked
    ? { badge: "Final Ready", badgeTone: "amber" as const }
    : { badge: "Lab Open", badgeTone: "cyan" as const };

  const NAV_SECTIONS: NavSection[] = [
    {
      label: "WORKSPACE",
      items: [
        { view: "dashboard", label: "Dashboard", icon: LayoutDashboard },
        { view: "study-plan", label: "My Study Plan", icon: CalendarDays },
      ],
    },
    {
      label: "BUILD & VERIFY",
      items: [
        {
          view: "project-submission",
          label: "Project Submission",
          icon: FolderGit2,
          badge: projectBadge.badge,
          badgeTone: projectBadge.badgeTone,
        },
      ],
    },
    {
      label: "AI & PRACTICE",
      items: [
        { view: "tutor", label: "AI Tutor", icon: Bot },
        { view: "practice-quiz", label: "Practice Quizzes", icon: ClipboardCheck },
        { view: "progress", label: "My Progress", icon: BarChart3 },
      ],
    },
    {
      label: "ACCOUNT",
      items: [{ view: "settings", label: "Settings", icon: Settings }],
    },
  ];

  const handleSelect = (view: AppView) => {
    onNavigate(view);
    setSidebarOpen(false);
  };

  const allItems = NAV_SECTIONS.flatMap((s) => s.items);
  const activeItem = allItems.find((i) => i.view === activeView);

  const badgeColors = {
    emerald: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    amber: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    cyan: "bg-cyan-500/15 text-cyan-300 border-cyan-500/25",
  };

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-[#080C15] text-slate-300 border-r border-white/10 w-68 select-none">
      <div className="p-5 space-y-6 overflow-y-auto custom-scrollbar">
        {/* Brand */}
        <button
          type="button"
          onClick={onGoToLanding}
          className="w-full flex items-center justify-between text-left group cursor-pointer pt-1"
        >
          <div className="flex items-center gap-3">
            <span className="w-9.5 h-9.5 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 text-white flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/30 group-hover:scale-105 transition-transform">
              <Sparkles className="w-4.5 h-4.5" />
            </span>
            <div>
              <span className="font-extrabold text-base tracking-tight text-white block leading-tight">
                Learn<span className="text-cyan-400">Sure</span>
              </span>
              <span className="inline-block mt-0.5 text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-cyan-300">
                Learning Studio
              </span>
            </div>
          </div>
        </button>

        {/* Active Topic Pill */}
        <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Active Track
            </span>
            {topicStatus?.can_switch_topic ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                <CheckCircle2 className="w-3 h-3" /> Verified
              </span>
            ) : (
              <span className="text-[10px] font-semibold text-indigo-300 tabular-nums">
                {topicStatus
                  ? `${topicStatus.completed_days}/${topicStatus.total_days} Days`
                  : "In Progress"}
              </span>
            )}
          </div>
          <p className="text-xs font-bold text-white truncate">{profile.topic}</p>
        </div>

        {/* Grouped Nav Links */}
        <nav aria-label="Main navigation" className="space-y-5">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} className="space-y-1">
              <p className="px-3 text-[10px] font-bold tracking-widest text-slate-500 uppercase mb-1.5">
                {section.label}
              </p>
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.view;
                return (
                  <button
                    key={item.view}
                    type="button"
                    onClick={() => handleSelect(item.view)}
                    className={`relative w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? "bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 text-white font-bold shadow-lg shadow-indigo-600/30"
                        : "text-slate-400 hover:text-white hover:bg-white/[0.05] font-medium"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${isActive ? "text-white" : "text-slate-400"}`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.badge && item.badgeTone && (
                      <span
                        className={`px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider rounded-full border shrink-0 ${
                          isActive
                            ? "bg-white/20 text-white border-white/30"
                            : badgeColors[item.badgeTone]
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          {profile.role === "admin" && (
            <div className="pt-2 border-t border-white/10">
              <p className="px-3 text-[10px] font-bold tracking-wider text-rose-400 uppercase mb-1.5">
                ADMINISTRATION
              </p>
              <button
                type="button"
                onClick={() => handleSelect("admin")}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-rose-950/50 text-rose-300 hover:bg-rose-900/60 transition-colors cursor-pointer border border-rose-900/50"
              >
                <ShieldCheck className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Admin Portal</span>
              </button>
            </div>
          )}
        </nav>
      </div>

      {/* Student Profile Footer Card */}
      <div className="p-4 border-t border-white/10 bg-[#05080F]">
        <div className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 text-white flex items-center justify-center font-bold text-xs shrink-0">
              {profile.name ? profile.name.charAt(0).toUpperCase() : "S"}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{profile.name}</p>
              <p className="text-[11px] text-slate-400 truncate">{profile.email || profile.topic}</p>
            </div>
          </div>
          <LevelBadge level={profile.level} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen studio-canvas flex">
      {/* Desktop Fixed Sidebar */}
      {!hideNavigation && (
        <aside className="hidden lg:block shrink-0 w-68">
          <div className="fixed inset-y-0 left-0 w-68 z-30">{sidebarContent}</div>
        </aside>
      )}

      {/* Mobile Drawer */}
      {!hideNavigation && sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="relative z-10 m-3 p-2 h-10 w-10 rounded-xl bg-slate-900 text-white border border-slate-800 flex items-center justify-center cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {!hideNavigation && (
          <header className="sticky top-0 z-20 h-16 glass-card border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-sm font-extrabold text-slate-900 tracking-tight truncate">
                {activeItem?.label ?? "Workspace"}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-[11px] font-bold text-indigo-700 truncate max-w-[240px]">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse" />
                {profile.topic}
              </span>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold tabular-nums">
                <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span>{profile.streakDays}d streak</span>
              </div>

              <div className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold tabular-nums">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>{profile.dailyMinutes}m/day</span>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 p-1.5 pl-2 pr-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-all cursor-pointer shadow-soft"
                >
                  <span className="w-7 h-7 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white flex items-center justify-center font-bold text-xs">
                    {profile.name ? profile.name.charAt(0).toUpperCase() : "S"}
                  </span>
                  <span className="text-xs font-bold text-slate-800 hidden sm:inline max-w-[120px] truncate">
                    {profile.name}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                      profileOpen ? "rotate-180 text-indigo-600" : ""
                    }`}
                  />
                </button>

                {profileOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setProfileOpen(false)} />
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-xl p-3 z-40 space-y-2.5">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {profile.name}
                          </span>
                          <LevelBadge level={profile.level} />
                        </div>
                        {profile.email && (
                          <p className="text-[11px] text-slate-500 truncate">{profile.email}</p>
                        )}
                        <p className="text-[11px] font-semibold text-indigo-700 truncate pt-0.5">
                          {profile.topic}
                        </p>
                      </div>

                      <div className="space-y-1 pt-1 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            onNavigate("project-submission");
                          }}
                          className="w-full flex items-center gap-2.5 py-2 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 rounded-xl transition-colors cursor-pointer"
                        >
                          <FolderGit2 className="w-3.5 h-3.5" />
                          <span>Project Submission Lab</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            onNavigate("settings");
                          }}
                          className="w-full flex items-center gap-2.5 py-2 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                        >
                          <Settings className="w-3.5 h-3.5 text-slate-400" />
                          <span>Learning Settings</span>
                        </button>

                        {onLogout && (
                          <button
                            type="button"
                            onClick={() => {
                              setProfileOpen(false);
                              onLogout();
                            }}
                            className="w-full flex items-center gap-2.5 py-2 px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Sign Out</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>
        )}

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
