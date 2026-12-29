import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getErrorMessage } from "../services/api";

type Partner = { _id: string; fullName: string; department?: string; reasons: string[] };

export default function AiSuggestions() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [bio, setBio] = useState("");
  const [source, setSource] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get("/ai/partners"), api.get("/ai/skills")])
      .then(([p, s]) => {
        setPartners(p.data.partners);
        setSkills(s.data.skills);
      })
      .catch((e) => setError(getErrorMessage(e, "Unable to load suggestions.")))
      .finally(() => setLoading(false));
  }, []);

  const writeBio = async () => {
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post("/ai/bio");
      setBio(data.bio);
      setSource(data.source);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const card = "mt-6 rounded-2xl border border-[#EADDE0] bg-white p-6";

  return (
    <div className="mx-auto max-w-2xl text-[#33252B]">
      <h1 className="text-3xl font-bold">AI Suggestions</h1>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      <section className={card}>
        <h2 className="text-xl font-bold">Recommended skill partners</h2>
        {loading && <p className="mt-3 text-sm text-gray-500">Loading...</p>}
        {!loading && partners.length === 0 && (
          <p className="mt-3 text-sm text-gray-500">No matches yet. Add skills you teach and want to learn on your Profile.</p>
        )}
        {partners.map((p) => (
          <div key={p._id} className="mt-3 border-b border-gray-100 pb-3 text-sm">
            <b>{p.fullName}</b>{p.department ? ` (${p.department})` : ""}
            <p className="text-gray-600">{p.reasons.join(" · ")}</p>
          </div>
        ))}
        {partners.length > 0 && <Link to="/explore" className="mt-3 inline-block text-sm font-semibold text-[#762C42] underline">Send a request in Explore</Link>}
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold">New skills for you</h2>
        {!loading && skills.length === 0 && <p className="mt-3 text-sm text-gray-500">No suggestions yet.</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          {skills.map((s) => <span key={s} className="rounded-full bg-[#F7E9EC] px-4 py-2 text-sm text-[#762C42]">{s}</span>)}
        </div>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold">Bio writing assistant</h2>
        <button onClick={() => void writeBio()} disabled={busy} className="mt-3 rounded-lg bg-[#762C42] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
          {busy ? "Writing..." : "Write my bio"}
        </button>
        {bio && (
          <>
            <textarea readOnly rows={4} value={bio} className="mt-3 w-full rounded-lg border border-[#EADDE0] p-3 text-sm" />
            <p className="mt-1 text-xs text-gray-500">
              {source === "ai" ? "Written by AI." : "Made from a template."} Copy it into <Link to="/profile" className="underline">Edit Profile</Link>.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
