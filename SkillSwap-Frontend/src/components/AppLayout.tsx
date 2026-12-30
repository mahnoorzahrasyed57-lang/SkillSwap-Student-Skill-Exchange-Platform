import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import VerifyBanner from "./VerifyBanner";
const links = [["/dashboard","Dashboard"],["/explore","Explore"],["/requests","Requests"],["/chat","Chat"],["/schedule","Schedule"],["/reviews","Reviews"],["/profile","Profile"],["/safety","Safety"],["/help","Help"],["/ai","AI"]];
export default function AppLayout() {
  const { user, logout } = useAuth();
  return <div className="min-h-screen bg-[#F7F0E8]">
    <header className="sticky top-0 z-30 border-b border-[#EADDE0] bg-white/95 shadow-sm backdrop-blur">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
        <Link to="/dashboard" className="text-xl font-bold text-[#762C42]">♧ SkillSwap</Link>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-[#59434A]">
          {links.map(([to,label]) => <NavLink key={to} to={to} className={({isActive})=>`transition hover:text-[#762C42] ${isActive?"text-[#762C42] underline underline-offset-8":""}`}>{label}</NavLink>)}
        </div>
        <div className="flex items-center gap-3 text-sm"><span className="hidden text-gray-500 sm:inline">{user?.fullName}</span><button onClick={logout} className="rounded-lg border border-[#762C42] px-3 py-2 font-semibold text-[#762C42] hover:bg-[#762C42] hover:text-white">Logout</button></div>
      </nav>
    </header>
    <main className="mx-auto max-w-7xl px-5 py-8"><VerifyBanner /><Outlet /></main>
  </div>;
}
