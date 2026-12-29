import { useState } from "react";
import { api, useApi } from "../../api";
import { Alert, Badge, Loading, PageHeader, Table } from "../../components/ui";

export default function Customers() {
  const state = useApi("admin/customers.php");
  const [error, setError] = useState("");
  if (!state.data) return <Loading state={state} />;

  const toggle = async (c) => {
    try {
      state.setData(await api("admin/customers.php", "PUT", { Account_ID: c.Account_ID, Account_Status: c.Account_Status === "Active" ? "Blocked" : "Active" }));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <PageHeader title="Customers" subtitle="New and returning customers (EER specialization)." />
      <Alert>{error}</Alert>
      <Table rows={state.data} columns={[
        { label: "Name", key: "Username" },
        { label: "Contact", render: (c) => <>{c.Email}<br /><span className="text-slate-500">{c.Phone}</span></> },
        { label: "Type", key: "Customer_Type" },
        { label: "Trips", render: (c) => c.Visit_Count ?? 0 },
        { label: "Tier", key: "Discount_Tier" },
        { label: "Bookings", key: "Bookings" },
        { label: "Status", render: (c) => <Badge>{c.Account_Status}</Badge> },
        { label: "", render: (c) => <button className={c.Account_Status === "Active" ? "btn-danger" : "btn-outline"} onClick={() => toggle(c)}>{c.Account_Status === "Active" ? "Block" : "Unblock"}</button> },
      ]} />
    </>
  );
}
