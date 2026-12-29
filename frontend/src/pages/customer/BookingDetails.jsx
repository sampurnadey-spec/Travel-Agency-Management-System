import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, useApi } from "../../api";
import BookingSummary from "../../components/BookingSummary";
import { Alert, Loading, PageHeader, money } from "../../components/ui";

export default function BookingDetails() {
  const { id } = useParams();
  const state = useApi(`customer/bookings.php?id=${id}`);
  const methods = useApi("customer/payment_methods.php");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const b = state.data;

  if (!b || !methods.data) return <Loading state={b ? methods : state} />;

  const due = Math.round((b.Total_Cost - b.Paid - b.Awaiting) * 100) / 100;

  const run = async (request, message) => {
    setError("");
    setNotice("");
    try {
      state.setData(await request());
      setAmount("");
      setNotice(message);
    } catch (err) {
      setError(err.message);
    }
  };

  const pay = (e) => {
    e.preventDefault();
    run(() => api("customer/payments.php", "POST", { booking_id: b.Booking_ID, amount: amount || due, spm_id: method }),
      method === "cash" ? "Recorded. Pay the cash at our office; an admin will approve it." : "Payment received.");
  };

  const cancel = () => {
    if (window.confirm("Cancel this booking? Completed payments will be marked as refunded.")) {
      run(() => api("customer/bookings.php", "DELETE", { Booking_ID: b.Booking_ID }), "Booking cancelled.");
    }
  };

  return (
    <>
      <PageHeader title={`Booking #${b.Booking_ID}`} subtitle={`${b.Package_Name} · ${b.Duration_Days} days`}>
        <Link to="/bookings" className="btn-outline">Back to bookings</Link>
      </PageHeader>
      <Alert>{error}</Alert>
      <Alert tone="success">{notice}</Alert>
      <BookingSummary b={b} />

      {b.Booking_Status === "Pending" && due > 0 && (
        <form onSubmit={pay} className="card mt-6 flex flex-wrap items-end gap-3">
          <div>
            <label className="label" htmlFor="amount">Amount (due {money(due)})</label>
            <input id="amount" className="input" type="number" min="1" max={due} step="0.01" placeholder={due} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="method">Pay with</label>
            <select id="method" className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="cash">Cash at office</option>
              {methods.data.map((m) => <option key={m.SPM_ID} value={m.SPM_ID}>{m.Method_Type} •••• {m.Last_4_Digit}</option>)}
            </select>
          </div>
          <button className="btn-primary">Pay</button>
          <Link to="/payment-methods" className="pb-2 text-sm text-teal-700 underline">Add a payment method</Link>
        </form>
      )}

      {["Pending", "Confirmed"].includes(b.Booking_Status) && <button className="btn-danger mt-6" onClick={cancel}>Cancel booking</button>}
    </>
  );
}
