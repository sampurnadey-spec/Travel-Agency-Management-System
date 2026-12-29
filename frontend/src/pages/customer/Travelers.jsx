import CrudPage from "../../components/CrudPage";

export default function Travelers() {
  return (
    <CrudPage title="Saved travelers" subtitle="People you can add to a booking." endpoint="customer/travelers.php" idKey="Traveler_ID"
      columns={[{ label: "Name", key: "Traveler_Name" }, { label: "Passport", key: "Passport_No" }]}
      fields={[{ name: "Traveler_Name", label: "Name" }, { name: "Passport_No", label: "Passport number" }]} />
  );
}
