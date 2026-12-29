import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { Alert, Field } from "../components/ui";

export default function Login() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const change = (name, value) => setForm({ ...form, [name]: value });

  const submit = async (e) => {
    e.preventDefault();
    try {
      const user = await api("auth/login.php", "POST", form);
      setUser(user);
      navigate(user.role === "admin" ? "/admin" : location.state?.from ?? "/");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form onSubmit={submit} className="card mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold">Welcome back</h1>
      <Alert>{error}</Alert>
      <Field field={{ name: "email", label: "Email", type: "email" }} value={form.email} onChange={change} />
      <Field field={{ name: "password", label: "Password", type: "password" }} value={form.password} onChange={change} />
      <button className="btn-primary w-full">Log in</button>
      <p className="text-center text-sm text-slate-500">New here? <Link className="text-teal-700 underline" to="/register">Create an account</Link></p>
    </form>
  );
}
