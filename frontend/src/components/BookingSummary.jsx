import { Badge, Table, dateTime, money } from "./ui";

// Shared by the customer booking page and the admin booking popup.
export default function BookingSummary({ b }) {
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Badge>{b.Booking_Status}</Badge>
        <span>Total <b>{money(b.Total_Cost)}</b></span>
        <span>Paid <b>{money(b.Paid)}</b></span>
        {Number(b.Awaiting) > 0 && <span className="text-amber-700">Cash awaiting approval {money(b.Awaiting)}</span>}
      </div>
      <Table rows={b.travelers} columns={[
        { label: "Traveler", key: "Traveler_Name" },
        { label: "Passport", key: "Passport_No" },
        { label: "Seat", key: "Seat_No" },
        { label: "Hotel", render: (t) => (t.Hotel_Name ? `${t.Hotel_Name} (${t.Room_Type})` : "—") },
      ]} />
      <Table empty="No payments yet." rows={b.payments} columns={[
        { label: "Paid on", render: (x) => dateTime(x.Payment_Date) },
        { label: "Method", key: "Method" },
        { label: "Amount", render: (x) => money(x.Amount) },
        { label: "Status", render: (x) => <Badge>{x.Payment_Status}</Badge> },
      ]} />
      {b.schedules.map((s, i) => (
        <p key={i} className="text-slate-600">Pickup: <b>{s.Pickup_Point}</b>, {dateTime(s.Departure_Time)} ({s.Plate_No})</p>
      ))}
    </div>
  );
}
