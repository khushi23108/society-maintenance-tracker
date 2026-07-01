import { useState } from "react";
import { api } from "../api/client";

const CATEGORIES = ["Plumbing", "Electrical", "Elevator", "Cleanliness", "Security", "Parking", "Other"];

export default function RaiseComplaintForm({ onCreated }) {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const form = new FormData();
      form.append("category", category);
      form.append("description", description);
      if (photo) form.append("photo", photo);
      const created = await api.postForm("/api/complaints", form);
      setDescription("");
      setPhoto(null);
      e.target.reset?.();
      onCreated(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit} style={{ marginBottom: 24 }}>
      <h3 style={{ marginBottom: 14 }}>Raise a complaint</h3>
      {error && <div className="error-banner">{error}</div>}
      <div className="field">
        <label htmlFor="category">Category</label>
        <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="description">What's going on?</label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the issue with as much detail as helps the admin act on it."
          required
        />
      </div>
      <div className="field">
        <label htmlFor="photo">Photo (optional)</label>
        <input id="photo" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0] || null)} />
      </div>
      <button className="btn btn-primary" type="submit" disabled={loading}>
        {loading ? "Submitting…" : "Submit complaint"}
      </button>
    </form>
  );
}
