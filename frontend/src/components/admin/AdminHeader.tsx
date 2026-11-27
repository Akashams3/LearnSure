import { useState } from "react";
import {
  ChevronDown,
  FileText,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import type { AdminTab } from "./AdminSidebar";

interface AdminHeaderProps {
  activeTab: AdminTab;
  studentCount: number;
  topicCount: number;
  lessonCount: number;
  planCount: number;
  projectCount?: number;
  pendingDistributionCount?: number;
  loading: boolean;
  onRefresh: () => void;
  adminName: string;
  adminEmail: string;
  onLogout: () => void;
  onCreateTopic: () => void;
  onPublishLesson: () => void;
}

export function AdminHeader({
  activeTab,
  studentCount,
  topicCount,
  lessonCount,
  planCount,
  projectCount = 0,
  pendingDistributionCount = 0,
  loading,
  onRefresh,
  adminName,
  adminEmail,
  onLogout,
  onCreateTopic,
  onPublishLesson,
}: AdminHeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-10 glass-card border-b border-slate-200/80 px-6 py-4 flex items-center justify-between gap-4">
      <div>
        <h1 className="text-base sm:text-xl font-extrabold text-slate-900 tracking-tight">
          {activeTab === "overview" && "Platform Analytics & Performance"}
          {activeTab === "students" && "Registered Student Directory"}
          {activeTab === "topics" && "Database Topics & Lessons"}
          {activeTab === "study-plans" && "Student Study Plans & Milestones"}
          {activeTab === "distribution" && "7-Day Final Project Distribution"}
          {activeTab === "projects" && "Student Project Verification Reports"}
          {activeTab === "assessments" && "Assessment & Interview Reviews"}
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          {activeTab === "overview" &&
            "Real-time enrollment, learning velocity, capstone distribution, and AI evaluation telemetry"}
          {activeTab === "students" && `Managing ${studentCount} registered accounts in MySQL`}
          {activeTab === "topics" &&
            `${topicCount} database curriculum tracks and ${lessonCount} published lessons`}
          {activeTab === "study-plans" &&
            `Monitoring ${planCount} active student study roadmaps`}
          {activeTab === "distribution" &&
            `${pendingDistributionCount} student(s) completed all study days and await Final Project assignment`}
          {activeTab === "projects" &&
            `Inspecting ${projectCount} student code submissions, tech stack proofs, and alignment scores`}
          {activeTab === "assessments" &&
            "Question-by-question audit breakdown of placement checks and practice quizzes"}
        </p>
      </div>

      <div className="flex items-center gap-3">
        {activeTab === "topics" && (
          <>
            <button
              type="button"
              onClick={onCreateTopic}
              className="inline-flex items-center gap-1.5 py-2 px-4 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-cyan-600 hover:opacity-95 rounded-xl transition-all cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Topic</span>
            </button>
            <button
              type="button"
              onClick={onPublishLesson}
              className="inline-flex items-center gap-1.5 py-2 px-3.5 text-xs font-bold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Publish Lesson</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="p-2.5 text-slate-600 hover:text-slate-900 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer shadow-2xs"
          title="Refresh Data"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2.5 p-1.5 pl-2.5 pr-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer shadow-soft"
          >
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-600 to-red-600 text-white flex items-center justify-center font-bold text-xs">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div className="text-left hidden sm:block">
              <p className="text-xs font-extrabold text-slate-900 leading-tight">{adminName}</p>
              <p className="text-[10px] text-slate-500 font-semibold">Administrator</p>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                profileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {profileOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setProfileOpen(false)} />
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-xl p-3.5 z-40 space-y-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 truncate">{adminName}</span>
                    <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase bg-rose-50 text-rose-700 border border-rose-200 rounded">
                      ADMIN
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate">{adminEmail}</p>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
