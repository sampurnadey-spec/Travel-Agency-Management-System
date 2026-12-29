import { useState } from "react";
import { api, useApi } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { Alert, Field, Loading, PageHeader, date } from "../../components/ui";
import { PROFILE_FIELDS } from "../Register";

export default function Profile() {
  const state = useApi("customer/profile.php");
  if (!state.data) return <Loading state={state} />;
  return <ProfileForm profile={state.data} onSaved={state.setData} />;
}

function ProfileForm({ profile: p, onSaved }) {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ username: p.Username, email: p.Email, phone: p.Phone, passport_no: p.Passport_No, address: p.Address, password: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const save = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const saved = await api("customer/profile.php", "PUT", form);
      onSaved(saved);
      setUser({ ...user, Username: saved.Username });
      setForm({ ...form, password: "" });
      setNotice("Profile saved.");
    } catch (err) {
      setError(err.message);
    }
  };

  const stats = [
    ["Customer type", p.Customer_Type], ["Completed trips", p.Visit_Count ?? 0], ["Loyalty points", p.Loyalty_Points ?? 0],
    ["Tier", p.Discount_Tier ?? "—"], ["Discount", `${p.discount}%`],
  ];
  const fields = [...PROFILE_FIELDS, { name: "password", label: "New password (leave empty to keep)", type: "password", required: false, wide: true }];

  return (
    <>
      <PageHeader title="My profile" subtitle={`Member since ${date(p.Registered_On)}`} />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map(([label, value]) => <div key={label} className="card !p-4"><p className="text-xs text-slate-500">{label}</p><p className="text-xl font-bold text-teal-800">{value}</p></div>)}
      </div>
      <form onSubmit={save} className="card">
        <Alert>{error}</Alert>
        <Alert tone="success">{notice}</Alert>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => <Field key={f.name} field={f} value={form[f.name]} onChange={(n, v) => setForm({ ...form, [n]: v })} />)}
        </div>
        <button className="btn-primary mt-6">Save changes</button>
      </form>
    </>
  );
}
