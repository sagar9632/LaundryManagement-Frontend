import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Package,
  IndianRupee,
  Layers,
  History,
  Tag,
  Trash2
} from "lucide-react";

import api from "../../services/api";
import ServiceModal from "./ServiceModal";
import RateModal from "./RateModal";
import "./Services.css";

function formatDate(value) {
  if (!value) return "-";
  return String(value).slice(0, 10);
}

function formatAmount(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export default function Services() {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const [showServiceModal, setShowServiceModal] = useState(false);
  const [selectedService, setSelectedService] = useState(null);

  const loadData = async () => {
    try {
      setPageError("");

      const [categoryResponse, serviceResponse] = await Promise.all([
        api.get("/services/categories"),
        api.get("/services")
      ]);

      setCategories(categoryResponse.data?.data || []);
      setServices(serviceResponse.data?.data || []);
    } catch (error) {
      console.error(
        "Services Load Error:",
        error.response?.data || error
      );

      setPageError(
        error.response?.data?.message ||
        "Unable to load services. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredServices = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return services.filter((service) => {
      const matchesSearch =
        !keyword ||
        service.service_name?.toLowerCase().includes(keyword) ||
        service.category_name?.toLowerCase().includes(keyword);

      const matchesCategory =
        categoryFilter === "ALL" ||
        String(service.category_id) === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [services, search, categoryFilter]);

  const totalRates = services.reduce(
    (total, service) => total + (service.rates?.length || 0),
    0
  );

  const handleServiceCreated = async () => {
    await loadData();
    setShowServiceModal(false);
  };

  const handleRateUpdated = async () => {
    await loadData();
  };
    const handleDeleteService = async (service) => {
    const confirmed = window.confirm(
        `Are you sure you want to delete "${service.service_name}"?\n\nThis service will be deactivated. Existing orders and rate history will remain safe.`
    );

    if (!confirmed) return;

    try {
        setPageError("");

        await api.delete(`/services/${service.id}`);

        await loadData();

    } catch (error) {
        console.error(
        "Delete Service Error:",
        error.response?.data || error
        );

        setPageError(
        error.response?.data?.message ||
        "Unable to delete service."
        );
    }
    };
  return (
    <div className="services-page">

      {/* Page Header */}
      <div className="services-page-header">
        <div>
          <h1>Services & Rates</h1>
          <p>Manage laundry services, billing types and pricing.</p>
        </div>

        <div className="services-header-actions">
          <button
            className="services-refresh-btn"
            onClick={loadData}
            title="Refresh"
            type="button"
          >
            <RefreshCw size={17} />
          </button>

          <button
            className="services-primary-btn"
            onClick={() => setShowServiceModal(true)}
            type="button"
          >
            <Plus size={18} />
            Add Service
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="services-stats">

        <div className="service-stat-card">
          <div className="service-stat-icon blue">
            <Package size={21} />
          </div>
          <div>
            <span>Total Services</span>
            <h3>{services.length}</h3>
          </div>
        </div>

        <div className="service-stat-card">
          <div className="service-stat-icon purple">
            <Layers size={21} />
          </div>
          <div>
            <span>Categories</span>
            <h3>{categories.length}</h3>
          </div>
        </div>

        <div className="service-stat-card">
          <div className="service-stat-icon green">
            <IndianRupee size={21} />
          </div>
          <div>
            <span>Configured Rates</span>
            <h3>{totalRates}</h3>
          </div>
        </div>

      </div>

      {/* Service Table Card */}
      <div className="services-content-card">

        <div className="services-toolbar">
          <div>
            <h2>All Services</h2>
            <p>View and manage your service pricing.</p>
          </div>

          <div className="services-filters">

            <div className="services-search">
              <Search size={17} />
              <input
                type="text"
                placeholder="Search services..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="ALL">All Categories</option>

              {categories.map((category) => (
                <option
                  key={category.id}
                  value={String(category.id)}
                >
                  {category.category_name}
                </option>
              ))}
            </select>

          </div>
        </div>

        {pageError && (
          <div className="services-error">
            {pageError}
            <button type="button" onClick={loadData}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="services-loading">
            <RefreshCw className="services-spinner" size={22} />
            <span>Loading services...</span>
          </div>
        ) : (
          <div className="services-table-wrapper">
            <table className="services-table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Category</th>
                  <th>ITEM Rate</th>
                  <th>KG Rate</th>
                  <th>Last Effective Date</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredServices.map((service) => {
                  const itemRate = service.rates?.find(
                    (rate) => rate.billing_type === "ITEM"
                  );

                  const kgRate = service.rates?.find(
                    (rate) => rate.billing_type === "KG"
                  );

                  const dates = (service.rates || [])
                    .map((rate) => formatDate(rate.effective_from))
                    .sort()
                    .reverse();

                  return (
                    <tr key={service.id}>

                      <td>
                        <div className="service-name-cell">
                          <div className="service-name-icon">
                            <Tag size={17} />
                          </div>

                          <div>
                            <strong>{service.service_name}</strong>
                            <span>
                              {service.description || "No description"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="service-category-badge">
                          {service.category_name}
                        </span>
                      </td>

                      <td>
                        {itemRate ? (
                          <strong className="service-rate">
                            ₹{formatAmount(itemRate.rate)}
                            <small> / item</small>
                          </strong>
                        ) : (
                          <span className="service-not-configured">Not set</span>
                        )}
                      </td>

                      <td>
                        {kgRate ? (
                          <strong className="service-rate">
                            ₹{formatAmount(kgRate.rate)}
                            <small> / kg</small>
                          </strong>
                        ) : (
                          <span className="service-not-configured">Not set</span>
                        )}
                      </td>

                      <td>
                        <span className="service-date">
                          {dates[0] || "Not configured"}
                        </span>
                      </td>

                     <td>
                        <div className="service-action-buttons">

                            <button
                            className="service-history-btn"
                            type="button"
                            onClick={() => setSelectedService(service)}
                            >
                            <History size={16} />
                            Manage Rates
                            </button>

                            <button
                            className="service-delete-btn"
                            type="button"
                            title="Delete Service"
                            onClick={() => handleDeleteService(service)}
                            >
                            <Trash2 size={16} />
                            </button>

                        </div>
                    </td>

                    </tr>
                  );
                })}

                {filteredServices.length === 0 && (
                  <tr>
                    <td colSpan="6">
                      <div className="services-empty">
                        <Package size={32} />
                        <strong>No services found</strong>
                        <span>
                          {search || categoryFilter !== "ALL"
                            ? "Try changing your search or category filter."
                            : "Add your first service to get started."}
                        </span>
                      </div>
                    </td>
                  </tr>
                )}

              </tbody>
            </table>
          </div>
        )}

        <div className="services-table-footer">
          Showing {filteredServices.length} of {services.length} services
        </div>

      </div>

      {/* Add Service Modal */}
      {showServiceModal && (
        <ServiceModal
          categories={categories}
          onClose={() => setShowServiceModal(false)}
          onCreated={handleServiceCreated}
        />
      )}

      {/* Manage Rates Modal */}
      {selectedService && (
        <RateModal
          service={selectedService}
          onClose={() => setSelectedService(null)}
          onUpdated={handleRateUpdated}
        />
      )}

    </div>
  );
}