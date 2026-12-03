
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Users,
  Pencil,
  Trash2,
  X,
  Phone,
  Mail
} from "lucide-react";
import api from "../../services/api";
import "./Customers.css";

const emptyForm = {
  name: "",
  mobile: "",
  email: "",
  address: "",
  notes: ""
};

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Fetch all customers
  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/customers");

      // Supports common API response formats
      const result = response.data?.data ?? response.data?.customers ?? response.data;

      setCustomers(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load customers."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Search customers
  const filteredCustomers = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return customers;

    return customers.filter((customer) =>
      [
        customer.name,
        customer.customer_code,
        customer.mobile,
        customer.email
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(keyword)
        )
    );
  }, [customers, search]);

  // Open add form
  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
    setError("");
  };

  // Open edit form
  const openEditModal = (customer) => {
    setEditingId(customer.id);

    setForm({
      name: customer.name || "",
      mobile: customer.mobile || "",
      email: customer.email || "",
      address: customer.address || "",
      notes: customer.notes || ""
    });

    setShowModal(true);
    setError("");
  };

  // Update form values
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Add or update customer
  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      if (editingId) {
        await api.put(`/customers/${editingId}`, form);
      } else {
        await api.post("/customers", form);
      }

      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);

      await fetchCustomers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save customer. Please check the details."
      );
    } finally {
      setSaving(false);
    }
  };

  // Soft delete customer
  const handleDelete = async (customer) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${customer.name}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      await api.delete(`/customers/${customer.id}`);
      await fetchCustomers();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete customer."
      );
    }
  };

  return (
    <div className="customers-page">

      <div className="customers-heading">
        <div>
          <h1>Customers</h1>
          <p>Manage your laundry business customers.</p>
        </div>

        <button className="customer-add-btn" onClick={openAddModal}>
          <Plus size={18} />
          Add Customer
        </button>
      </div>

      <div className="customer-summary">
        <div className="customer-summary-icon">
          <Users size={23} />
        </div>

        <div>
          <span>Total Customers</span>
          <h2>{customers.length}</h2>
        </div>
      </div>

      <div className="customer-table-card">

        <div className="customer-table-header">
          <div>
            <h3>All Customers</h3>
            <p>View and manage your customer records.</p>
          </div>

          <div className="customer-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search customers..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {error && (
          <div className="customer-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="customer-empty">
            Loading customers...
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="customer-empty">
            <Users size={35} />
            <h3>No customers found</h3>
            <p>
              {search
                ? "Try another search keyword."
                : "Add your first customer to get started."}
            </p>
          </div>
        ) : (
          <div className="customer-table-wrapper">
            <table className="customer-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Customer Code</th>
                  <th>Mobile</th>
                  <th>Email</th>
                  <th>Address</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className="customer-name-cell">
                        <div className="customer-avatar">
                          {customer.name?.charAt(0)?.toUpperCase() || "C"}
                        </div>
                        <strong>{customer.name}</strong>
                      </div>
                    </td>

                    <td>{customer.customer_code || "-"}</td>

                    <td>
                      <span className="customer-contact">
                        <Phone size={14} />
                        {customer.mobile || "-"}
                      </span>
                    </td>

                    <td>
                      <span className="customer-contact">
                        <Mail size={14} />
                        {customer.email || "-"}
                      </span>
                    </td>

                    <td>{customer.address || "-"}</td>

                    <td>
                      <div className="customer-actions">
                        <button
                          className="edit-action"
                          title="Edit customer"
                          onClick={() => openEditModal(customer)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          className="delete-action"
                          title="Delete customer"
                          onClick={() => handleDelete(customer)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Customer Modal */}
      {showModal && (
        <div className="customer-modal-overlay">
          <div className="customer-modal">

            <div className="customer-modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Customer" : "Add New Customer"}
                </h2>
                <p>Enter customer information below.</p>
              </div>

              <button
                className="modal-close-btn"
                onClick={() => setShowModal(false)}
                type="button"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="customer-form-grid">

                <div className="customer-form-group full-width">
                  <label>Customer Name *</label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter customer name"
                    required
                  />
                </div>

                <div className="customer-form-group">
                  <label>Mobile Number *</label>
                  <input
                    name="mobile"
                    type="tel"
                    value={form.mobile}
                    onChange={handleChange}
                    placeholder="Enter mobile number"
                    required
                  />
                </div>

                <div className="customer-form-group">
                  <label>Email Address</label>
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Enter email address"
                  />
                </div>

                <div className="customer-form-group full-width">
                  <label>Address</label>
                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Enter customer address"
                    rows="3"
                  />
                </div>

                <div className="customer-form-group full-width">
                  <label>Notes</label>
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    placeholder="Additional notes (optional)"
                    rows="2"
                  />
                </div>

              </div>

              {error && (
                <div className="customer-error">{error}</div>
              )}

              <div className="customer-modal-footer">
                <button
                  type="button"
                  className="customer-cancel-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="customer-add-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Customer"
                      : "Save Customer"}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
