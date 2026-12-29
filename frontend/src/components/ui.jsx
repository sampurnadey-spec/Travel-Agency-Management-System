import { X } from "lucide-react";

export const money = (n) => "৳" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const date = (s) => new Date(s.replace(" ", "T")).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const dateTime = (s) => new Date(s.replace(" ", "T")).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

const COLORS = {
  Confirmed: "bg-emerald-100 text-emerald-800", Completed: "bg-sky-100 text-sky-800", Active: "bg-emerald-100 text-emerald-800",
  Available: "bg-emerald-100 text-emerald-800", Pending: "bg-amber-100 text-amber-800", Maintenance: "bg-amber-100 text-amber-800",
  Cancelled: "bg-rose-100 text-rose-800", Blocked: "bg-rose-100 text-rose-800", Failed: "bg-rose-100 text-rose-800",
  Refunded: "bg-violet-100 text-violet-800", Retired: "bg-slate-200 text-slate-700",
};

export function Badge({ children }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${COLORS[children] ?? "bg-slate-100 text-slate-700"}`}>{children}</span>;
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function Alert({ children, tone = "error" }) {
  if (!children) return null;
  const style = tone === "error" ? "border-rose-200 bg-rose-50 text-rose-800" : "border-emerald-200 bg-emerald-50 text-emerald-800";
  return <div role="alert" className={`mb-4 rounded-lg border px-4 py-3 text-sm ${style}`}>{children}</div>;
}

export function Loading({ state }) {
  if (state.loading) return <p className="py-16 text-center text-slate-500">Loading…</p>;
  return <Alert>{state.error}</Alert>;
}

export function Table({ columns, rows, empty = "Nothing here yet." }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>{columns.map((c) => <th key={c.label} className="px-4 py-3 font-semibold">{c.label}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r, i) => (
            <tr key={i} className="hover:bg-slate-50">
              {columns.map((c) => <td key={c.label} className="px-4 py-3 align-middle">{c.render ? c.render(r) : r[c.key] ?? "—"}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="py-8 text-center text-sm text-slate-500">{empty}</p>}
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-20 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4">
      <div role="dialog" aria-label={title} className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="cursor-pointer text-slate-400 hover:text-slate-700"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// A form input described by { name, label, type, options }.
export function Field({ field, value, onChange, disabled }) {
  const { name, label, type = "text", options, wide, ...rest } = field;
  const props = { id: name, name, disabled, className: "input", value: value ?? "", onChange: (e) => onChange(name, e.target.value) };

  if (type === "checkbox") {
    return (
      <label className="flex items-center gap-2 self-end py-2 text-sm font-medium">
        <input type="checkbox" checked={!!Number(value)} onChange={(e) => onChange(name, e.target.checked ? 1 : 0)} /> {label}
      </label>
    );
  }
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label className="label" htmlFor={name}>{label}</label>
      {type === "select" ? (
        <select {...props} required>
          <option value="">Choose…</option>
          {options.map((o) => {
            const [v, text] = Array.isArray(o) ? o : [o, o];
            return <option key={v} value={v}>{text}</option>;
          })}
        </select>
      ) : (
        <input {...props} {...rest} type={type} required={rest.required ?? true} />
      )}
    </div>
  );
}
