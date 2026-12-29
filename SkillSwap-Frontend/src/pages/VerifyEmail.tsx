import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, getErrorMessage } from "../services/api";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  const verify = async () => {
    try {
      const { data } = await api.post("/verify/confirm", { token: params.get("token") || "" });
      setMessage(data.message);
      setDone(true);
    } catch (e) {
      setMessage(getErrorMessage(e));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F0E8] px-5 text-[#33252B]">
      <div className="w-full max-w-md rounded-2xl border border-[#EADDE0] bg-white p-8 text-center">
        <h1 className="text-2xl font-bold">Verify your email</h1>
        {message && <p className="mt-4 text-sm">{message}</p>}
        {done ? (
          <a href="/dashboard" className="mt-5 inline-block font-semibold text-[#762C42] underline">Go to Dashboard</a>
        ) : (
          <button onClick={() => void verify()} className="mt-5 rounded-lg bg-[#762C42] px-5 py-2 text-sm font-semibold text-white">
            Verify
          </button>
        )}
      </div>
    </div>
  );
}
