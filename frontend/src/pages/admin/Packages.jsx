import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api, assetUrl, upload, useApi } from "../../api";
import { Alert, Field, Loading, Modal, PageHeader, Table, money } from "../../components/ui";

const FIELDS = [
  { name: "Package_Name", label: "Package name", wide: true },
  { name: "Price", label: "Price per person (BDT)", type: "number", min: 0, step: "0.01" },
  { name: "Duration_Days", label: "Duration (days)", type: "number", min: 1 },
  { name: "Capacity", label: "Capacity (seats)", type: "number", min: 1, max: 200 },
];
const BLANK = { Country: "", Place_Name: "", Attractions: "" };

export default function Packages() {
  const list = useApi("admin/packages.php");
  const hotels = useApi("admin/accommodations.php");
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [file, setFile] = useState(null); // newly chosen picture
  const [preview, setPreview] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  if (!list.data || !hotels.data) return <Loading state={list.data ? hotels : list} />;

  const open = (p) => {
    setError("");
    setFile(null);
    setPreview(null);
    setRemoveImage(false);
    setForm(p ? structuredClone(p) : { destinations: [{ ...BLANK }], hotel_ids: [] });
  };
  const setDestination = (i, key, value) => setForm({ ...form, destinations: form.destinations.map((d, j) => (j === i ? { ...d, [key]: value } : d)) });
  const toggleHotel = (id) => setForm({ ...form, hotel_ids: form.hotel_ids.includes(id) ? form.hotel_ids.filter((h) => h !== id) : [...form.hotel_ids, id] });

  const choose = (e) => {
    const picked = e.target.files[0];
    if (!picked) return;
    if (picked.size > 3 * 1024 * 1024) { setError("The picture is too big (max 3 MB)."); e.target.value = ""; return; }
    setError("");
    setFile(picked);
    setRemoveImage(false);
    setPreview(URL.createObjectURL(picked));
  };

  // Save the package details first, then its picture.
  const save = async () => {
    try {
      const isNew = !form.Package_ID;
      const data = await api("admin/packages.php", isNew ? "POST" : "PUT", form);
      const id = isNew ? Math.max(...data.map((p) => p.Package_ID)) : form.Package_ID;
      if (isNew) setForm({ ...form, Package_ID: id }); // a retry after a failed upload edits instead of duplicating
      if (file) await upload("admin/package_image.php", { package_id: id, image: file });
      else if (removeImage) await api("admin/package_image.php", "DELETE", { Package_ID: id });
      list.setData(await api("admin/packages.php"));
      setForm(null);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  const send = async (method, body) => {
    try {
      list.setData(await api("admin/packages.php", method, body));
      setForm(null);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <PageHeader title="Tour packages" subtitle="Each package has destinations and hotel options.">
        <button className="btn-primary" onClick={() => open(null)}><Plus size={16} /> Add package</button>
      </PageHeader>
      {!form && <Alert>{error}</Alert>}
      <Table rows={list.data} columns={[
        { label: "Picture", render: (p) => (p.Image_Path ? <img src={assetUrl(p.Image_Path)} alt="" className="h-10 w-16 rounded object-cover" /> : "—") },
        { label: "Name", key: "Package_Name" },
        { label: "Places", render: (p) => p.destinations.map((d) => d.Place_Name).join(", ") },
        { label: "Days", key: "Duration_Days" },
        { label: "Seats", key: "Capacity" },
        { label: "Price", render: (p) => money(p.Price) },
        { label: "Actions", render: (p) => (
          <div className="flex gap-2">
            <button className="btn-outline !px-2" aria-label="Edit" onClick={() => open(p)}><Pencil size={15} /></button>
            <button className="btn-danger !px-2" aria-label="Delete" onClick={() => window.confirm("Delete this package?") && send("DELETE", { Package_ID: p.Package_ID })}><Trash2 size={15} /></button>
          </div>
        ) },
      ]} />

      {form && (
        <Modal title={form.Package_ID ? "Edit package" : "Add package"} onClose={() => setForm(null)}>
          <Alert>{error}</Alert>
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => <Field key={f.name} field={f} value={form[f.name]} onChange={(n, v) => setForm({ ...form, [n]: v })} />)}

            <div className="sm:col-span-2">
              <p className="label">Picture (JPG, PNG or WebP, up to 3 MB)</p>
              {(preview || (form.Image_Path && !removeImage)) && (
                <img src={preview ?? assetUrl(form.Image_Path)} alt="Package preview" className="mb-2 h-36 w-full rounded-xl object-cover" />
              )}
              <div className="flex flex-wrap items-center gap-3">
                <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Package picture" onChange={choose} className="text-sm" />
                {(preview || form.Image_Path) && !removeImage && (
                  <button type="button" className="btn-danger" onClick={() => { setFile(null); setPreview(null); setRemoveImage(true); }}>Remove picture</button>
                )}
              </div>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <p className="label">Destinations</p>
              {form.destinations.map((d, i) => (
                <div key={i} className="flex flex-wrap gap-2 sm:flex-nowrap">
                  {Object.keys(BLANK).map((key) => <input key={key} className="input" required placeholder={key.replace("_", " ")} aria-label={key.replace("_", " ")} value={d[key]} onChange={(e) => setDestination(i, key, e.target.value)} />)}
                  <button type="button" className="btn-danger !px-2" aria-label="Remove destination" disabled={form.destinations.length === 1} onClick={() => setForm({ ...form, destinations: form.destinations.filter((_, j) => j !== i) })}><Trash2 size={15} /></button>
                </div>
              ))}
              <button type="button" className="btn-outline" onClick={() => setForm({ ...form, destinations: [...form.destinations, { ...BLANK }] })}><Plus size={15} /> Add destination</button>
            </div>

            <div className="sm:col-span-2">
              <p className="label">Hotels</p>
              <div className="grid gap-1 sm:grid-cols-2">
                {hotels.data.map((h) => (
                  <label key={h.Accommodation_ID} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={form.hotel_ids.includes(h.Accommodation_ID)} onChange={() => toggleHotel(h.Accommodation_ID)} />
                    {h.Hotel_Name} ({h.Room_Type})
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" className="btn-outline" onClick={() => setForm(null)}>Cancel</button>
              <button className="btn-primary">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
