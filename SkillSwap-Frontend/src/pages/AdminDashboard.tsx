import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../services/api";
import { useAuth } from "../context/useAuth";

type Student = { _id: string; fullName: string; email: string; department?: string; university?: string; createdAt: string };
type Skill = { _id: string; skillName: string; category?: string; skillLevel?: string; studentId?: { fullName?: string; email?: string } };
type Request = { _id: string; requestedSkill: string; status: string; createdAt: string; senderId?: { fullName?: string }; receiverId?: { fullName?: string } };
type Activity = { _id: string; skill?: string; status?: string; createdAt: string; studentId?: { fullName?: string }; otherStudentId?: { fullName?: string } };
type AdminActivity = { _id: string; action: string; summary: string; createdAt: string; adminId?: { fullName?: string } };
type Stats = { students: number; skills: number; requests: number; sessions: number; reviews: number };
type Report = { _id: string; reason: string; details?: string; status: string; createdAt: string; reporterId?: { fullName?: string }; reportedId?: { fullName?: string } };
type Ticket = { _id: string; type: string; name: string; email: string; subject: string; message: string; status: string };
type Tab = "students" | "skills" | "requests" | "reports" | "support" | "activity";

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [recentSkills, setRecentSkills] = useState<Skill[]>([]);
  const [recentRequests, setRecentRequests] = useState<Request[]>([]);
  const [recentSessions, setRecentSessions] = useState<Activity[]>([]);
  const [adminActivities, setAdminActivities] = useState<AdminActivity[]>([]);
  const [query, setQuery] = useState("");
  const [skillQuery, setSkillQuery] = useState("");
  const [tab, setTab] = useState<Tab>("students");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    const { data } = await api.get("/admin/dashboard");
    setStats(data.stats);
    setRecentSkills(data.recentSkills || []);
    setRecentRequests(data.recentRequests || []);
    setRecentSessions(data.recentSessions || []);
    setAdminActivities(data.adminActivities || []);
  };
  const loadStudents = async (q = "") => {
    const { data } = await api.get("/admin/students", { params: { q } });
    setStudents(data.students);
  };
  const loadSkills = async (q = "") => {
    const { data } = await api.get("/admin/skills", { params: { q } });
    setSkills(data.skills);
  };
  const loadRequests = async () => {
    const { data } = await api.get("/admin/requests");
    setRequests(data.requests);
  };
  const loadReports = async () => {
    const { data } = await api.get("/admin/reports");
    setReports(data.reports);
  };
  const loadTickets = async () => {
    const { data } = await api.get("/admin/tickets");
    setTickets(data.tickets);
  };
  const load = async () => {
    setLoading(true); setError("");
    try { await Promise.all([loadDashboard(), loadStudents(), loadSkills(), loadRequests(), loadReports(), loadTickets()]); }
    catch (e) { setError(getErrorMessage(e, "Unable to load admin data.")); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (user?.role === "admin") void load(); }, [user]);

  const removeStudent = async (id: string) => {
    if (!window.confirm("Delete this student and all related skills, requests, sessions, reviews and messages?")) return;
    try { await api.delete(`/admin/students/${id}`); await load(); }
    catch (e) { setError(getErrorMessage(e)); }
  };
  const removeRequest = async (id: string) => {
    if (!window.confirm("Remove this skill request from the platform?")) return;
    try { await api.delete(`/admin/requests/${id}`); await Promise.all([loadRequests(), loadDashboard()]); }
    catch (e) { setError(getErrorMessage(e)); }
  };
  const removeSkill = async (id: string) => {
    if (!window.confirm("Remove this skill from the platform?")) return;
    try { await api.delete(`/admin/skills/${id}`); await Promise.all([loadSkills(skillQuery), loadDashboard()]); }
    catch (e) { setError(getErrorMessage(e)); }
  };

  const updateReport = async (id: string, status: string) => {
    try { await api.put(`/admin/reports/${id}`, { status }); await Promise.all([loadReports(), loadDashboard()]); }
    catch (e) { setError(getErrorMessage(e)); }
  };

  const closeTicket = async (id: string) => {
    try { await api.put(`/admin/tickets/${id}`); await loadTickets(); }
    catch (e) { setError(getErrorMessage(e)); }
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: "students", label: "Students" }, { id: "skills", label: "Skills" },
    { id: "requests", label: "Requests" }, { id: "reports", label: "Reports" }, { id: "support", label: "Support" }, { id: "activity", label: "Recent Activity" },
  ];

  return <div className="min-h-screen bg-[#F7F0E8]">
    <header className="border-b border-[#EADDE0] bg-white"><nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
      <Link to="/admin" className="text-xl font-bold text-[#762C42]">♧ SkillSwap <span className="text-sm text-gray-500">Admin</span></Link>
      <div className="flex items-center gap-4 text-sm"><span>{user?.fullName}</span><button onClick={() => { logout(); navigate("/login"); }} className="rounded-lg border border-[#762C42] px-4 py-2 font-semibold text-[#762C42]">Logout</button></div>
    </nav></header>
    <main className="mx-auto max-w-7xl px-5 py-10">
      <p className="text-sm font-bold uppercase tracking-widest text-[#B76E79]">Administration</p>
      <h1 className="mt-2 text-3xl font-bold text-[#33252B]">Platform Overview</h1>
      <p className="mt-2 text-gray-500">Review platform statistics and manage student accounts, skills and requests.</p>
      {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
      {loading ? <p className="mt-8">Loading admin data...</p> : <>
        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Object.entries(stats || {}).map(([key, value]) => <div key={key} className="rounded-2xl border border-[#EADDE0] bg-white p-5 shadow-sm"><p className="text-sm capitalize text-gray-500">{key}</p><p className="mt-2 text-3xl font-bold text-[#762C42]">{value}</p></div>)}
        </section>
        <div className="mt-8 flex flex-wrap gap-2 border-b border-[#EADDE0] pb-3">{tabs.map(item => <button key={item.id} onClick={() => setTab(item.id)} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === item.id ? "bg-[#762C42] text-white" : "bg-white text-[#59434A]"}`}>{item.label}</button>)}</div>

        {tab === "students" && <section className="mt-5 rounded-2xl border border-[#EADDE0] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-xl font-bold">Student Accounts</h2><p className="mt-1 text-sm text-gray-500">Search and manage student accounts.</p></div>
            <form onSubmit={e => { e.preventDefault(); void loadStudents(query); }} className="flex gap-2"><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name or email" className="min-w-0 rounded-lg border px-3 py-2 text-sm"/><button className="rounded-lg bg-[#762C42] px-4 py-2 text-sm font-semibold text-white">Search</button></form></div>
          <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-[#F7F0E8] text-[#59434A]"><tr><th className="p-3">Student</th><th className="p-3">Email</th><th className="p-3">Department</th><th className="p-3">Joined</th><th className="p-3">Action</th></tr></thead><tbody>{students.map(st => <tr key={st._id} className="border-b border-gray-100"><td className="p-3 font-semibold">{st.fullName}</td><td className="p-3">{st.email}</td><td className="p-3">{st.department || "—"}</td><td className="p-3">{new Date(st.createdAt).toLocaleDateString()}</td><td className="p-3"><button onClick={() => void removeStudent(st._id)} className="font-semibold text-red-600 hover:underline">Delete</button></td></tr>)}{students.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-gray-500">No students found.</td></tr>}</tbody></table></div>
        </section>}

        {tab === "skills" && <section className="mt-5 rounded-2xl border border-[#EADDE0] bg-white p-6 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-xl font-bold">Skill Management</h2><p className="mt-1 text-sm text-gray-500">Review skills listed by students and remove incorrect entries.</p></div><form onSubmit={e => { e.preventDefault(); void loadSkills(skillQuery); }} className="flex gap-2"><input value={skillQuery} onChange={e => setSkillQuery(e.target.value)} placeholder="Search skills" className="rounded-lg border px-3 py-2 text-sm"/><button className="rounded-lg bg-[#762C42] px-4 py-2 text-sm font-semibold text-white">Search</button></form></div>
          <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead className="bg-[#F7F0E8]"><tr><th className="p-3">Skill</th><th className="p-3">Category</th><th className="p-3">Level</th><th className="p-3">Student</th><th className="p-3">Action</th></tr></thead><tbody>{skills.map(sk => <tr key={sk._id} className="border-b"><td className="p-3 font-semibold">{sk.skillName}</td><td className="p-3">{sk.category || "—"}</td><td className="p-3">{sk.skillLevel || "—"}</td><td className="p-3">{sk.studentId?.fullName || "Unknown"}</td><td className="p-3"><button onClick={() => void removeSkill(sk._id)} className="font-semibold text-red-600 hover:underline">Remove</button></td></tr>)}{skills.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-gray-500">No skills found.</td></tr>}</tbody></table></div>
        </section>}

        {tab === "requests" && <section className="mt-5 rounded-2xl border border-[#EADDE0] bg-white p-6 shadow-sm"><h2 className="text-xl font-bold">Skill Requests</h2><p className="mt-1 text-sm text-gray-500">Review and remove platform-wide skill requests.</p><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead className="bg-[#F7F0E8]"><tr><th className="p-3">Requested Skill</th><th className="p-3">From</th><th className="p-3">To</th><th className="p-3">Status</th><th className="p-3">Created</th><th className="p-3">Action</th></tr></thead><tbody>{requests.map(r => <tr key={r._id} className="border-b"><td className="p-3 font-semibold">{r.requestedSkill}</td><td className="p-3">{r.senderId?.fullName || "Unknown"}</td><td className="p-3">{r.receiverId?.fullName || "Unknown"}</td><td className="p-3">{r.status}</td><td className="p-3">{new Date(r.createdAt).toLocaleDateString()}</td><td className="p-3"><button onClick={() => void removeRequest(r._id)} className="font-semibold text-red-600 hover:underline">Remove</button></td></tr>)}{requests.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-500">No requests found.</td></tr>}</tbody></table></div></section>}

        {tab === "reports" && <section className="mt-5 rounded-2xl border border-[#EADDE0] bg-white p-6 shadow-sm"><h2 className="text-xl font-bold">Student Reports</h2><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-[#F7F0E8]"><tr><th className="p-3">Reported</th><th className="p-3">By</th><th className="p-3">Reason</th><th className="p-3">Details</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead><tbody>{reports.map(r => <tr key={r._id} className="border-b"><td className="p-3 font-semibold">{r.reportedId?.fullName || "Unknown"}</td><td className="p-3">{r.reporterId?.fullName || "Unknown"}</td><td className="p-3">{r.reason}</td><td className="p-3">{r.details || "—"}</td><td className="p-3">{r.status}</td><td className="p-3">{r.status === "Open" && <><button onClick={() => void updateReport(r._id, "Resolved")} className="mr-3 font-semibold text-green-700 hover:underline">Resolve</button><button onClick={() => void updateReport(r._id, "Dismissed")} className="font-semibold text-red-600 hover:underline">Dismiss</button></>}</td></tr>)}{reports.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-500">No reports found.</td></tr>}</tbody></table></div></section>}

        {tab === "support" && <section className="mt-5 rounded-2xl border border-[#EADDE0] bg-white p-6 shadow-sm"><h2 className="text-xl font-bold">Support Messages and Bug Reports</h2>{tickets.map(t => <div key={t._id} className="mt-4 border-b pb-3 text-sm"><b>[{t.type}] {t.subject}</b><span className="block text-gray-500">{t.name} · {t.email} · {t.status}</span><p className="mt-1 whitespace-pre-wrap">{t.message}</p>{t.status === "Open" && <button onClick={() => void closeTicket(t._id)} className="mt-1 font-semibold text-green-700 hover:underline">Close</button>}</div>)}{tickets.length === 0 && <p className="mt-3 text-sm text-gray-500">No messages yet.</p>}</section>}

        {tab === "activity" && <section className="mt-5 grid gap-5 lg:grid-cols-2"><div className="rounded-2xl border border-[#EADDE0] bg-white p-5"><h2 className="font-bold">New Skills</h2>{recentSkills.map(s => <p key={s._id} className="mt-3 border-b pb-2 text-sm"><b>{s.skillName}</b><span className="block text-gray-500">{s.studentId?.fullName || "Unknown student"}</span></p>)}{recentSkills.length === 0 && <p className="mt-3 text-sm text-gray-500">No recent skills.</p>}</div><div className="rounded-2xl border border-[#EADDE0] bg-white p-5"><h2 className="font-bold">New Requests</h2>{recentRequests.map(r => <p key={r._id} className="mt-3 border-b pb-2 text-sm"><b>{r.requestedSkill}</b><span className="block text-gray-500">{r.senderId?.fullName || "Student"} → {r.receiverId?.fullName || "Student"}</span></p>)}{recentRequests.length === 0 && <p className="mt-3 text-sm text-gray-500">No recent requests.</p>}</div><div className="rounded-2xl border border-[#EADDE0] bg-white p-5"><h2 className="font-bold">New Sessions</h2>{recentSessions.map(s => <p key={s._id} className="mt-3 border-b pb-2 text-sm"><b>{s.skill || "Skill session"}</b><span className="block text-gray-500">{s.studentId?.fullName || "Student"} ↔ {s.otherStudentId?.fullName || "Student"}</span></p>)}{recentSessions.length === 0 && <p className="mt-3 text-sm text-gray-500">No recent sessions.</p>}</div><div className="rounded-2xl border border-[#EADDE0] bg-white p-5"><h2 className="font-bold">Admin Action Log</h2>{adminActivities.map(a => <p key={a._id} className="mt-3 border-b pb-2 text-sm"><b>{a.action}</b><span className="block text-gray-600">{a.summary}</span><span className="block text-xs text-gray-400">{a.adminId?.fullName || "Admin"} · {new Date(a.createdAt).toLocaleString()}</span></p>)}{adminActivities.length === 0 && <p className="mt-3 text-sm text-gray-500">No admin actions recorded yet.</p>}</div></section>}
      </>}
    </main>
  </div>;
}
