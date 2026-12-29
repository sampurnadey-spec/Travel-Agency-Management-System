import CrudPage from "../../components/CrudPage";
import { Badge } from "../../components/ui";

export default function Vehicles() {
  return (
    <CrudPage title="Vehicles and drivers" subtitle="Route management" endpoint="admin/vehicles.php" idKey="Plate_No"
      columns={[
        { label: "Plate", key: "Plate_No" },
        { label: "Type", key: "Vehicle_Type" },
        { label: "Seats", key: "Seat_Capacity" },
        { label: "Driver", key: "Driver_Name" },
        { label: "Rating", key: "Driver_Rating" },
        { label: "Status", render: (v) => <Badge>{v.Status}</Badge> },
      ]}
      fields={[
        { name: "Plate_No", label: "Plate number" },
        { name: "Vehicle_Type", label: "Vehicle type" },
        { name: "Seat_Capacity", label: "Seat capacity", type: "number", min: 1 },
        { name: "Status", label: "Status", type: "select", options: ["Available", "Maintenance", "Retired"] },
        { name: "Driver_Name", label: "Driver name" },
        { name: "Driver_Rating", label: "Driver rating (0-5)", type: "number", min: 0, max: 5, step: "0.1" },
      ]} />
  );
}
