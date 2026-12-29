import { useState } from "react";
import { api, useApi } from "../../api";
import { Alert, Badge, Loading, PageHeader, Table, dateTime, money } from "../../components/ui";

export default function Payments() {
  const state = useApi("admin/payments.php");
  const [error, setError] = useState("");
  if (!state.data) return <Loading state={state} />;

  const act = async (x, action) => {
    setError("");
    try {
      state.setData(await api("admin/payments.php", "PUT", { Payment_ID: x.Payment_ID, action }));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <PageHeader title="Payments" subtitle="Approve cash payments after receiving the money." />
      <Alert>{error}</Alert>
      <Table rows={state.data} columns={[
        { label: "Date", render: (x) => dateTime(x.Payment_Date) },
        { label: "Customer", key: "Username" },
        { label: "Booking", render: (x) => `#${x.Booking_ID} ${x.Package_Name}` },
        { label: "Method", render: (x) => (x.Last_4_Digit ? `${x.Method} •••• ${x.Last_4_Digit}` : x.Method) },
        { label: "Amount", render: (x) => money(x.Amount) },
        { label: "Status", render: (x) => <Badge>{x.Payment_Status}</Badge> },
        { label: "Actions", render: (x) => x.Payment_Status === "Pending" && (
          <div className="flex gap-2">
            <button className="btn-primary" onClick={() => act(x, "approve")}>Approve</button>
            <button className="btn-danger" onClick={() => act(x, "reject")}>Reject</button>
          </div>
        ) },
      ]} />
    </>
  );
}
