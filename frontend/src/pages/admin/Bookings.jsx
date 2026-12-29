import { useState } from "react";
import { api, useApi } from "../../api";
import BookingSummary from "../../components/BookingSummary";
import { Alert, Badge, Loading, Modal, PageHeader, Table, date, money } from "../../components/ui";

export default function Bookings() {
  const [status, setStatus] = useState("");
  const state = useApi(`admin/bookings.php?status=${status}`);
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");

  const act = async (row, action) => {
    if (!window.confirm(`${action === "complete" ? "Mark as completed" : "Cancel"} booking #${row.Booking_ID}?`)) return;
    setError("");
    try {
      await api("admin/bookings.php", "PUT", { Booking_ID: row.Booking_ID, action });
      state.reload();
    } catch (err) {
      setError(err.message);
    }
  };
  const view = (id) => api(`admin/bookings.php?id=${id}`).then(setDetails).catch((e) => setError(e.message));

  return (
    <>
      <PageHeader title="Bookings" subtitle="Trips complete automatically after arrival, which updates loyalty status. You can also complete one by hand.">
        <select className="input !w-auto" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {["Pending", "Confirmed", "Completed", "Cancelled"].map((s) => <option key={s}>{s}</option>)}
        </select>
      </PageHeader>
      <Alert>{error}</Alert>
      {!state.data ? <Loading state={state} /> : (
        <Table rows={state.data} columns={[
          { label: "#", key: "Booking_ID" },
          { label: "Customer", key: "Username" },
          { label: "Package", key: "Package_Name" },
          { label: "Date", render: (r) => date(r.Booking_Date) },
          { label: "Total", render: (r) => money(r.Total_Cost) },
          { label: "Paid", render: (r) => money(r.Paid) },
          { label: "Status", render: (r) => <Badge>{r.Booking_Status}</Badge> },
          { label: "Actions", render: (r) => (
            <div className="flex gap-2">
              <button className="btn-outline" onClick={() => view(r.Booking_ID)}>View</button>
              {r.Booking_Status === "Confirmed" && <button className="btn-primary" onClick={() => act(r, "complete")}>Complete</button>}
              {["Pending", "Confirmed"].includes(r.Booking_Status) && <button className="btn-danger" onClick={() => act(r, "cancel")}>Cancel</button>}
            </div>
          ) },
        ]} />
      )}
      {details && (
        <Modal title={`Booking #${details.Booking_ID} · ${details.Username}`} onClose={() => setDetails(null)}>
          <p className="mb-3 text-sm text-slate-500">{details.Package_Name} · {details.Email} · {details.Phone}</p>
          <BookingSummary b={details} />
        </Modal>
      )}
    </>
  );
}
