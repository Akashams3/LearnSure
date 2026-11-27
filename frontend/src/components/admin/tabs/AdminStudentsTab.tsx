import { useState, useMemo, useEffect } from "react";
import { Search, Trash2, Flame, Users } from "lucide-react";
import { Pagination } from "../../ui/Pagination";

interface AdminStudentsTabProps {
  students: any[];
  onDeleteStudent: (id: string, name: string) => void;
}

export function AdminStudentsTab({ students, onDeleteStudent }: AdminStudentsTabProps) {
  const [searchStudent, setSearchStudent] = useState("");
  const [filterStudentLevel, setFilterStudentLevel] = useState<string>("all");
  const [filterStudentRole, setFilterStudentRole] = useState<string>("all");
  const [studentPage, setStudentPage] = useState(1);
  const studentsPerPage = 8;

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const q = searchStudent.toLowerCase().trim();
      const matchesSearch =
        !q ||
        s.name?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q) ||
        s.topic?.toLowerCase().includes(q);
      const matchesLevel =
        filterStudentLevel === "all" ||
        (s.level || "Beginner").toLowerCase() === filterStudentLevel.toLowerCase();
      const matchesRole =
        filterStudentRole === "all" ||
        (s.role || "student").toLowerCase() === filterStudentRole.toLowerCase();
      return matchesSearch && matchesLevel && matchesRole;
    });
  }, [students, searchStudent, filterStudentLevel, filterStudentRole]);

  const totalStudentPages = Math.ceil(filteredStudents.length / studentsPerPage) || 1;

  const paginatedStudents = useMemo(() => {
    const start = (studentPage - 1) * studentsPerPage;
    return filteredStudents.slice(start, start + studentsPerPage);
  }, [filteredStudents, studentPage, studentsPerPage]);

  useEffect(() => {
    setStudentPage(1);
  }, [searchStudent, filterStudentLevel, filterStudentRole]);

  return (
    <div className="space-y-5">
      {/* Search & Filter Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-soft flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-2xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              placeholder="Search students by name, email, or track..."
              value={searchStudent}
              onChange={(e) => setSearchStudent(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <select
            value={filterStudentLevel}
            onChange={(e) => setFilterStudentLevel(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 cursor-pointer"
          >
            <option value="all">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            value={filterStudentRole}
            onChange={(e) => setFilterStudentRole(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 cursor-pointer"
          >
            <option value="all">All Roles</option>
            <option value="student">Students</option>
            <option value="admin">Administrators</option>
          </select>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-700 self-start md:self-center shrink-0">
          <Users className="w-3.5 h-3.5" />
          {filteredStudents.length} Accounts
        </span>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B1120] text-slate-200 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-4">Student</th>
                <th className="px-4 py-4">Active Track</th>
                <th className="px-4 py-4">Skill Level</th>
                <th className="px-4 py-4">Modules Done</th>
                <th className="px-4 py-4">Streak</th>
                <th className="px-4 py-4">Quizzes</th>
                <th className="px-4 py-4">Role</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-500">
                    No students found matching your filters.
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                          {s.name ? s.name.charAt(0).toUpperCase() : "S"}
                        </span>
                        <div>
                          <p className="font-extrabold text-slate-900">{s.name}</p>
                          <p className="text-[11px] text-slate-500">{s.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 font-semibold text-slate-800">
                      {s.topic || "Computer Science"}
                    </td>
                    <td className="px-4 py-4">
                      <span className="px-2.5 py-0.5 text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full">
                        {s.level || "Beginner"}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-bold text-slate-800 tabular-nums">
                      {s.completedModules || 0} days
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-700 tabular-nums">
                        <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        {s.streakDays}d
                      </span>
                    </td>
                    <td className="px-4 py-4 font-semibold text-slate-600 tabular-nums">
                      {s.quizzesCount || 0}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`px-2.5 py-0.5 text-[10px] font-extrabold uppercase rounded-full ${
                          s.role === "admin"
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {s.role || "student"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {s.role !== "admin" && (
                        <button
                          type="button"
                          onClick={() => onDeleteStudent(s.id, s.name)}
                          className="p-2 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                          title="Delete student"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={studentPage}
          totalPages={totalStudentPages}
          onPageChange={setStudentPage}
          totalItems={filteredStudents.length}
          itemsPerPage={studentsPerPage}
          itemName="students"
        />
      </div>
    </div>
  );
}
