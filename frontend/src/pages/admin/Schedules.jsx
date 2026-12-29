import { useApi } from "../../api";
import CrudPage from "../../components/CrudPage";
import { Loading, dateTime } from "../../components/ui";

export default function Schedules() {
  const packages = useApi("admin/packages.php");
  const vehicles = useApi("admin/vehicles.php");
  if (!packages.data || !vehicles.data) return <Loading state={packages.data ? vehicles : packages} />;

  return (
    <CrudPage title="Travel schedules" endpoint="admin/schedules.php" idKey="Schedule_ID"
      columns={[
        { label: "Package", key: "Package_Name" },
        { label: "Pickup", key: "Pickup_Point" },
        { label: "Departure", render: (s) => dateTime(s.Departure_Time) },
        { label: "Arrival", render: (s) => dateTime(s.Arrival_Time) },
        { label: "Vehicle", render: (s) => `${s.Vehicle_Type} (${s.Plate_No})` },
        { label: "Driver", key: "Driver_Name" },
      ]}
      fields={[
        { name: "Package_ID", label: "Package", type: "select", options: packages.data.map((p) => [p.Package_ID, p.Package_Name]) },
        { name: "Plate_No", label: "Vehicle", type: "select", options: vehicles.data.map((v) => [v.Plate_No, `${v.Vehicle_Type} · ${v.Plate_No} (${v.Status})`]) },
        { name: "Pickup_Point", label: "Pickup point", wide: true },
        { name: "Departure_Time", label: "Departure", type: "datetime-local" },
        { name: "Arrival_Time", label: "Arrival", type: "datetime-local" },
      ]} />
  );
}
