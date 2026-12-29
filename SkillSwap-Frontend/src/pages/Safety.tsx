import { useEffect, useState, type FormEvent } from "react";
import { api, getErrorMessage } from "../services/api";

type Person = { _id: string; fullName: string; department?: string; role?: string };
const REASONS = ["Spam", "Harassment", "Inappropriate content", "Fake profile", "Other"];

export default function Safety() {
  const [students, setStudents] = useState<Person[]>([]);
  const [blocked, setBlocked] = useState<Person[]>([]);
  const [selected, setSelected] = useState("");
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = async () => {
    const [all, mine] = await Promise.all([
      api.get("/students", { params: { excludeSelf: "true" } }),
      api.get("/safety/blocked"),
    ]);
    setStudents(all.data.students.filter((s: Person) => s.role !== "admin"));
    setBlocked(mine.data.blocked);
  };

  useEffect(() => {
    load().catch((e) => setError(getErrorMessage(e, "Unable to load students.")));
  }, []);

  const run = async (action: () => Promise<{ data: { message: string } }>) => {
    setError("");
    setSuccess("");
    try {
      const { data } = await action();
      setSuccess(data.message);
      await load();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  const report = (e: FormEvent) => {
    e.preventDefault();
    void run(() => api.post("/safety/reports", { reportedId: selected, reason, details }));
  };

  const block = () => {
    if (!window.confirm("Block this student? You will not be able to contact each other.")) return;
    void run(() => api.post(`/safety/block/${selected}`));
  };

  const field = "w-full rounded-lg border border-[#EADDE0] px-3 py-2 text-sm";

  return (
    <div className="mx-auto max-w-2xl text-[#33252B]">
      <h1 className="text-3xl font-bold">Safety Center</h1>
      <p className="mt-2 text-gray-500">Report or block a student.</p>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {success && <p className="mt-4 rounded-xl bg-green-50 p-4 text-sm text-green-700">{success}</p>}

      <form onSubmit={report} className="mt-6 space-y-4 rounded-2xl border border-[#EADDE0] bg-white p-6">
        <select required value={selected} onChange={(e) => setSelected(e.target.value)} className={field}>
          <option value="">Select a student</option>
          {students.map((s) => (
            <option key={s._id} value={s._id}>{s.fullName}{s.department ? ` (${s.department})` : ""}</option>
          ))}
        </select>
        <select value={reason} onChange={(e) => setReason(e.target.value)} className={field}>
          {REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
        <textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} rows={3} placeholder="Details (optional)" className={field} />
        <div className="flex gap-3">
          <button className="rounded-lg bg-[#762C42] px-4 py-2 text-sm font-semibold text-white">Report</button>
          <button type="button" disabled={!selected} onClick={block} className="rounded-lg border border-red-600 px-4 py-2 text-sm font-semibold text-red-600 disabled:opacity-50">Block</button>
        </div>
      </form>

      <section className="mt-6 rounded-2xl border border-[#EADDE0] bg-white p-6">
        <h2 className="text-xl font-bold">Blocked students</h2>
        {blocked.length === 0 && <p className="mt-3 text-sm text-gray-500">You have not blocked anyone.</p>}
        {blocked.map((s) => (
          <div key={s._id} className="mt-3 flex items-center justify-between border-b border-gray-100 pb-2 text-sm">
            <span>{s.fullName}</span>
            <button onClick={() => void run(() => api.delete(`/safety/block/${s._id}`))} className="font-semibold text-[#762C42] hover:underline">Unblock</button>
          </div>
        ))}
      </section>
    </div>
  );
}
