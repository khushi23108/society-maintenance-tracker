const BASE = import.meta.env.VITE_API_URL || "";

function authHeaders() {
  const token = localStorage.getItem("smt_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handle(res) {
  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json() : null;
  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  get: (path) =>
    fetch(`${BASE}${path}`, { headers: { ...authHeaders() } }).then(handle),

  post: (path, body) =>
    fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify(body),
    }).then(handle),

  patch: (path, body) =>
    fetch(`${BASE}${path}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify(body),
    }).then(handle),

  // Multipart upload (raise complaint with a photo)
  postForm: (path, formData) =>
    fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { ...authHeaders() },
      body: formData,
    }).then(handle),

  fileUrl: (path) => (path ? `${BASE}${path}` : null),
};
