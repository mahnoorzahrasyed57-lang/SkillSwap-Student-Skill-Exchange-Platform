import { Link } from "react-router-dom";

const FAQS = [
  ["How do I add a skill?", "Open your Profile page and add it under your teaching skills."],
  ["How do I find a skill partner?", "Open Explore, search for a skill and send a request."],
  ["Where can I see my requests?", "Open the Requests page to see received and sent requests."],
  ["How do I arrange a session?", "Open the Schedule page and choose a partner, date and time."],
  ["How do I report or block someone?", "Open the Safety page, select the student, then choose Report or Block."],
  ["I forgot my password.", "Use the Forgot password link on the Login page."],
];

export default function Help() {
  return (
    <div className="min-h-screen bg-[#F7F0E8] px-5 py-10 text-[#33252B]">
      <div className="mx-auto max-w-2xl">
        <Link to="/dashboard" className="text-sm font-semibold text-[#762C42]">← Back</Link>
        <h1 className="mt-3 text-3xl font-bold">Help / FAQ</h1>
        {FAQS.map(([question, answer]) => (
          <details key={question} className="mt-4 rounded-2xl border border-[#EADDE0] bg-white p-4">
            <summary className="cursor-pointer font-semibold">{question}</summary>
            <p className="mt-2 text-sm text-gray-600">{answer}</p>
          </details>
        ))}
        <p className="mt-6 text-sm">
          Still need help? <Link to="/contact" className="font-semibold text-[#762C42] underline">Contact Support</Link>
          {" or "}
          <Link to="/report-bug" className="font-semibold text-[#762C42] underline">Report a Bug</Link>.
        </p>
      </div>
    </div>
  );
}
