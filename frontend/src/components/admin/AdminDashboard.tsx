import { useState, useEffect, useMemo, useCallback } from "react";
import {
  fetchAdminOverview,
  fetchAdminAnalytics,
  fetchAdminStudents,
  fetchTopics,
  fetchAdminLessons,
  fetchAdminStudyPlans,
  deleteAdminStudent,
  createAdminTopic,
  updateAdminTopic,
  deleteAdminTopic,
  createAdminLesson,
  updateAdminLesson,
  deleteAdminLesson,
  updateAdminStudyPlan,
  deleteAdminStudyPlan,
  fetchAdminAssessments,
  fetchAdminProjectSubmissions,
  fetchAdminProjectDistribution,
  assignProjectToStudent,
  type AdminAssessmentItem,
  type AdminAnalyticsData,
  type AdminProjectSubmissionItem,
  type AdminDistributionStudent,
} from "../../services/api";
import { AdminOverviewSkeleton, TableSkeleton } from "../ui/Skeleton";
import { AdminSidebar, type AdminTab } from "./AdminSidebar";
import { AdminHeader } from "./AdminHeader";
import { AdminOverviewTab } from "./tabs/AdminOverviewTab";
import { AdminStudentsTab } from "./tabs/AdminStudentsTab";
import { AdminTopicsTab } from "./tabs/AdminTopicsTab";
import { AdminPlansTab } from "./tabs/AdminPlansTab";
import { AdminAssessmentsTab } from "./tabs/AdminAssessmentsTab";
import { AdminProjectsTab } from "./tabs/AdminProjectsTab";
import { AdminProjectDistributionTab } from "./tabs/AdminProjectDistributionTab";
import { TopicModal } from "./modals/TopicModal";
import { LessonModal, type LessonFormData } from "./modals/LessonModal";
import { PlanEditModal, type PlanEditData } from "./modals/PlanEditModal";
import { AssessmentReviewModal } from "./modals/AssessmentReviewModal";
import { ProjectReportModal } from "./modals/ProjectReportModal";
import { AssignProjectModal } from "./modals/AssignProjectModal";

interface AdminDashboardProps {
  adminName: string;
  adminEmail: string;
  onLogout: () => void;
  onNotify: (type: "success" | "error" | "info", title: string, description?: string) => void;
}

export function AdminDashboard({
  adminName,
  adminEmail,
  onLogout,
  onNotify,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(true);

  const [overview, setOverview] = useState({
    totalStudents: 0,
    totalTopics: 0,
    totalLessons: 0,
    totalQuizzes: 0,
    totalAttempts: 0,
    averageScore: 0,
    totalProjectSubmissions: 0,
    passedProjectSubmissions: 0,
    totalAssignedProjects: 0,
  });
  const [dbAnalytics, setDbAnalytics] = useState<AdminAnalyticsData | null>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [topics, setTopics] = useState<any[]>([]);
  const [lessons, setLessons] = useState<any[]>([]);
  const [studyPlans, setStudyPlans] = useState<any[]>([]);
  const [assessments, setAssessments] = useState<AdminAssessmentItem[]>([]);
  const [projectSubmissions, setProjectSubmissions] = useState<AdminProjectSubmissionItem[]>([]);
  const [distributionStudents, setDistributionStudents] = useState<AdminDistributionStudent[]>([]);

  // Modals State
  const [showTopicModal, setShowTopicModal] = useState(false);
  const [editingTopic, setEditingTopic] = useState<any | null>(null);
  const [showLessonModal, setShowLessonModal] = useState(false);
  const [editingLesson, setEditingLesson] = useState<LessonFormData | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string>("");
  const [showEditPlanModal, setShowEditPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PlanEditData | null>(null);
  const [reviewModalState, setReviewModalState] = useState<{
    isOpen: boolean;
    type: "placement" | "practice";
    id: string;
  } | null>(null);
  const [activeProjectReportId, setActiveProjectReportId] = useState<string | null>(null);
  const [assigningStudent, setAssigningStudent] = useState<AdminDistributionStudent | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, an, st, tp, ls, sp, as, ps, dist] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminAnalytics().catch(() => null),
        fetchAdminStudents(),
        fetchTopics(),
        fetchAdminLessons(),
        fetchAdminStudyPlans(),
        fetchAdminAssessments().catch(() => []),
        fetchAdminProjectSubmissions().catch(() => []),
        fetchAdminProjectDistribution().catch(() => []),
      ]);

      setOverview((prev) => ({ ...prev, ...ov }));
      if (an) setDbAnalytics(an);
      setStudents(st);
      setTopics(tp);
      setLessons(ls);
      setStudyPlans(sp);
      setAssessments(as);
      setProjectSubmissions(ps);
      setDistributionStudents(dist);
    } catch (err: any) {
      onNotify("error", "Failed to load admin data", err.message || "Server connection error");
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const pendingDistributionCount = useMemo(
    () => distributionStudents.filter((s) => s.allDaysCompleted && !s.assignedProject).length,
    [distributionStudents]
  );

  const analyticsData = useMemo(() => {
    const studentList = students.filter((s) => s.role === "student");
    const totalCount = studentList.length || 1;

    const trackMap: Record<string, number> = {};
    studentList.forEach((s) => {
      const t = s.topic || "Computer Science";
      trackMap[t] = (trackMap[t] || 0) + 1;
    });
    const tracks = Object.entries(trackMap).map(([name, count]) => ({
      name,
      count,
      pct: Math.round((count / totalCount) * 100),
    }));

    const levelMap: Record<string, number> = { Beginner: 0, Intermediate: 0, Advanced: 0 };
    studentList.forEach((s) => {
      const lvl = s.level || "Beginner";
      levelMap[lvl] = (levelMap[lvl] || 0) + 1;
    });

    const totalStreak = studentList.reduce((acc, s) => acc + (s.streakDays || 0), 0);
    const avgStreak = studentList.length ? Math.round(totalStreak / studentList.length) : 0;

    const totalMinutes = studentList.reduce((acc, s) => acc + (s.dailyMinutes || 30), 0);
    const avgDailyCommitment = studentList.length ? Math.round(totalMinutes / studentList.length) : 30;

    const totalCompletedModules = studentList.reduce((acc, s) => acc + (s.completedModules || 0), 0);

    return {
      studentList,
      tracks,
      levels: [
        { name: "Beginner", count: levelMap["Beginner"], pct: Math.round((levelMap["Beginner"] / totalCount) * 100), color: "from-sky-500 to-blue-600" },
        { name: "Intermediate", count: levelMap["Intermediate"], pct: Math.round((levelMap["Intermediate"] / totalCount) * 100), color: "from-indigo-500 to-violet-600" },
        { name: "Advanced", count: levelMap["Advanced"], pct: Math.round((levelMap["Advanced"] / totalCount) * 100), color: "from-purple-500 to-pink-600" },
      ],
      avgStreak,
      avgDailyCommitment,
      totalCompletedModules,
    };
  }, [students]);

  const handleDeleteStudent = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete student "${name}"?`)) return;
    try {
      await deleteAdminStudent(id);
      setStudents((prev) => prev.filter((s) => s.id !== id));
      onNotify("success", "Student Deleted", `Student account for ${name} has been removed.`);
      loadData();
    } catch (err: any) {
      onNotify("error", "Action Failed", err.message || "Failed to delete student account.");
    }
  };

  const handleSaveTopic = async (topicData: any) => {
    try {
      if (topicData.id) {
        const updated = await updateAdminTopic(topicData.id, topicData);
        setTopics((prev) => prev.map((t) => (t.id === topicData.id ? updated : t)));
        onNotify("success", "Topic Updated", `Topic "${updated.title}" saved.`);
      } else {
        const created = await createAdminTopic(topicData);
        setTopics((prev) => [...prev, created]);
        onNotify("success", "Topic Created", `Topic "${created.title}" published.`);
      }
      loadData();
    } catch (err: any) {
      onNotify("error", "Action Failed", err.message || "Failed to save topic.");
      throw err;
    }
  };

  const handleDeleteTopic = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete topic "${title}"?`)) return;
    try {
      await deleteAdminTopic(id);
      setTopics((prev) => prev.filter((t) => t.id !== id));
      onNotify("success", "Topic Deleted", `Topic "${title}" was removed.`);
      loadData();
    } catch (err: any) {
      onNotify("error", "Delete Failed", err.message || "Failed to delete topic.");
    }
  };

  const handleSaveLesson = async (formData: LessonFormData) => {
    const takeawaysList = formData.keyTakeaways
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (formData.id) {
        const updated = await updateAdminLesson(formData.id, {
          title: formData.title,
          difficulty: formData.difficulty,
          summary: formData.summary,
          content: formData.content,
          keyTakeaways: takeawaysList,
          topicId: formData.topicId,
        });
        setLessons((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
        onNotify("success", "Lesson Updated", `Lesson "${updated.title}" saved.`);
      } else {
        const created = await createAdminLesson({
          topicId: formData.topicId,
          title: formData.title,
          difficulty: formData.difficulty,
          summary: formData.summary,
          content: formData.content || `# ${formData.title}\n\nLesson content here.`,
          keyTakeaways: takeawaysList,
        });
        setLessons((prev) => [...prev, created]);
        onNotify("success", "Lesson Added", `Lesson "${created.title}" published.`);
      }
      loadData();
    } catch (err: any) {
      onNotify("error", "Operation Failed", err.message || "Failed to save lesson.");
      throw err;
    }
  };

  const handleDeleteLesson = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete lesson "${title}"?`)) return;
    try {
      await deleteAdminLesson(id);
      setLessons((prev) => prev.filter((l) => l.id !== id));
      onNotify("success", "Lesson Deleted", `Lesson "${title}" removed.`);
      loadData();
    } catch (err: any) {
      onNotify("error", "Delete Failed", err.message || "Failed to delete lesson.");
    }
  };

  const handleUpdateStudyPlan = async (planId: string, updatedData: any) => {
    try {
      const updated = await updateAdminStudyPlan(planId, updatedData);
      setStudyPlans((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      onNotify("success", "Plan Updated", `Study plan "${updated.planTitle}" updated.`);
      loadData();
    } catch (err: any) {
      onNotify("error", "Update Failed", err.message || "Failed to update study plan.");
      throw err;
    }
  };

  const handleDeletePlan = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete study plan "${title}"?`)) return;
    try {
      await deleteAdminStudyPlan(id);
      setStudyPlans((prev) => prev.filter((p) => p.id !== id));
      onNotify("success", "Plan Deleted", `Study plan "${title}" was removed.`);
      loadData();
    } catch (err: any) {
      onNotify("error", "Delete Failed", err.message || "Failed to delete study plan.");
    }
  };

  const handleAssignProject = async (payload: {
    studentId: string;
    topic: string;
    projectName: string;
    problemStatement: string;
    techStack: string[];
    expectedOutcomes: string[];
    durationDays: number;
  }) => {
    await assignProjectToStudent(payload);
    onNotify(
      "success",
      "Final Project Distributed",
      `"${payload.projectName}" assigned with ${payload.durationDays}-day deadline.`
    );
    await loadData();
  };

  return (
    <div className="min-h-screen studio-canvas flex flex-col md:flex-row">
      <AdminSidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        studentCount={students.length}
        topicCount={topics.length}
        planCount={studyPlans.length}
        assessmentCount={assessments.length}
        projectCount={projectSubmissions.length}
        pendingDistributionCount={pendingDistributionCount}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <AdminHeader
          activeTab={activeTab}
          studentCount={students.length}
          topicCount={topics.length}
          lessonCount={overview.totalLessons}
          planCount={studyPlans.length}
          projectCount={projectSubmissions.length}
          pendingDistributionCount={pendingDistributionCount}
          loading={loading}
          onRefresh={loadData}
          adminName={adminName}
          adminEmail={adminEmail}
          onLogout={onLogout}
          onCreateTopic={() => {
            setEditingTopic(null);
            setShowTopicModal(true);
          }}
          onPublishLesson={() => {
            setEditingLesson(null);
            setSelectedTopicId(topics[0]?.id || "");
            setShowLessonModal(true);
          }}
        />

        <main className="p-6 sm:p-8 space-y-6 max-w-7xl w-full mx-auto">
          {loading ? (
            activeTab === "overview" ? (
              <AdminOverviewSkeleton />
            ) : (
              <TableSkeleton rows={6} cols={5} />
            )
          ) : (
            <>
              {activeTab === "overview" && (
                <AdminOverviewTab
                  overview={overview}
                  dbAnalytics={dbAnalytics}
                  analyticsData={analyticsData}
                  pendingDistributionCount={pendingDistributionCount}
                  onGoToDistribution={() => setActiveTab("distribution")}
                  onGoToProjects={() => setActiveTab("projects")}
                />
              )}

              {activeTab === "students" && (
                <AdminStudentsTab
                  students={students}
                  onDeleteStudent={handleDeleteStudent}
                />
              )}

              {activeTab === "topics" && (
                <AdminTopicsTab
                  topics={topics}
                  lessons={lessons}
                  onDeleteTopic={handleDeleteTopic}
                  onEditTopic={(topic) => {
                    setEditingTopic(topic);
                    setShowTopicModal(true);
                  }}
                  onAddLessonToTopic={(topicId) => {
                    setSelectedTopicId(topicId);
                    setEditingLesson(null);
                    setShowLessonModal(true);
                  }}
                  onEditLesson={(lesson) => {
                    setEditingLesson({
                      id: lesson.id,
                      topicId: lesson.topicId || lesson.topic_id,
                      title: lesson.title,
                      difficulty: lesson.difficulty || "Beginner",
                      summary: lesson.summary || "",
                      content: lesson.content || "",
                      keyTakeaways: Array.isArray(lesson.keyTakeaways)
                        ? lesson.keyTakeaways.join("\n")
                        : lesson.keyTakeaways || "",
                    });
                    setShowLessonModal(true);
                  }}
                  onDeleteLesson={handleDeleteLesson}
                />
              )}

              {activeTab === "study-plans" && (
                <AdminPlansTab
                  studyPlans={studyPlans}
                  onEditPlan={(plan) => {
                    setEditingPlan({
                      id: plan.id,
                      studentName: plan.studentName,
                      planTitle: plan.planTitle,
                      topic: plan.topic,
                      summary: plan.summary,
                      modules: (plan.modules || []).map((m: any) => ({
                        id: m.id,
                        day: m.day,
                        title: m.title,
                        description: m.description,
                        estimatedMinutes: m.estimatedMinutes || 30,
                        difficulty: m.difficulty,
                        practiceGoal: m.practiceGoal,
                        completed: m.completed,
                      })),
                    });
                    setShowEditPlanModal(true);
                  }}
                  onDeletePlan={handleDeletePlan}
                />
              )}

              {activeTab === "distribution" && (
                <AdminProjectDistributionTab
                  students={distributionStudents}
                  loading={loading}
                  onAssignProject={(student) => setAssigningStudent(student)}
                />
              )}

              {activeTab === "projects" && (
                <AdminProjectsTab
                  submissions={projectSubmissions}
                  loading={loading}
                  onViewReport={(id) => setActiveProjectReportId(id)}
                />
              )}

              {activeTab === "assessments" && (
                <AdminAssessmentsTab
                  assessments={assessments}
                  loading={loading}
                  onReviewAssessment={(type, id) => {
                    setReviewModalState({ isOpen: true, type, id });
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modals */}
      <TopicModal
        isOpen={showTopicModal}
        initialData={editingTopic}
        onClose={() => {
          setShowTopicModal(false);
          setEditingTopic(null);
        }}
        onSubmit={handleSaveTopic}
      />

      <LessonModal
        isOpen={showLessonModal}
        isEditMode={Boolean(editingLesson)}
        initialData={editingLesson}
        topics={topics}
        defaultTopicId={selectedTopicId}
        onClose={() => {
          setShowLessonModal(false);
          setEditingLesson(null);
        }}
        onSubmit={handleSaveLesson}
      />

      <PlanEditModal
        isOpen={showEditPlanModal}
        plan={editingPlan}
        onClose={() => {
          setShowEditPlanModal(false);
          setEditingPlan(null);
        }}
        onSubmit={handleUpdateStudyPlan}
      />

      {reviewModalState?.isOpen && (
        <AssessmentReviewModal
          assessmentType={reviewModalState.type}
          assessmentId={reviewModalState.id}
          onClose={() => setReviewModalState(null)}
        />
      )}

      {activeProjectReportId && (
        <ProjectReportModal
          submissionId={activeProjectReportId}
          onClose={() => setActiveProjectReportId(null)}
        />
      )}

      <AssignProjectModal
        student={assigningStudent}
        isOpen={Boolean(assigningStudent)}
        onClose={() => setAssigningStudent(null)}
        onSubmit={handleAssignProject}
      />
    </div>
  );
}
