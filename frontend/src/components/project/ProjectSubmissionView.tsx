import { useState, useRef, useEffect } from "react";
import {
  Upload,
  FileArchive,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Award,
  Code2,
  Check,
  CalendarClock,
  ShieldCheck,
  Sparkles,
  FileSearch,
  Brain,
  Clock,
} from "lucide-react";
import { submitProject, fetchProjectSubmission } from "../../services/api";
import type {
  AssignedProjectDetail,
  InterviewQuestionPrompt,
  InterviewQAItem,
} from "../../types/learning";

export interface ProjectSubmissionResult {
  id?: string;
  is_final?: boolean;
  passed?: boolean;
  alignment_score?: number;
  interview_status?: "processing" | "pending" | "expired" | "completed" | "failed" | string;
  interview_score?: number;
  proctoring_violations?: number;
  questions_generated_at?: string | null;
  interview_available_until?: string | null;
  interview_seconds_remaining?: number;
  analysis_error?: string | null;
  within_deadline?: boolean;
  assigned_tech_stack?: string[];
  project_title: string;
  project_summary: Record<string, unknown>;
  interview_questions?: InterviewQuestionPrompt[];
  interview_qa?: InterviewQAItem[];
  suggested_skills: Array<{
    skill_id: string;
    skill_name: string;
    confidence: number;
    rationale: string;
    proof_examples: string[];
  }>;
  evaluation_report?: {
    skills: Array<{
      skill_name: string;
      proof_examples: string[];
      questions: Array<{
        id?: string;
        question_text: string;
        question_focus: string;
        file_reference?: string | null;
        line_reference?: string | null;
        code_snippet?: string | null;
        expected_key_points: string[];
        reference_answer?: string | null;
      }>;
    }>;
    summary: {
      overall_alignment: string;
      alignment_score: number;
      narrative: string;
      outcome_evaluation: Array<{
        stated_outcome: string;
        status: string;
        evidence: string | null;
        gap: string | null;
      }>;
      strengths: string[];
      gaps: string[];
    };
    metadata: {
      files_analyzed: number;
      extraction_time_ms: number;
      model_tokens_used: number;
    };
  } | null;
  project_statistics: Record<string, number>;
  processing_time_ms: number;
}

interface ProjectSubmissionViewProps {
  topic: string;
  isFinal?: boolean;
  assignedProject?: AssignedProjectDetail | null;
  adminProject?: {
    title: string;
    description: string;
    outcomes: string[];
  };
  onResult: (result: ProjectSubmissionResult) => void;
  onCancel: () => void;
}

const PASS_THRESHOLD = 0.6;

export function ProjectSubmissionView({
  topic,
  isFinal = false,
  assignedProject,
  adminProject,
  onResult,
  onCancel,
}: ProjectSubmissionViewProps) {
  const effectiveTitle = isFinal
    ? assignedProject?.project_name || adminProject?.title || ""
    : "";
  const effectiveDescription = isFinal
    ? assignedProject?.problem_statement || adminProject?.description || ""
    : "";
  const effectiveOutcomes = isFinal
    ? assignedProject?.expected_outcomes?.length
      ? assignedProject.expected_outcomes
      : adminProject?.outcomes || []
    : [];

  const [zipFile, setZipFile] = useState<File | null>(null);
  const [title, setTitle] = useState(effectiveTitle);
  const [description, setDescription] = useState(
    isFinal ? "" : effectiveDescription
  );
  const [outcomes, setOutcomes] = useState(effectiveOutcomes.join("\n"));
  const [loading, setLoading] = useState(false);
  const [processingSubmissionId, setProcessingSubmissionId] = useState<string | null>(null);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!loading) {
      setAnalysisStep(0);
      return;
    }
    const timers = [
      window.setTimeout(() => setAnalysisStep(1), 2500),
      window.setTimeout(() => setAnalysisStep(2), 6500),
      window.setTimeout(() => setAnalysisStep(3), 12000),
    ];
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [loading]);

  // Poll background extraction until interview questions are generated; safe if user leaves page
  useEffect(() => {
    if (!processingSubmissionId) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const detail: ProjectSubmissionResult = await fetchProjectSubmission(processingSubmissionId);
        if (cancelled) return;
        if (detail.interview_status === "failed") {
          setProcessingSubmissionId(null);
          setLoading(false);
          setError(detail.analysis_error || "Background extraction failed. Please check your ZIP archive.");
          return;
        }
        if (detail.interview_status && detail.interview_status !== "processing") {
          setProcessingSubmissionId(null);
          setLoading(false);
          onResult(detail);
        }
      } catch {
        // Keep polling on transient network hiccups
      }
    };
    const interval = window.setInterval(() => {
      void poll();
    }, 2500);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [processingSubmissionId, onResult]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.name.toLowerCase().endsWith(".zip")) {
      setZipFile(file);
      setError("");
    } else {
      setError("Please drop a .zip archive.");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.name.toLowerCase().endsWith(".zip")) {
      setZipFile(file);
      setError("");
    } else {
      setError("Please select a .zip archive.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zipFile) return setError("Please upload your project ZIP file.");
    if (!title.trim()) return setError("Project title is required.");
    if (!outcomes.trim()) return setError("Please describe at least one project outcome.");

    setLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("project_title", title.trim());
      formData.append("project_description", description.trim());
      outcomes
        .split("\n")
        .map((o) => o.trim())
        .filter(Boolean)
        .forEach((o) => formData.append("project_outcomes", o));
      formData.append("is_final", isFinal ? "true" : "false");
      formData.append("zip_file", zipFile);

      const data: ProjectSubmissionResult = await submitProject(formData);
      data.is_final = data.is_final ?? isFinal;
      if (data.interview_status === "processing" && data.id) {
        setProcessingSubmissionId(data.id);
        return;
      }
      if (data.interview_status !== "pending" && data.evaluation_report) {
        const score = data.evaluation_report.summary?.alignment_score ?? data.alignment_score ?? 0;
        data.passed = data.passed ?? score >= PASS_THRESHOLD;
        data.alignment_score = score;
      }
      setLoading(false);
      onResult(data);
    } catch (err: unknown) {
      setLoading(false);
      setError(err instanceof Error ? err.message : "Submission failed. Please try again.");
    }
  };

  const analysisStages = [
    {
      icon: FileArchive,
      title: "Extracting ZIP Archive",
      desc: "Unpacking files & scanning source structure",
    },
    {
      icon: FileSearch,
      title: "Inspecting Codebase Lines",
      desc: "Ranking architecture files & mapping exact line ranges",
    },
    {
      icon: Code2,
      title: "Checking Outcome & Stack Alignment",
      desc: "Verifying deliverables, modules, and required technologies",
    },
    {
      icon: Brain,
      title: "Generating Defense Questions",
      desc: "Preparing 2 targeted questions per skill & reference answers",
    },
  ];

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-8 animate-in fade-in duration-200">
        <div className="rounded-3xl bg-gradient-to-br from-[#080D1A] via-[#111B33] to-indigo-950 text-white border border-indigo-500/30 p-8 sm:p-10 shadow-2xl space-y-8">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <Loader2 className="w-8 h-8 animate-spin text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-[11px] font-extrabold text-cyan-300 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                Stage 1 · Background Extraction &amp; Question Prep
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight">
                Extracting &amp; Analyzing Your Codebase…
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto leading-relaxed">
                This runs safely on the server.{" "}
                <strong className="text-white">You can leave this page anytime without interrupting extraction.</strong>{" "}
                Once questions finish generating, your proctored interview remains available for{" "}
                <strong className="text-cyan-300">24 hours (1 day)</strong>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {analysisStages.map((st, idx) => {
              const Icon = st.icon;
              const isDone = idx < analysisStep;
              const isCurrent = idx === analysisStep;
              return (
                <div
                  key={st.title}
                  className={`p-4 rounded-2xl border transition-all flex items-start gap-3 ${
                    isCurrent
                      ? "bg-indigo-500/20 border-cyan-400/50 shadow-md"
                      : isDone
                      ? "bg-emerald-500/15 border-emerald-400/35"
                      : "bg-white/[0.04] border-white/10 opacity-60"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isDone
                        ? "bg-emerald-500 text-white"
                        : isCurrent
                        ? "bg-cyan-500 text-slate-950"
                        : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : isCurrent ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-white">{st.title}</p>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{st.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-white/10">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              Interview stays open 24h after generation
            </span>
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white cursor-pointer"
            >
              <span>Leave Page &amp; Continue in Background</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Banner */}
      <div
        className={`rounded-3xl p-6 sm:p-7 text-white shadow-xl relative overflow-hidden ${
          isFinal
            ? "bg-gradient-to-br from-[#080D1A] via-[#151D36] to-amber-950/90 border border-amber-500/30"
            : "bg-gradient-to-br from-[#080D1A] via-[#111B33] to-cyan-950 border border-indigo-500/30"
        }`}
      >
        <div className="flex items-start gap-4 relative z-10">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${
              isFinal
                ? "bg-gradient-to-br from-amber-500 to-orange-600"
                : "bg-gradient-to-br from-indigo-500 to-cyan-500"
            }`}
          >
            {isFinal ? <Award className="w-6 h-6" /> : <Code2 className="w-6 h-6" />}
          </div>
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                  isFinal
                    ? "bg-amber-500/20 text-amber-300 border border-amber-400/30"
                    : "bg-cyan-500/20 text-cyan-300 border border-cyan-400/30"
                }`}
              >
                {isFinal ? "Admin Final Capstone Project" : "Practice Project Lab · Unlimited"}
              </span>
              {isFinal && assignedProject && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 text-amber-200 text-[10px] font-bold">
                  <CalendarClock className="w-3 h-3" />
                  {assignedProject.days_remaining}d {assignedProject.hours_remaining}h left
                </span>
              )}
            </div>
            <h2 className="text-xl font-extrabold tracking-tight">
              {isFinal ? (assignedProject?.project_name || `Verify Final Capstone for ${topic}`) : "Submit Practice Project"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {isFinal
                ? "Our AI will verify that your ZIP implements the Admin's Problem Statement and Required Tech Stack."
                : "Upload any project ZIP to get instant AI code verification, detected skills, gap analysis, and interview prep questions."}
            </p>
          </div>
        </div>
      </div>

      {/* Admin Problem Statement & Tech Stack Spec */}
      {isFinal && assignedProject && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-5 space-y-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
              Admin-Assigned Problem Statement
            </p>
            <p className="text-xs sm:text-sm text-amber-950 mt-1 leading-relaxed">
              {assignedProject.problem_statement}
            </p>
          </div>

          {assignedProject.tech_stack && assignedProject.tech_stack.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-amber-200/70">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
                Required Tech Stack (AI Checked)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {assignedProject.tech_stack.map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-bold text-amber-900"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}

          {effectiveOutcomes.length > 0 && (
            <div className="pt-2 border-t border-amber-200/70 space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
                Required Outcomes
              </p>
              <ul className="grid sm:grid-cols-2 gap-1.5">
                {effectiveOutcomes.map((o, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 text-xs text-amber-950 font-medium">
                    <Check className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{o}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Form Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-card space-y-5"
      >
        <div
          className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
            dragOver
              ? "border-indigo-500 bg-indigo-50"
              : zipFile
              ? "border-emerald-400 bg-emerald-50/70"
              : "border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30"
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".zip"
            className="hidden"
            onChange={handleFileChange}
          />
          {zipFile ? (
            <div className="flex items-center justify-center gap-3">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0" />
              <div className="text-left">
                <p className="text-sm font-bold text-emerald-800">{zipFile.name}</p>
                <p className="text-xs text-slate-500">
                  {(zipFile.size / 1024).toFixed(1)} KB · Ready for AI code inspection
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setZipFile(null);
                }}
                className="ml-auto p-1.5 rounded-lg hover:bg-emerald-100 text-emerald-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
                <Upload className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">
                Drop your project .zip here, or click to browse
              </p>
              <p className="text-xs text-slate-500">
                Include your source files &amp; package/requirements files · .zip only
              </p>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Project Title <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            readOnly={Boolean(isFinal && assignedProject)}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`e.g. ${topic} Application`}
            className={`w-full px-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
              isFinal && assignedProject ? "bg-slate-100 text-slate-700 font-semibold" : "bg-slate-50 focus:bg-white"
            }`}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Implementation Notes <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe how you implemented the solution, endpoints, database schema, and how to run tests..."
            className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Stated Outcomes &amp; Tech Claims (One per line) <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={4}
            value={outcomes}
            onChange={(e) => setOutcomes(e.target.value)}
            placeholder={"JWT Authentication\nREST API with validation\nSQLAlchemy Database CRUD"}
            className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
          />
        </div>

        <div className="flex items-start gap-3 p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/80">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-slate-900">
              AI Deep Code Verification + Fullscreen Proctored Defense
            </p>
            <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
              Every verified skill generates 2 targeted questions (1 conceptual + 1 referencing exact
              files and line numbers from your ZIP). You will defend your implementation in fullscreen
              proctoring before your combined report unlocks.
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Back to Project Hub
          </button>
          <button
            type="submit"
            disabled={loading || !zipFile}
            className={`inline-flex items-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-bold text-white rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50 ${
              isFinal
                ? "bg-gradient-to-r from-amber-600 to-orange-600"
                : "bg-gradient-to-r from-indigo-600 to-cyan-600"
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying Code &amp; Tech Stack…</span>
              </>
            ) : (
              <>
                <FileArchive className="w-4 h-4" />
                <span>{isFinal ? "Verify Final Capstone" : "Analyze Practice Project"}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
