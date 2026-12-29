import { useState } from "react";
import { api, getErrorMessage } from "../services/api";
import { useAuth } from "../context/useAuth";

export default function VerifyBanner() {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");

  if (user?.isVerified !== false) return null;

  const send = async () => {
    try {
      const { data } = await api.post("/verify/send");
      setMessage(data.message);
      setLink(data.link || "");
    } catch (e) {
      setMessage(getErrorMessage(e));
    }
  };

  return (
    <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-[#33252B]">
      Your email is not verified.
      <button onClick={() => void send()} className="ml-3 font-semibold text-[#762C42] underline">Send verification link</button>
      {message && <p className="mt-2">{message}</p>}
      {link && <a href={link} className="mt-1 block font-semibold text-[#762C42] underline">Open verification link</a>}
    </div>
  );
}
