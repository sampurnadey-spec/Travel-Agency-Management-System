import { useApi } from "../../api";
import { Loading, PageHeader, Table, money } from "../../components/ui";

export default function Dashboard() {
  const state = useApi("admin/reports.php");
  if (!state.data) return <Loading state={state} />;
  const { stats, reports } = state.data;
  const cards = [
    ["Revenue", money(stats.revenue)], ["Active bookings", stats.active_bookings], ["Pending payments", stats.pending_payments],
    ["Customers", stats.customers], ["Packages", stats.packages],
  ];
  const label = (key) => key.replaceAll("_", " ");

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Live figures and SQL reports." />
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {cards.map(([name, value]) => <div key={name} className="card !p-4"><p className="text-xs text-slate-500">{name}</p><p className="text-xl font-bold text-teal-800">{value}</p></div>)}
      </div>
      {reports.map((r) => (
        <section key={r.title} className="mb-8">
          <h2 className="text-lg font-semibold">{r.title}</h2>
          <p className="mb-2 text-sm text-slate-500">{r.note}</p>
          <Table rows={r.rows} columns={Object.keys(r.rows[0] ?? {}).map((key) => ({ label: label(key), key }))} />
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer text-teal-700">Show SQL</summary>
            <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs text-slate-100">{r.sql}</pre>
          </details>
        </section>
      ))}
    </>
  );
}
