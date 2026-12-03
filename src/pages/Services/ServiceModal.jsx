import { useState } from "react";
import { X, Plus, LoaderCircle } from "lucide-react";
import api from "../../services/api";

export default function ServiceModal({
  categories,
  onClose,
  onCreated
}) {
  const [form, setForm] = useState({
    category_id: "",
    service_name: "",
    description: ""
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.category_id || !form.service_name.trim()) {
      setError("Please select a category and enter service name.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await api.post("/services", {
        category_id: form.category_id,
        service_name: form.service_name.trim(),
        description: form.description.trim()
      });

      await onCreated();
    } catch (err) {
      console.error(
        "Create Service Error:",
        err.response?.data || err
      );

      setError(
        err.response?.data?.message ||
        "Unable to create service."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="service-modal-overlay" onMouseDown={onClose}>
      <div
        className="service-modal"
        onMouseDown={(e) => e.stopPropagation()}
      >

        <div className="service-modal-header">
          <div>
            <h2>Add New Service</h2>
            <p>Create a service under an existing category.</p>
          </div>

          <button
            className="service-modal-close"
            type="button"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>

          <div className="service-form-group">
            <label>
              Service Category <span>*</span>
            </label>

            <select
              name="category_id"
              value={form.category_id}
              onChange={handleChange}
              required
            >
              <option value="">Select category</option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.category_name}
                </option>
              ))}
            </select>
          </div>

          <div className="service-form-group">
            <label>
              Service Name <span>*</span>
            </label>

            <input
              type="text"
              name="service_name"
              value={form.service_name}
              onChange={handleChange}
              placeholder="e.g. Wash & Iron"
              maxLength={150}
              required
            />
          </div>

          <div className="service-form-group">
            <label>Description</label>

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Enter service description..."
              maxLength={255}
              rows={3}
            />
          </div>

          {error && (
            <div className="service-form-error">
              {error}
            </div>
          )}

          <div className="service-modal-actions">
            <button
              type="button"
              className="service-cancel-btn"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="services-primary-btn"
              disabled={saving || categories.length === 0}
            >
              {saving ? (
                <>
                  <LoaderCircle className="services-spinner" size={17} />
                  Saving...
                </>
              ) : (
                <>
                  <Plus size={17} />
                  Create Service
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}