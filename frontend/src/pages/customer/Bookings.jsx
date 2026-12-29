import { Link } from "react-router-dom";
import { useApi } from "../../api";
import { Badge, Loading, PageHeader, Table, date, money } from "../../components/ui";

export default function Bookings() {
  const state = useApi("customer/bookings.php");
  if (!state.data) return <Loading state={state} />;
  return (
    <>
      <PageHeader title="My bookings" subtitle="Open a booking to pay or cancel." />
      <Table empty="You have no bookings yet." rows={state.data} columns={[
        { label: "#", key: "Booking_ID" },
        { label: "Package", key: "Package_Name" },
        { label: "Booked on", render: (r) => date(r.Booking_Date) },
        { label: "Travelers", key: "Num_Travelers" },
        { label: "Total", render: (r) => money(r.Total_Cost) },
        { label: "Paid", render: (r) => money(r.Paid) },
        { label: "Status", render: (r) => <Badge>{r.Booking_Status}</Badge> },
        { label: "", render: (r) => <Link className="btn-outline" to={`/bookings/${r.Booking_ID}`}>View</Link> },
      ]} />
    </>
  );
}
