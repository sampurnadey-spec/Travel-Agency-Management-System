import { useState } from "react";
import { Trash2 } from "lucide-react";
import { api, useApi } from "../../api";
import { Alert, Field, Loading, PageHeader, Table } from "../../components/ui";

export default function PaymentMethods() {
  const state = useApi("customer/payment_methods.php");
  const [form, setForm] = useState({ Method_Type: "", Last_4_Digit: "" });
  const [error, setError] = useState("");
  if (!state.data) return <Loading state={state} />;

  const change = (n, v) => setForm({ ...form, [n]: v });
  const run = async (method, body) => {
    setError("");
    try {
      state.setData(await api("customer/payment_methods.php", method, body));
      setForm({ Method_Type: "", Last_4_Digit: "" });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <PageHeader title="Payment methods" subtitle="Demo only. We store just the last 4 digits." />
      <Alert>{error}</Alert>
      <form className="card mb-6 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); run("POST", form); }}>
        <Field field={{ name: "Method_Type", label: "Type", type: "select", options: ["Card", "bKash", "Nagad", "Bank Transfer"] }} value={form.Method_Type} onChange={change} />
        <Field field={{ name: "Last_4_Digit", label: "Last 4 digits", pattern: "\\d{4}", maxLength: 4 }} value={form.Last_4_Digit} onChange={change} />
        <button className="btn-primary">Save method</button>
      </form>
      <Table rows={state.data} columns={[
        { label: "Type", key: "Method_Type" },
        { label: "Number", render: (m) => `•••• ${m.Last_4_Digit}` },
        { label: "", render: (m) => <button className="btn-danger !px-2" aria-label="Delete" onClick={() => window.confirm("Remove this method?") && run("DELETE", { SPM_ID: m.SPM_ID })}><Trash2 size={15} /></button> },
      ]} />
    </>
  );
}
