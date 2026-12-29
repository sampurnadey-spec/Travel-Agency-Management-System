import { useState } from "react";
import { api, useApi } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { Alert, Field, Loading, PageHeader } from "../../components/ui";

export default function Account() {
  const state = useApi("admin/profile.php");
  if (!state.data) return <Loading state={state} />;
  return <AccountForm profile={state.data} />;
}

function AccountForm({ profile }) {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ username: profile.Username, phone: profile.Phone, current_password: "", new_password: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const change = (name, value) => setForm({ ...form, [name]: value });
  const changingPassword = form.new_password !== "";

  const save = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const saved = await api("admin/profile.php", "PUT", form);
      setUser({ ...user, Username: saved.Username });
      setForm({ ...form, current_password: "", new_password: "" });
      setNotice("Saved.");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <PageHeader title="My account" subtitle={`Signed in as ${profile.Email}`} />
      <form onSubmit={save} className="card max-w-2xl">
        <Alert>{error}</Alert>
        <Alert tone="success">{notice}</Alert>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field field={{ name: "username", label: "Name", maxLength: 60 }} value={form.username} onChange={change} />
          <Field field={{ name: "phone", label: "Phone", maxLength: 20 }} value={form.phone} onChange={change} />
          <Field field={{ name: "new_password", label: "New password (leave empty to keep)", type: "password", required: false, minLength: 8, wide: true }} value={form.new_password} onChange={change} />
          {changingPassword && (
            <Field field={{ name: "current_password", label: "Current password", type: "password", wide: true }} value={form.current_password} onChange={change} />
          )}
        </div>
        <button className="btn-primary mt-6">Save changes</button>
      </form>
    </>
  );
}
