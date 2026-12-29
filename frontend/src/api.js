import { useCallback, useEffect, useState } from "react";

const BASE = import.meta.env.DEV ? "/travel-agency/api" : "../api";

// Every request goes through here. PHP answers { success, data } or { success, error }.
export async function api(path, method = "GET", body) {
  let response;
  try {
    response = await fetch(`${BASE}/${path}`, {
      method,
      credentials: "same-origin",
      headers: method === "GET" ? {} : { "Content-Type": "application/json" },
      body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
    });
  } catch {
    throw new Error("Cannot reach the server. Is Apache running?");
  }
  const json = await response.json().catch(() => null);
  if (!json) throw new Error("The server sent an invalid reply. Check that Apache and PHP are running.");
  if (!json.success) throw new Error(json.error);
  return json.data;
}

// Send a file (multipart form). The header tells the server this came from our own page.
export async function upload(path, fields) {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => form.append(key, value));
  let response;
  try {
    response = await fetch(`${BASE}/${path}`, { method: "POST", credentials: "same-origin", headers: { "X-Requested-With": "fetch" }, body: form });
  } catch {
    throw new Error("Cannot reach the server. Is Apache running?");
  }
  const json = await response.json().catch(() => null);
  if (!json) throw new Error("The upload failed. The picture may be too large for the server.");
  if (!json.success) throw new Error(json.error);
  return json.data;
}

// Address of an uploaded picture, e.g. "uploads/packages/ab12.jpg".
export const assetUrl = (path) => (import.meta.env.DEV ? `/travel-agency/${path}` : `../${path}`);

// Load data for a page and allow reloading it.
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: "", loading: true });

  const load = useCallback(() => {
    api(path)
      .then((data) => setState({ data, error: "", loading: false }))
      .catch((e) => setState({ data: null, error: e.message, loading: false }));
  }, [path]);

  useEffect(load, [load]);

  const setData = (data) => setState({ data, error: "", loading: false });
  return { ...state, reload: load, setData };
}
