import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Bus, Hotel, MapPin, Plus, Star, Trash2 } from "lucide-react";
import { api, assetUrl, useApi } from "../api";
import { useAuth } from "../context/AuthContext";
import { Alert, Loading, dateTime, money } from "../components/ui";
import { GRADIENTS } from "./Home";

export default function PackageDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const state = useApi(`public/packages.php?id=${id}`);
  const p = state.data;

  if (!p) return <Loading state={state} />;

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-6 lg:col-span-3">
        <div className={`rounded-2xl bg-gradient-to-br bg-cover bg-center p-8 text-white ${p.Image_Path ? "pt-40" : ""} ${GRADIENTS[p.Package_ID % GRADIENTS.length]}`}
          style={p.Image_Path ? { backgroundImage: `linear-gradient(to top, rgb(0 0 0 / .65), transparent 70%), url("${assetUrl(p.Image_Path)}")` } : undefined}>
          <h1 className="text-3xl font-bold">{p.Package_Name}</h1>
          <p className="mt-2">{p.Duration_Days} days · {p.Seats_Left} of {p.Capacity} seats left · {money(p.Price)} per person</p>
        </div>

        <section className="card">
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><MapPin size={18} /> Destinations</h2>
          <ul className="space-y-2 text-sm">
            {p.destinations.map((d, i) => <li key={i}><b>{d.Place_Name}</b>, {d.Country} <span className="text-slate-500">· {d.Attractions}</span></li>)}
          </ul>
        </section>

        <section className="card">
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><Hotel size={18} /> Hotels</h2>
          {p.hotels.length === 0 && <p className="text-sm text-slate-500">No hotel options for this package.</p>}
          <ul className="space-y-3 text-sm">
            {p.hotels.map((h) => (
              <li key={h.Accommodation_ID} className="flex justify-between gap-4">
                <div>
                  <p className="flex items-center gap-1 font-medium">{h.Hotel_Name} · {h.Star_Rating}<Star size={13} className="fill-amber-400 text-amber-400" /></p>
                  <p className="text-slate-500">{h.Room_Type} · {h.Address} · {h.Places_Left} places left</p>
                </div>
                <p className="whitespace-nowrap">{money(h.Price_Per_Night)} / night</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><Bus size={18} /> Travel schedule</h2>
          {p.schedules.length === 0 && <p className="text-sm text-slate-500">The schedule will be announced soon.</p>}
          <ul className="space-y-3 text-sm">
            {p.schedules.map((s) => (
              <li key={s.Schedule_ID}>
                <p className="font-medium">{s.Pickup_Point}</p>
                <p className="text-slate-500">{dateTime(s.Departure_Time)} → {dateTime(s.Arrival_Time)} · {s.Vehicle_Type} · Driver {s.Driver_Name} ({s.Driver_Rating}★)</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <aside className="lg:col-span-2">
        {user?.role === "customer" ? (
          <BookingForm key={p.Package_ID} p={p} />
        ) : (
          <div className="card text-center text-sm">
            <p className="mb-4 text-slate-600">{user ? "Admins cannot book packages." : "Log in to book this package."}</p>
            {!user && <Link to="/login" state={{ from: `/packages/${id}` }} className="btn-primary">Log in to book</Link>}
          </div>
        )}
      </aside>
    </div>
  );
}

function BookingForm({ p }) {
  const navigate = useNavigate();
  const saved = useApi("customer/travelers.php");
  const [lines, setLines] = useState([{ traveler_id: "", seat_no: "", accommodation_id: "" }]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!saved.data) return <Loading state={saved} />;

  const update = (i, key, value) => setLines(lines.map((l, j) => (j === i ? { ...l, [key]: value } : l)));

  // Preview only. The server calculates the real total.
  const nights = Math.max(p.Duration_Days - 1, 0);
  const hotelCost = lines.reduce((sum, l) => sum + nights * Number(p.hotels.find((h) => String(h.Accommodation_ID) === l.accommodation_id)?.Price_Per_Night ?? 0), 0);
  const subtotal = lines.length * Number(p.Price) + hotelCost;
  const discount = (subtotal * p.discount) / 100;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const booking = await api("customer/bookings.php", "POST", { package_id: p.Package_ID, travelers: lines });
      navigate(`/bookings/${booking.Booking_ID}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (p.Seats_Left <= 0) return <div className="card text-center font-medium">This package is sold out.</div>;

  return (
    <form onSubmit={submit} className="card space-y-4">
      <h2 className="text-lg font-semibold">Book this trip</h2>
      <Alert>{error}</Alert>
      {lines.map((line, i) => (
        <fieldset key={i} className="space-y-2 rounded-xl border border-slate-200 p-3">
          <div className="flex items-center justify-between text-sm font-medium">
            Traveler {i + 1}
            {lines.length > 1 && <button type="button" aria-label="Remove traveler" className="cursor-pointer text-rose-600" onClick={() => setLines(lines.filter((_, j) => j !== i))}><Trash2 size={15} /></button>}
          </div>
          <select className="input" required aria-label="Traveler" value={line.traveler_id} onChange={(e) => update(i, "traveler_id", e.target.value)}>
            <option value="">Choose traveler…</option>
            {saved.data.map((t) => <option key={t.Traveler_ID} value={t.Traveler_ID}>{t.Traveler_Name} ({t.Passport_No})</option>)}
          </select>
          <select className="input" required aria-label="Seat" value={line.seat_no} onChange={(e) => update(i, "seat_no", e.target.value)}>
            <option value="">Choose seat…</option>
            {p.seats.filter((s) => !p.taken_seats.includes(s)).map((s) => <option key={s}>{s}</option>)}
          </select>
          <select className="input" aria-label="Hotel" value={line.accommodation_id} onChange={(e) => update(i, "accommodation_id", e.target.value)}>
            <option value="">No hotel</option>
            {p.hotels.filter((h) => h.Places_Left > 0).map((h) => <option key={h.Accommodation_ID} value={h.Accommodation_ID}>{h.Hotel_Name} ({h.Room_Type})</option>)}
          </select>
        </fieldset>
      ))}
      <div className="flex flex-wrap justify-between gap-2">
        <button type="button" className="btn-outline" disabled={lines.length >= p.Seats_Left} onClick={() => setLines([...lines, { traveler_id: "", seat_no: "", accommodation_id: "" }])}><Plus size={15} /> Add traveler</button>
        <Link to="/travelers" className="self-center text-sm text-teal-700 underline">Manage travelers</Link>
      </div>
      <dl className="space-y-1 border-t border-slate-200 pt-3 text-sm">
        <div className="flex justify-between"><dt>Package × {lines.length}</dt><dd>{money(lines.length * p.Price)}</dd></div>
        <div className="flex justify-between"><dt>Hotel ({nights} nights)</dt><dd>{money(hotelCost)}</dd></div>
        {p.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Loyalty discount {p.discount}%</dt><dd>−{money(discount)}</dd></div>}
        <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{money(subtotal - discount)}</dd></div>
      </dl>
      <button className="btn-primary w-full" disabled={busy}>{busy ? "Booking…" : "Confirm booking"}</button>
    </form>
  );
}
