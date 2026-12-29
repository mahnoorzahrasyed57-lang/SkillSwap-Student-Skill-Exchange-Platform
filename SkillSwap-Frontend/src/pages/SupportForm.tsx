import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, getErrorMessage } from "../services/api";

export default function SupportForm({ type }: { type: "Contact" | "Bug" }) {
  const empty = { name: "", email: "", subject: "", message: "" };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const { data } = await api.post("/support", { type, ...form });
      setSuccess(data.message);
      setForm(empty);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const field = "w-full rounded-lg border border-[#EADDE0] px-3 py-2 text-sm";
  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value });

  return (
    <div className="min-h-screen bg-[#F7F0E8] px-5 py-10 text-[#33252B]">
      <div className="mx-auto max-w-2xl">
        <Link to="/help" className="text-sm font-semibold text-[#762C42]">← Help</Link>
        <h1 className="mt-3 text-3xl font-bold">{type === "Bug" ? "Report a Bug" : "Contact Support"}</h1>
        {error && <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {success && <p className="mt-4 rounded-xl bg-green-50 p-4 text-sm text-green-700">{success}</p>}
        <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border border-[#EADDE0] bg-white p-6">
          <input required maxLength={100} placeholder="Your name" value={form.name} onChange={set("name")} className={field} />
          <input required type="email" placeholder="Your email" value={form.email} onChange={set("email")} className={field} />
          <input required maxLength={150} placeholder={type === "Bug" ? "Which page has the problem?" : "Subject"} value={form.subject} onChange={set("subject")} className={field} />
          <textarea required maxLength={1000} rows={5} placeholder={type === "Bug" ? "What happened? What did you expect?" : "Your message"} value={form.message} onChange={set("message")} className={field} />
          <button disabled={busy} className="rounded-lg bg-[#762C42] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? "Sending..." : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
