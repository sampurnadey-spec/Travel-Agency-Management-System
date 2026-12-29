import CrudPage from "../../components/CrudPage";
import { Badge, money } from "../../components/ui";

export default function Hotels() {
  return (
    <CrudPage title="Accommodation" endpoint="admin/accommodations.php" idKey="Accommodation_ID" defaults={{ Is_Available: 1 }}
      columns={[
        { label: "Hotel", key: "Hotel_Name" },
        { label: "Address", key: "Address" },
        { label: "Stars", key: "Star_Rating" },
        { label: "Room", key: "Room_Type" },
        { label: "Capacity", key: "Capacity" },
        { label: "Per night", render: (h) => money(h.Price_Per_Night) },
        { label: "Status", render: (h) => <Badge>{h.Is_Available ? "Available" : "Retired"}</Badge> },
      ]}
      fields={[
        { name: "Hotel_Name", label: "Hotel name" },
        { name: "Contact_No", label: "Contact number" },
        { name: "Address", label: "Address", wide: true },
        { name: "Star_Rating", label: "Star rating (1-5)", type: "number", min: 1, max: 5 },
        { name: "Room_Type", label: "Room type" },
        { name: "Capacity", label: "Guest capacity", type: "number", min: 1 },
        { name: "Price_Per_Night", label: "Price per guest per night", type: "number", min: 0, step: "0.01" },
        { name: "Is_Available", label: "Available for booking", type: "checkbox" },
      ]} />
  );
}
