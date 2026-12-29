import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { Alert, Field } from "../components/ui";

export const PROFILE_FIELDS = [
  { name: "username", label: "Full name", maxLength: 60 },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", maxLength: 20 },
  { name: "passport_no", label: "Passport number", maxLength: 20 },
  { name: "address", label: "Address", wide: true },
];

export default function Register() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({});
  const [error, setError] = useState("");

  // @travel.com is for the agency's admins: they only need a name, phone and password.
  const staff = (form.email ?? "").trim().toLowerCase().endsWith("@travel.com");

  const submit = async (e) => {
    e.preventDefault();
    try {
      const user = await api("auth/register.php", "POST", form);
      setUser(user);
      navigate(user.role === "admin" ? "/admin" : "/");
    } catch (err) {
      setError(err.message);
    }
  };

  const fields = [
    ...PROFILE_FIELDS.filter((f) => !staff || !["passport_no", "address"].includes(f.name)),
    { name: "password", label: "Password (at least 8 characters)", type: "password", minLength: 8, wide: true },
  ];

  return (
    <form onSubmit={submit} className="card mx-auto max-w-2xl">
      <h1 className="mb-4 text-2xl font-bold">{staff ? "Create your admin account" : "Create your account"}</h1>
      {staff && <p className="mb-4 text-sm text-slate-500">Only the four approved admin emails can use @travel.com.</p>}
      <Alert>{error}</Alert>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) => <Field key={f.name} field={f} value={form[f.name]} onChange={(n, v) => setForm({ ...form, [n]: v })} />)}
      </div>
      <button className="btn-primary mt-6 w-full">Sign up</button>
    </form>
  );
}
