import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, Plane } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const LINKS = {
  guest: [["/", "Packages"]],
  customer: [["/", "Packages"], ["/bookings", "My bookings"], ["/travelers", "Travelers"], ["/payment-methods", "Payment methods"], ["/payments", "Payments"], ["/profile", "Profile"]],
  admin: [["/admin", "Dashboard"], ["/admin/packages", "Packages"], ["/admin/hotels", "Hotels"], ["/admin/vehicles", "Vehicles"], ["/admin/schedules", "Schedules"], ["/admin/bookings", "Bookings"], ["/admin/payments", "Payments"], ["/admin/customers", "Customers"], ["/admin/account", "My account"]],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to={user?.role === "admin" ? "/admin" : "/"} className="flex items-center gap-2 text-lg font-bold text-teal-800">
          <Plane size={22} /> Safar Travel
        </Link>
        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <>
              <span className="text-slate-500">{user.Username} · {user.role}</span>
              <button className="btn-outline" onClick={async () => { await logout(); navigate("/"); }}><LogOut size={15} /> Log out</button>
            </>
          ) : (
            <>
              <Link className="btn-outline" to="/login">Log in</Link>
              <Link className="btn-primary" to="/register">Sign up</Link>
            </>
          )}
        </div>
      </div>
      <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4">
        {LINKS[user?.role ?? "guest"].map(([to, label]) => (
          <NavLink key={to} to={to} end={to === "/" || to === "/admin"}
            className={({ isActive }) => `whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${isActive ? "border-teal-700 text-teal-800" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
