import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import { useAuth } from "./context/AuthContext";
import Home from "./pages/Home";
import PackageDetails from "./pages/PackageDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Bookings from "./pages/customer/Bookings";
import BookingDetails from "./pages/customer/BookingDetails";
import Travelers from "./pages/customer/Travelers";
import PaymentMethods from "./pages/customer/PaymentMethods";
import Payments from "./pages/customer/Payments";
import Profile from "./pages/customer/Profile";
import Dashboard from "./pages/admin/Dashboard";
import AdminPackages from "./pages/admin/Packages";
import Hotels from "./pages/admin/Hotels";
import Vehicles from "./pages/admin/Vehicles";
import Schedules from "./pages/admin/Schedules";
import AdminBookings from "./pages/admin/Bookings";
import AdminPayments from "./pages/admin/Payments";
import Customers from "./pages/admin/Customers";
import AdminAccount from "./pages/admin/Account";

// Hides pages from the wrong role. The PHP API enforces the same rule.
function Only({ role, children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return user.role === role ? children : <Navigate to="/" replace />;
}

export default function App() {
  const { user } = useAuth();
  if (user === undefined) return <p className="py-20 text-center text-slate-500">Loading…</p>;

  const customer = (page) => <Only role="customer">{page}</Only>;
  const admin = (page) => <Only role="admin">{page}</Only>;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Routes>
          <Route path="/" element={user?.role === "admin" ? <Navigate to="/admin" replace /> : <Home />} />
          <Route path="/packages/:id" element={<PackageDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/bookings" element={customer(<Bookings />)} />
          <Route path="/bookings/:id" element={customer(<BookingDetails />)} />
          <Route path="/travelers" element={customer(<Travelers />)} />
          <Route path="/payment-methods" element={customer(<PaymentMethods />)} />
          <Route path="/payments" element={customer(<Payments />)} />
          <Route path="/profile" element={customer(<Profile />)} />

          <Route path="/admin" element={admin(<Dashboard />)} />
          <Route path="/admin/packages" element={admin(<AdminPackages />)} />
          <Route path="/admin/hotels" element={admin(<Hotels />)} />
          <Route path="/admin/vehicles" element={admin(<Vehicles />)} />
          <Route path="/admin/schedules" element={admin(<Schedules />)} />
          <Route path="/admin/bookings" element={admin(<AdminBookings />)} />
          <Route path="/admin/payments" element={admin(<AdminPayments />)} />
          <Route path="/admin/customers" element={admin(<Customers />)} />

          <Route path="/admin/account" element={admin(<AdminAccount />)} />

          <Route path="*" element={<p className="py-20 text-center text-slate-500">Page not found.</p>} />
        </Routes>
      </main>
    </div>
  );
}
