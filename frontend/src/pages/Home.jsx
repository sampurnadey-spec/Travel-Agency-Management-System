import { useState } from "react";
import { Link } from "react-router-dom";
import { Clock, MapPin, Search, Users } from "lucide-react";
import { assetUrl, useApi } from "../api";
import { Loading, money } from "../components/ui";

export const GRADIENTS = ["from-teal-700 to-cyan-500", "from-indigo-700 to-sky-500", "from-emerald-800 to-lime-500", "from-rose-700 to-orange-400", "from-violet-700 to-fuchsia-500", "from-slate-800 to-teal-500"];

export default function Home() {
  const state = useApi("public/packages.php");
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("");
  const [sort, setSort] = useState("default");

  if (!state.data) return <Loading state={state} />;

  const countries = [...new Set(state.data.flatMap((p) => (p.Countries ?? "").split(", ").filter(Boolean)))];
  const shown = state.data
    .filter((p) => `${p.Package_Name} ${p.Places} ${p.Countries}`.toLowerCase().includes(search.toLowerCase()))
    .filter((p) => !country || (p.Countries ?? "").split(", ").includes(country));
  if (sort === "low") shown.sort((a, b) => a.Price - b.Price);
  if (sort === "high") shown.sort((a, b) => b.Price - a.Price);

  return (
    <>
      <section className="mb-8 rounded-3xl bg-gradient-to-br from-teal-900 via-teal-700 to-cyan-600 px-6 py-12 text-white sm:px-10">
        <h1 className="max-w-xl text-4xl font-bold tracking-tight">Where do you want to go next?</h1>
        <p className="mt-3 max-w-lg text-teal-100">Tour packages with transport and hotels, booked in one place.</p>
        <div className="mt-6 flex flex-wrap gap-3 text-slate-800">
          <div className="relative min-w-60 flex-1">
            <Search size={16} className="absolute left-3 top-3 text-slate-400" />
            <input className="input !pl-9" placeholder="Search by place or package" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="input !w-auto" aria-label="Country" value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">All countries</option>
            {countries.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className="input !w-auto" aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="default">Featured</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </div>
      </section>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <Link key={p.Package_ID} to={`/packages/${p.Package_ID}`} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
            <div className={`flex h-40 items-end bg-gradient-to-br bg-cover bg-center p-4 text-white ${GRADIENTS[p.Package_ID % GRADIENTS.length]}`}
              style={p.Image_Path ? { backgroundImage: `linear-gradient(to top, rgb(0 0 0 / .55), transparent 60%), url("${assetUrl(p.Image_Path)}")` } : undefined}>
              <span className="flex items-center gap-1 text-sm font-medium"><MapPin size={15} /> {p.Countries}</span>
            </div>
            <div className="p-5">
              <h2 className="font-semibold text-slate-900 group-hover:text-teal-800">{p.Package_Name}</h2>
              <p className="mt-1 line-clamp-1 text-sm text-slate-500">{p.Places}</p>
              <div className="mt-3 flex gap-4 text-sm text-slate-600">
                <span className="flex items-center gap-1"><Clock size={14} /> {p.Duration_Days} days</span>
                <span className="flex items-center gap-1"><Users size={14} /> {p.Seats_Left > 0 ? `${p.Seats_Left} seats left` : "Sold out"}</span>
              </div>
              <p className="mt-4 text-xl font-bold text-teal-800">{money(p.Price)} <span className="text-xs font-normal text-slate-500">per person</span></p>
            </div>
          </Link>
        ))}
      </div>
      {shown.length === 0 && <p className="py-12 text-center text-slate-500">No packages match your search.</p>}
    </>
  );
}
