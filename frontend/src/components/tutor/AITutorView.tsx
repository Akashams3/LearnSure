import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Bot,
  ClipboardCheck,
  Loader2,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { sendTutorMessage } from "../../services/api";
import type { ChatMessage, StudentProfile, StudyPlan } from "../../types/learning";
import { ConfirmModal } from "../ui/ConfirmModal";
import { LevelBadge } from "../ui/LevelBadge";
import { MarkdownLite } from "../ui/MarkdownLite";

interface AITutorViewProps {
  profile: StudentProfile;
  studyPlan: StudyPlan | null;
  activeModuleTitle: string | null;
  messages: ChatMessage[];
  suggestedQuestions: string[];
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
  onChangeModuleTitle: (title: string | null) => void;
  onAppendExchange: (userMsg: ChatMessage, aiMsg: ChatMessage, newSuggestions: string[]) => void;
  onClearHistory: () => void;
  onOpenQuizForTopic: (moduleTitle?: string) => void;
  onNotify: (type: "success" | "error" | "info", title: string, description?: string) => void;
}

export function AITutorView({
  profile,
  studyPlan,
  activeModuleTitle,
  messages,
  suggestedQuestions,
  pendingPrompt,
  onConsumePendingPrompt,
  onChangeModuleTitle,
  onAppendExchange,
  onClearHistory,
  onOpenQuizForTopic,
  onNotify,
}: AITutorViewProps) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const defaultSuggestions = useMemo(() => {
    const focus = activeModuleTitle || profile.topic;
    return [
      `Explain the core intuition behind ${focus} simply`,
      `Walk me through a practical example of ${focus}`,
      `What common mistakes do ${profile.level} learners make in ${focus}?`,
    ];
  }, [activeModuleTitle, profile.level, profile.topic]);

  const activeSuggestions = suggestedQuestions.length > 0 ? suggestedQuestions : defaultSuggestions;

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  const submitPrompt = useCallback(
    async (promptText: string) => {
      const trimmed = promptText.trim();
      if (!trimmed || sending) return;

      setErrorMsg("");
      setSending(true);
      setInput("");

      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
        timestamp: new Date().toISOString(),
        moduleTitle: activeModuleTitle ?? undefined,
      };

      try {
        const historyPayload = messages.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const data = await sendTutorMessage({
          studentName: profile.name,
          topic: profile.topic,
          goal: profile.goal,
          level: profile.level,
          moduleTitle: activeModuleTitle,
          history: historyPayload,
          message: trimmed,
        });

        const assistantMessage: ChatMessage = {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: data.reply,
          timestamp: new Date().toISOString(),
          moduleTitle: activeModuleTitle ?? undefined,
        };

        onAppendExchange(
          userMessage,
          assistantMessage,
          Array.isArray(data.suggestedQuestions) ? data.suggestedQuestions.slice(0, 3) : []
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not reach AI Tutor.";
        setErrorMsg(msg);
        setInput(trimmed);
        onNotify("error", "AI Tutor error", msg);
      } finally {
        setSending(false);
      }
    },
    [
      activeModuleTitle,
      messages,
      onAppendExchange,
      onNotify,
      profile.goal,
      profile.level,
      profile.name,
      profile.topic,
      sending,
    ]
  );

  useEffect(() => {
    if (pendingPrompt && !sending) {
      const text = pendingPrompt;
      onConsumePendingPrompt?.();
      submitPrompt(text);
    }
  }, [onConsumePendingPrompt, pendingPrompt, sending, submitPrompt]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitPrompt(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitPrompt(input);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] min-h-[560px] bg-white border-x border-b border-t-4 border-slate-200/90 border-t-indigo-600 rounded-3xl overflow-hidden shadow-card">
      {/* Chat Header */}
      <header className="px-5 sm:px-6 py-4 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-indigo-500/25">
            <Bot className="w-5 h-5" aria-hidden="true" />
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-base font-extrabold tracking-tight text-slate-900">AI Tutor</h1>
              <LevelBadge level={profile.level} />
            </div>
            <p className="text-xs text-slate-500 truncate mt-0.5 font-medium">
              Adaptive tutor for <span className="text-indigo-600 font-semibold">{profile.topic}</span>
              {activeModuleTitle ? ` · ${activeModuleTitle}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {studyPlan && studyPlan.modules.length > 0 && (
            <select
              aria-label="Focus study module"
              value={activeModuleTitle || ""}
              onChange={(e) => onChangeModuleTitle(e.target.value || null)}
              className="max-w-[210px] text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer shadow-2xs"
            >
              <option value="">Full Course ({profile.topic})</option>
              {studyPlan.modules.map((m) => (
                <option key={m.day} value={m.title}>
                  Day {m.day}: {m.title}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => onOpenQuizForTopic(activeModuleTitle ?? undefined)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-200/80 rounded-xl transition-all whitespace-nowrap cursor-pointer shadow-2xs"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
            <span>Quiz Me</span>
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-xl transition-all whitespace-nowrap cursor-pointer"
              aria-label="Clear chat history"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      </header>

      {/* Conversation Scroll Area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-5 sm:px-6 py-6 space-y-6 bg-slate-100/60">
        {messages.length === 0 && (
          <div className="max-w-xl mx-auto my-8 bg-white border border-slate-200/80 rounded-3xl p-7 space-y-4 shadow-soft text-center">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-2xs">
              <Sparkles className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Hi {profile.name}, I&apos;m your AI Tutor!
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-md mx-auto mt-1">
                Ask any question, paste a problem you&apos;re stuck on, or request an intuitive analogy
                calibrated to your <span className="font-bold text-slate-800">{profile.level}</span> level.
              </p>
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex ${isUser ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-2 duration-200`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-5 py-4 ${
                  isUser
                    ? "bg-slate-900 text-white shadow-soft rounded-br-xs"
                    : "bg-white border border-slate-200/80 text-slate-900 shadow-soft rounded-bl-xs"
                }`}
              >
                {!isUser && (
                  <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 mb-2 pb-1.5 border-b border-slate-100">
                    <span className="w-5 h-5 rounded-md bg-indigo-100 text-indigo-700 flex items-center justify-center">
                      <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <span>LearnMate AI Tutor</span>
                  </div>
                )}

                {isUser ? (
                  <p className="text-[14px] leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <div className="prose prose-sm max-w-none text-slate-800">
                    <MarkdownLite content={msg.content} />
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex justify-start animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200/80 rounded-2xl rounded-bl-xs px-5 py-3.5 flex items-center gap-3 text-xs sm:text-sm font-medium text-slate-700 shadow-soft">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" aria-hidden="true" />
              <span>Thinking through an explanation...</span>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3 text-xs sm:text-sm text-red-700 shadow-xs">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Suggested Follow-up Questions / Chips */}
      <div className="px-5 sm:px-6 py-2.5 border-t border-slate-100 bg-white/95 backdrop-blur-xs flex items-center gap-2 overflow-x-auto custom-scrollbar shrink-0">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
          Suggested:
        </span>
        {activeSuggestions.map((q) => (
          <button
            key={q}
            type="button"
            disabled={sending}
            onClick={() => submitPrompt(q)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50/80 hover:bg-indigo-100/80 border border-indigo-200/60 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 shadow-2xs hover:shadow-xs"
          >
            <Sparkles className="w-3 h-3 text-indigo-500" />
            <span>{q}</span>
          </button>
        ))}
      </div>

      {/* Fixed Bottom Chat Input */}
      <form
        onSubmit={handleFormSubmit}
        className="p-3 sm:p-4 border-t border-slate-200/80 bg-white flex items-center gap-2.5 shrink-0"
      >
        <div className="relative flex-1">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Ask about ${activeModuleTitle || profile.topic}... (Press Enter ↵ to send)`}
            className="w-full resize-none px-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white max-h-32 transition-all placeholder:text-slate-400 text-slate-900"
          />
        </div>
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 h-[42px] text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 rounded-xl shadow-sm hover:shadow-glow hover:-translate-y-0.5 disabled:opacity-40 disabled:pointer-events-none transition-all shrink-0 cursor-pointer"
          aria-label="Send message"
        >
          {sending ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <>
              <Send className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Send</span>
            </>
          )}
        </button>
      </form>

      <ConfirmModal
        open={confirmClearOpen}
        title="Clear AI Tutor conversation?"
        description="This will remove the current message history from your local workspace. You can start a fresh conversation anytime."
        confirmLabel="Clear History"
        destructive
        onConfirm={() => {
          onClearHistory();
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
