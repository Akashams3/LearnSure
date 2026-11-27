import { useState, useEffect } from "react";
import { Award, CalendarClock, Code2, Plus, Send, Sparkles, X } from "lucide-react";
import type { AdminDistributionStudent } from "../../../services/api";

interface AssignProjectModalProps {
  student: AdminDistributionStudent | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    studentId: string;
    topic: string;
    projectName: string;
    problemStatement: string;
    techStack: string[];
    expectedOutcomes: string[];
    durationDays: number;
  }) => Promise<void>;
}

const SUGGESTED_TECH = [
  "Python",
  "FastAPI",
  "React",
  "TypeScript",
  "MySQL",
  "PostgreSQL",
  "SQLAlchemy",
  "JWT Auth",
  "Tailwind CSS",
  "REST API",
  "Docker",
  "Node.js",
];

export function AssignProjectModal({
  student,
  isOpen,
  onClose,
  onSubmit,
}: AssignProjectModalProps) {
  const [projectName, setProjectName] = useState("");
  const [problemStatement, setProblemStatement] = useState("");
  const [techStack, setTechStack] = useState<string[]>([]);
  const [techInput, setTechInput] = useState("");
  const [outcomesText, setOutcomesText] = useState("");
  const [durationDays, setDurationDays] = useState(7);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!student || !isOpen) return;
    const ap = student.assignedProject;
    if (ap) {
      setProjectName(ap.projectName || "");
      setProblemStatement(ap.problemStatement || "");
      setTechStack(ap.techStack || []);
      setOutcomesText((ap.expectedOutcomes || []).join("\n"));
      setDurationDays(ap.durationDays || 7);
    } else {
      setProjectName(`${student.topic} Capstone Project`);
      setProblemStatement("");
      setTechStack(["Python", "FastAPI"]);
      setOutcomesText(
        "Clean modular codebase & architecture\nWorking REST API / core feature implementation\nAutomated tests or verification script"
      );
      setDurationDays(7);
    }
    setTechInput("");
    setError("");
  }, [student, isOpen]);

  if (!isOpen || !student) return null;

  const addTech = (tech: string) => {
    const clean = tech.trim();
    if (!clean) return;
    if (!techStack.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTechStack([...techStack, clean]);
    }
    setTechInput("");
  };

  const removeTech = (tech: string) => {
    setTechStack(techStack.filter((t) => t !== tech));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!projectName.trim()) return setError("Project Name is required.");
    if (!problemStatement.trim()) return setError("Problem Statement is required.");
    if (techStack.length === 0) return setError("Select at least one required Tech Stack item.");

    const outcomes = outcomesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      await onSubmit({
        studentId: student.studentId,
        topic: student.topic,
        projectName: projectName.trim(),
        problemStatement: problemStatement.trim(),
        techStack,
        expectedOutcomes: outcomes,
        durationDays,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to distribute project.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Dark Executive Modal Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#080D1A] via-[#111B33] to-indigo-950 text-white flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
              <Award className="w-3 h-3" />
              <span>Project Distribution · {student.completedDays}/{student.totalDays} Days</span>
            </div>
            <h3 className="text-lg font-extrabold tracking-tight">
              Distribute Final Project to {student.studentName}
            </h3>
            <p className="text-xs text-slate-300">
              {student.studentEmail} · Track: <strong className="text-cyan-300">{student.topic}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Project Name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Project Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Multi-Tenant Inventory & Billing REST API"
              className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-semibold text-slate-900"
            />
          </div>

          {/* Problem Statement */}
          <div className="space-y-1.5">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Problem Statement <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              placeholder="Describe the real-world problem the student must solve, key workflows, security rules, and architectural expectations..."
              className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          {/* Required Tech Stack */}
          <div className="space-y-2.5 p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200/80">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold uppercase tracking-wider text-indigo-950 flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-indigo-600" />
                <span>Required Tech Stack (Verified by AI)</span>
              </label>
              <span className="text-[11px] font-bold text-indigo-700">
                {techStack.length} selected
              </span>
            </div>

            {/* Selected Chips */}
            {techStack.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {techStack.map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-600 text-white text-xs font-bold shadow-2xs"
                  >
                    {tech}
                    <button
                      type="button"
                      onClick={() => removeTech(tech)}
                      className="hover:text-rose-200 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Add custom tech */}
            <div className="flex gap-2">
              <input
                type="text"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTech(techInput);
                  }
                }}
                placeholder="Type a technology (e.g. Redis, GraphQL, Next.js) & press Add"
                className="flex-1 px-3 py-2 text-xs bg-white border border-indigo-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={() => addTech(techInput)}
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-bold text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-100 rounded-xl cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>

            {/* Quick picks */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {SUGGESTED_TECH.filter(
                (t) => !techStack.some((s) => s.toLowerCase() === t.toLowerCase())
              ).map((tech) => (
                <button
                  key={tech}
                  type="button"
                  onClick={() => addTech(tech)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 text-[11px] font-semibold text-slate-600 hover:text-indigo-700 cursor-pointer transition-colors"
                >
                  + {tech}
                </button>
              ))}
            </div>
          </div>

          {/* Expected Outcomes */}
          <div className="space-y-1.5">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Expected Deliverables &amp; Outcomes (One per line)
            </label>
            <textarea
              rows={3}
              value={outcomesText}
              onChange={(e) => setOutcomesText(e.target.value)}
              className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* 1-Week Duration Picker */}
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CalendarClock className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <p className="text-xs font-extrabold text-amber-950">
                  Submission Window Duration
                </p>
                <p className="text-[11px] text-amber-800">
                  Student must complete and pass within this deadline (default 1 week)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {[
                { days: 7, label: "1 Week (7d)" },
                { days: 10, label: "10 Days" },
                { days: 14, label: "2 Weeks" },
              ].map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => setDurationDays(opt.days)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                    durationDays === opt.days
                      ? "bg-amber-600 border-amber-600 text-white"
                      : "bg-white border-amber-200 text-amber-900 hover:bg-amber-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-extrabold text-white bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 rounded-xl shadow-md hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>Distributing...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{student.assignedProject ? "Update Project Assignment" : "Assign Final Project"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
