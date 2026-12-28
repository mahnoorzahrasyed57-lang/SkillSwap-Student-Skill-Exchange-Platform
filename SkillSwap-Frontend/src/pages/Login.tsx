import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getErrorMessage } from "../services/api";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const successMessage =
    (location.state as { message?: string } | null)?.message || "";

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const signedInUser = await login(email.trim(), password, remember);
      navigate(signedInUser.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(
        getErrorMessage(err, "Login failed. Please check your credentials."),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F0E8] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-xl overflow-hidden grid md:grid-cols-2">
        {/* Left Section */}
        <div className="bg-[#762C42] text-white p-12 flex flex-col justify-center">
          <Link to="/" className="text-2xl font-bold mb-16">
            ♧ SkillSwap
          </Link>

          <p className="uppercase tracking-[4px] text-sm text-[#E8C9C9] mb-4">
            Welcome Back
          </p>

          <h1 className="text-4xl font-bold leading-tight mb-6">
            Continue Your Learning Journey.
          </h1>

          <p className="text-[#F1DDE0] leading-7">
            Connect with talented students, share your knowledge, and discover
            new skills through meaningful exchanges.
          </p>

          <div className="mt-12 border-t border-white/20 pt-6">
            <p className="text-sm text-[#F1DDE0]">
              Share Skills. Learn Together.
            </p>
          </div>
        </div>

        {/* Right Section */}
        <div className="p-10 md:p-14 flex flex-col justify-center">
          <div className="mb-8">
            <p className="text-[#B76E79] uppercase tracking-widest text-sm font-semibold mb-3">
              Your Account
            </p>

            <h2 className="text-3xl font-bold text-[#33252B]">
              Login to SkillSwap
            </h2>

            <p className="text-gray-500 mt-2">
              Enter your details to access your account.
            </p>
          </div>

          {successMessage && (
            <div className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
              {successMessage}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-[#33252B] mb-2">
                Email Address
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                className="w-full border border-[#E6D8D5] rounded-xl px-4 py-3 outline-none focus:border-[#762C42] focus:ring-2 focus:ring-[#762C42]/10"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#33252B] mb-2">
                Password
              </label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="w-full border border-[#E6D8D5] rounded-xl px-4 py-3 outline-none focus:border-[#762C42] focus:ring-2 focus:ring-[#762C42]/10"
              />
            </div>

            {error && (
              <p className="text-red-600 text-sm font-medium">{error}</p>
            )}

            <div className="flex justify-between items-center text-sm">
              <label className="flex items-center gap-2 text-gray-600">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="accent-[#762C42]"
                />
                Remember me
              </label>

              <Link to="/forgot-password" className="text-[#762C42] font-semibold hover:underline">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#762C42] text-white py-3 rounded-xl font-semibold hover:bg-[#5E2034] transition duration-300 shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          <p className="text-center text-gray-600 mt-8 text-sm">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="text-[#762C42] font-bold hover:underline"
            >
              Create Account
            </Link>
          </p>

          <Link
            to="/"
            className="text-center text-sm text-gray-500 mt-5 hover:text-[#762C42]"
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
