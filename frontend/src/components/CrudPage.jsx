import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api, useApi } from "../api";
import { Alert, Field, Loading, Modal, PageHeader, Table } from "./ui";

// Reusable list + add / edit / delete screen. Each page only describes its columns and fields.
export default function CrudPage({ title, subtitle, endpoint, idKey, columns, fields, defaults = {} }) {
  const list = useApi(endpoint);
  const [form, setForm] = useState(null); // null = closed
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  const open = (row) => {
    setError("");
    setEditing(!!row);
    setForm(row ? { ...row } : { ...defaults });
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      list.setData(await api(endpoint, editing ? "PUT" : "POST", form));
      setForm(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (row) => {
    if (!window.confirm("Delete this record?")) return;
    try {
      list.setData(await api(endpoint, "DELETE", { [idKey]: row[idKey] }));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  if (!list.data) return <Loading state={list} />;

  const actions = {
    label: "Actions",
    render: (row) => (
      <div className="flex gap-2">
        <button className="btn-outline !px-2" onClick={() => open(row)} aria-label="Edit"><Pencil size={15} /></button>
        <button className="btn-danger !px-2" onClick={() => remove(row)} aria-label="Delete"><Trash2 size={15} /></button>
      </div>
    ),
  };

  return (
    <>
      <PageHeader title={title} subtitle={subtitle}>
        <button className="btn-primary" onClick={() => open(null)}><Plus size={16} /> Add new</button>
      </PageHeader>
      {!form && <Alert>{error}</Alert>}
      <Table columns={[...columns, actions]} rows={list.data} />
      {form && (
        <Modal title={editing ? `Edit record` : `Add new`} onClose={() => setForm(null)}>
          <Alert>{error}</Alert>
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => (
              <Field key={f.name} field={f} value={form[f.name]} disabled={editing && f.name === idKey}
                onChange={(name, value) => setForm((old) => ({ ...old, [name]: value }))} />
            ))}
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
