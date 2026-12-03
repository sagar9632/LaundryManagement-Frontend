import { useEffect, useState } from "react";
import {
  X,
  History,
  Plus,
  IndianRupee,
  LoaderCircle,
  RefreshCw,
  Trash2
} from "lucide-react";

import api from "../../services/api";

function getToday() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return "-";

  const dateString = String(value).slice(0, 10);
  const [year, month, day] = dateString.split("-");

  return `${day}-${month}-${year}`;
}

function formatAmount(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export default function RateModal({
  service,
  onClose,
  onUpdated
}) {
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    billing_type: "ITEM",
    rate: "",
    effective_from: getToday()
  });

  const loadRates = async () => {
    try {
      setError("");

      const response = await api.get(
        `/services/${service.id}/rates`
      );

      setRates(response.data?.data || []);
    } catch (err) {
      console.error(
        "Rate History Error:",
        err.response?.data || err
      );

      setError(
        err.response?.data?.message ||
        "Unable to load rate history."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRates();
  }, [service.id]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.rate || Number(form.rate) <= 0) {
      setError("Please enter a valid rate.");
      return;
    }

    if (!form.effective_from) {
      setError("Please select an effective date.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await api.post(`/services/${service.id}/rates`, {
        billing_type: form.billing_type,
        rate: form.rate,
        effective_from: form.effective_from
      });

      setSuccess("New rate added successfully.");

      setForm((previous) => ({
        ...previous,
        rate: ""
      }));

      await loadRates();
      await onUpdated();
    } catch (err) {
      console.error(
        "Add Rate Error:",
        err.response?.data || err
      );

      setError(
        err.response?.data?.message ||
        "Unable to add service rate."
      );
    } finally {
      setSaving(false);
    }
  };

  const currentRates = ["ITEM", "KG"].map((type) => {
    const current = rates
      .filter(
        (rate) =>
          rate.billing_type === type &&
          rate.is_active === 1 &&
          String(rate.effective_from).slice(0, 10) <= getToday()
      )
      .sort((a, b) => {
        const dateCompare = String(b.effective_from)
          .localeCompare(String(a.effective_from));

        return dateCompare || Number(b.id) - Number(a.id);
      })[0];

    return {
      type,
      rate: current
    };
  });
    const handleDeleteRate = async (rate) => {
    const confirmed = window.confirm(
        `Are you sure you want to deactivate this ${rate.billing_type} rate of ₹${rate.rate}?\n\nThe rate will remain in history as inactive.`
    );

    if (!confirmed) return;

    try {
        setError("");
        setSuccess("");

        await api.delete(
        `/services/${service.id}/rates/${rate.id}`
        );

        setSuccess("Rate deactivated successfully.");

        await loadRates();
        await onUpdated();

    } catch (err) {
        console.error(
        "Delete Rate Error:",
        err.response?.data || err
        );

        setError(
        err.response?.data?.message ||
        "Unable to deactivate rate."
        );
    }
    };
  return (
    <div className="service-modal-overlay" onMouseDown={onClose}>
      <div
        className="service-modal rate-modal"
        onMouseDown={(e) => e.stopPropagation()}
      >

        {/* Header */}
        <div className="service-modal-header">
          <div>
            <h2>Manage Service Rates</h2>
            <p>{service.service_name} · {service.category_name}</p>
          </div>

          <button
            className="service-modal-close"
            type="button"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        {/* Current Rates */}
        <div className="current-rates-section">
          <h3>Current Rates</h3>

          <div className="current-rates-grid">
            {currentRates.map(({ type, rate }) => (
              <div className="current-rate-card" key={type}>
                <span>{type === "ITEM" ? "Per Item" : "Per KG"}</span>

                <strong>
                  {rate
                    ? `₹${formatAmount(rate.rate)}`
                    : "Not Set"}
                </strong>

                {rate && (
                  <small>
                    Effective: {formatDate(rate.effective_from)}
                  </small>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Add Rate Form */}
        <form className="rate-form" onSubmit={handleSubmit}>
          <h3>
            <Plus size={17} />
            Add New Rate
          </h3>

          <div className="rate-form-grid">

            <div className="service-form-group">
              <label>Billing Type <span>*</span></label>

              <select
                name="billing_type"
                value={form.billing_type}
                onChange={handleChange}
              >
                <option value="ITEM">Per Item</option>
                <option value="KG">Per KG</option>
              </select>
            </div>

            <div className="service-form-group">
              <label>Rate (₹) <span>*</span></label>

              <div className="rate-input-wrapper">
                <IndianRupee size={16} />
                <input
                  type="number"
                  name="rate"
                  value={form.rate}
                  onChange={handleChange}
                  placeholder="Enter rate"
                  min="0.01"
                  max="9999999999.99"
                  step="0.01"
                  required
                />
              </div>
            </div>

            <div className="service-form-group">
              <label>Effective From <span>*</span></label>

              <input
                type="date"
                name="effective_from"
                value={form.effective_from}
                onChange={handleChange}
                required
              />
            </div>

          </div>

          <p className="rate-form-note">
            Previous rates will be preserved in rate history.
          </p>

          {error && (
            <div className="service-form-error">{error}</div>
          )}

          {success && (
            <div className="service-form-success">{success}</div>
          )}

          <div className="rate-submit-row">
            <button
              type="submit"
              className="services-primary-btn"
              disabled={saving}
            >
              {saving ? (
                <>
                  <LoaderCircle className="services-spinner" size={17} />
                  Saving...
                </>
              ) : (
                <>
                  <Plus size={17} />
                  Add Rate
                </>
              )}
            </button>
          </div>
        </form>

        {/* Rate History */}
        <div className="rate-history-section">
          <div className="rate-history-heading">
            <h3>
              <History size={18} />
              Rate History
            </h3>

            <button
              type="button"
              className="rate-refresh-btn"
              onClick={loadRates}
              title="Refresh history"
            >
              <RefreshCw size={16} />
            </button>
          </div>

          {loading ? (
            <div className="services-loading">
              <RefreshCw className="services-spinner" size={20} />
              Loading rate history...
            </div>
          ) : rates.length === 0 ? (
            <div className="rate-empty">
              No rate history available.
            </div>
          ) : (
            <div className="rate-history-table-wrapper">
              <table className="rate-history-table">
                <thead>
                  <tr>
                    <th>Billing Type</th>
                    <th>Rate</th>
                    <th>Effective From</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                    {rates.map((rate) => (
                        <tr key={rate.id}>
                        <td>
                            <span className={`billing-type-badge ${rate.billing_type.toLowerCase()}`}>
                            {rate.billing_type}
                            </span>
                        </td>

                        <td>
                            <strong>₹{formatAmount(rate.rate)}</strong>
                        </td>

                        <td>{formatDate(rate.effective_from)}</td>

                        <td>
                            <span className={
                            Number(rate.is_active) === 1
                                ? "rate-status-active"
                                : "rate-status-inactive"
                            }>
                            {Number(rate.is_active) === 1 ? "Active" : "Inactive"}
                            </span>
                        </td>

                        <td>
                            {Number(rate.is_active) === 1 ? (
                            <button
                                type="button"
                                className="rate-delete-btn"
                                title="Deactivate Rate"
                                onClick={() => handleDeleteRate(rate)}
                            >
                                <Trash2 size={15} />
                            </button>
                            ) : (
                            <span className="rate-deleted-label">Deleted</span>
                            )}
                        </td>
                        </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="service-modal-bottom">
          <button
            type="button"
            className="service-cancel-btn"
            onClick={onClose}
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}