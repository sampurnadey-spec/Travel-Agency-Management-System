import { useApi } from "../../api";
import { Badge, Loading, PageHeader, Table, dateTime, money } from "../../components/ui";

export default function Payments() {
  const state = useApi("customer/payments.php");
  if (!state.data) return <Loading state={state} />;
  return (
    <>
      <PageHeader title="Payment history" />
      <Table empty="No payments yet." rows={state.data} columns={[
        { label: "Date", render: (x) => dateTime(x.Payment_Date) },
        { label: "Booking", render: (x) => `#${x.Booking_ID} ${x.Package_Name}` },
        { label: "Method", render: (x) => (x.Last_4_Digit ? `${x.Method} •••• ${x.Last_4_Digit}` : x.Method) },
        { label: "Amount", render: (x) => money(x.Amount) },
        { label: "Status", render: (x) => <Badge>{x.Payment_Status}</Badge> },
      ]} />
    </>
  );
}
