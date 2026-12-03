
import { useEffect, useState } from "react";
import {
    Search,
    RefreshCw,
    ClipboardList,
    ChevronLeft,
    ChevronRight,
    CalendarDays,
    UserRound,
    IndianRupee,
    AlertCircle,
    Plus,
    History,
    ArrowRight,
    X,
    CheckCircle2,
    Clock
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import api from "../../services/api";
import "./Order.css";

const statusOptions = [
    "ALL",
    "RECEIVED",
    "PROCESSING",
    "READY",
    "DELIVERED",
    "CANCELLED"
];

const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
});

const formatAmount = (value) => {
    return currency.format(Number(value) || 0);
};

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const getStatusLabel = (status) => {
    const labels = {
        RECEIVED: "Received",
        PROCESSING: "Processing",
        READY: "Ready",
        DELIVERED: "Delivered",
        CANCELLED: "Cancelled"
    };

    return labels[status] || status;
};

const statusTransitions = {
    RECEIVED: ["PROCESSING", "CANCELLED"],
    PROCESSING: ["READY", "CANCELLED"],
    READY: ["DELIVERED", "CANCELLED"],
    DELIVERED: [],
    CANCELLED: []
};
const defaultStatusRemarks  = {
    PROCESSING: "Order processing started.",
    READY: "Order is ready for delivery.",
    DELIVERED: "Order successfully delivered to customer.",
    CANCELLED: "Order cancelled."
};

const formatDateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

export default function Orders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [status, setStatus] = useState("ALL");
    const [statusModal, setStatusModal] = useState(null);
    const [selectedStatus, setSelectedStatus] = useState("");
    const [statusRemarks, setStatusRemarks] = useState("");
    const [statusSaving, setStatusSaving] = useState(false);
    const [statusError, setStatusError] = useState("");

    const [historyData, setHistoryData] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
    });

    // Search debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPagination((prev) => ({
                ...prev,
                page: 1
            }));
        }, 400);

        return () => clearTimeout(timer);
    }, [search]);

    // Load orders
    const loadOrders = async (signal) => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/orders", {
                params: {
                    page: pagination.page,
                    limit: pagination.limit,
                    search: debouncedSearch,
                    status: status === "ALL" ? "" : status
                },
                signal
            });

            const result = response.data;

            if (!result?.success) {
                throw new Error(
                    result?.message || "Unable to load orders."
                );
            }

            setOrders(result.data || []);

            setPagination((prev) => ({
                ...prev,
                ...(result.pagination || {})
            }));

        } catch (err) {
            if (err.code === "ERR_CANCELED") return;

            setOrders([]);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Something went wrong while loading orders."
            );
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
            }
        }
    };

    useEffect(() => {
        const controller = new AbortController();

        loadOrders(controller.signal);

        return () => controller.abort();
    }, [
        pagination.page,
        pagination.limit,
        debouncedSearch,
        status
    ]);

    const handleNewStatusChange = (value) => {
        setSelectedStatus(value);
        setStatusRemarks(defaultStatusRemarks[value] || "");
        setStatusError("");
    };
    // OPEN STATUS UPDATE MODAL
const openStatusModal = (order) => {
    const nextStatuses = statusTransitions[order.order_status] || [];
    const defaultStatus = nextStatuses[0] || "";

   setStatusModal({ type: "update", order });
    setSelectedStatus(defaultStatus);
    setStatusRemarks(defaultStatusRemarks[defaultStatus] || "");
    setStatusError("");
};

// UPDATE ORDER STATUS
const handleUpdateStatus = async (e) => {
    e.preventDefault();

    if (!statusModal?.order || !selectedStatus) {
        setStatusError("Please select a status.");
        return;
    }

    const order = statusModal.order;

    setStatusSaving(true);
    setStatusError("");

    try {
        const response = await api.patch(
            `/orders/${order.id}/status`,
            {
                status: selectedStatus,
                remarks: statusRemarks.trim()
            }
        );

        if (!response.data?.success) {
            throw new Error(
                response.data?.message || "Unable to update status."
            );
        }

        // Update current table without reloading the page
        setOrders((prev) =>
            prev.map((item) =>
                item.id === order.id
                    ? { ...item, order_status: selectedStatus }
                    : item
            )
        );

        setStatusModal(null);
        setSelectedStatus("");
        setStatusRemarks("");

    } catch (err) {
        setStatusError(
            err.response?.data?.message ||
            err.message ||
            "Unable to update order status."
        );
    } finally {
        setStatusSaving(false);
    }
};

// OPEN STATUS HISTORY
const openStatusHistory = async (order) => {
    setStatusModal({ type: "history", order });
    setHistoryData([]);
    setHistoryLoading(true);
    setStatusError("");

    try {
        const response = await api.get(
            `/orders/${order.id}/status-history`
        );

        console.log("History API:", response.data);

        if (response.data.success && Array.isArray(response.data.data)) {
            setHistoryData(response.data.data);
        } else {
            setHistoryData([]);
        }
    } catch (error) {
        console.error("History Error:", error);
        setStatusError(
            error.response?.data?.message || "Unable to load status history."
        );
    } finally {
        setHistoryLoading(false);
    }

};

    const handlePageChange = (newPage) => {
        if (
            newPage < 1 ||
            newPage > pagination.totalPages ||
            loading
        ) {
            return;
        }

        setPagination((prev) => ({
            ...prev,
            page: newPage
        }));
    };

    const startRecord =
        pagination.total === 0
            ? 0
            : (pagination.page - 1) * pagination.limit + 1;

    const endRecord = Math.min(
        pagination.page * pagination.limit,
        pagination.total
    );

    return (
        <div className="orders-page">

            {/* PAGE HEADER */}
            <div className="orders-header">

                <div>
                    <div className="orders-title-row">
                        <div className="orders-title-icon">
                            <ClipboardList size={23} />
                        </div>

                        <div>
                            <h1>Orders</h1>
                            <p>
                                Manage and track all your laundry orders.
                            </p>
                        </div>
                    </div>
                </div>
                <div className="orders-header-actions">
                    <button
                        type="button"
                        className="create-new-order-btn mx-2"
                        onClick={() => navigate("/orders/create")}
                    >
                        <Plus size={17} />
                        Create New Order
                    </button>
                    <button
                        type="button"
                        className="orders-refresh-btn"
                        onClick={() => {
                            const controller = new AbortController();
                            loadOrders(controller.signal);
                        }}
                        disabled={loading}
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "refresh-spinning" : ""}
                        />
                        Refresh
                    </button>
                </div>
                

            </div>

            {/* FILTERS */}
            <div className="orders-toolbar">

                <div className="orders-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search invoice, customer or mobile..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch("")}
                            aria-label="Clear search"
                        >
                            ×
                        </button>
                    )}
                </div>

                <div className="orders-filter">
                    <label htmlFor="order-status">Status</label>

                    <select
                        id="order-status"
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            setPagination((prev) => ({ ...prev, page: 1 }));
                        }}
                    >
                        {statusOptions.map((item) => (
                            <option key={item} value={item}>
                                {item === "ALL"
                                    ? "All Status"
                                    : getStatusLabel(item)}
                            </option>
                        ))}
                    </select>
                </div>

            </div>

            {/* ORDER TABLE */}
            <div className="orders-card">

                <div className="orders-card-header">
                    <div>
                        <h3>All Orders</h3>
                        <p>
                            {pagination.total} order(s) found
                        </p>
                    </div>

                    <span className="orders-count">
                        {pagination.total} Total
                    </span>
                </div>

                {error && (
                    <div className="orders-error">
                        <AlertCircle size={18} />
                        <span>{error}</span>

                        <button
                            type="button"
                            onClick={() => {
                                const controller = new AbortController();
                                loadOrders(controller.signal);
                            }}
                        >
                            Retry
                        </button>
                    </div>
                )}

                <div className="orders-table-wrapper">

                    <table className="orders-table">

                        <thead>
                            <tr>
                                <th>Invoice</th>
                                <th>Customer</th>
                                <th>Order Date</th>
                                <th>Delivery Date</th>
                                <th>Total Amount</th>
                                <th>Paid</th>
                                <th>Balance</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (
                                <tr>
                                    <td colSpan="9">
                                        <div className="orders-loading">
                                            <span className="orders-spinner"></span>
                                            Loading orders...
                                        </div>
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan="9">
                                        <div className="orders-empty">
                                            Unable to load orders.
                                        </div>
                                    </td>
                                </tr>
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td colSpan="9">
                                        <div className="orders-empty">
                                            <ClipboardList size={35} />
                                            <strong>No orders found</strong>
                                            <span>
                                                Try changing your search or status filter.
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                orders.map((order) => (
                                    <tr key={order.id}>

                                        <td>
                                            <strong className="invoice-number">
                                                  <Link
                                                        to={`/orders/${order.id}`}
                                                        className="invoice-number-link"
                                                    >
                                                        {order.invoice_no}
                                                    </Link>
                                            </strong>
                                        </td>

                                        <td>
                                            <div className="order-customer">
                                                <div className="customer-icon">
                                                    <UserRound size={16} />
                                                </div>

                                                <span>
                                                    {order.customer_name || "Unknown"}
                                                </span>
                                            </div>

                                            {order.customer_mobile && (
                                                <small className="customer-mobile">
                                                    {order.customer_mobile}
                                                </small>
                                            )}
                                        </td>

                                        <td>
                                            <div className="order-date">
                                                <CalendarDays size={15} />
                                                {formatDate(order.order_date)}
                                            </div>
                                        </td>

                                        <td>
                                            {formatDate(order.expected_delivery)}
                                        </td>

                                        <td>
                                            <strong className="amount-total">
                                                {formatAmount(order.grand_total)}
                                            </strong>
                                        </td>

                                        <td>
                                            <span className="amount-paid">
                                                {formatAmount(order.total_paid)}
                                            </span>
                                        </td>

                                        <td>
                                            <strong className={
                                                Number(order.balance_amount) > 0
                                                    ? "amount-balance"
                                                    : "amount-settled"
                                            }>
                                                {formatAmount(order.balance_amount)}
                                            </strong>
                                        </td>

                                        <td>
                                            <span className={
                                                `order-status status-${order.order_status?.toLowerCase()}`
                                            }>
                                                {getStatusLabel(order.order_status)}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="order-actions">

                                                <button
                                                    type="button"
                                                    className="order-action-btn update-status-btn"
                                                    onClick={() => openStatusModal(order)}
                                                    disabled={
                                                        !statusTransitions[order.order_status]?.length
                                                    }
                                                    title="Update order status"
                                                >
                                                    <ArrowRight size={14} />
                                                    Update
                                                </button>

                                                <button
                                                    type="button"
                                                    className="order-action-btn history-btn"
                                                    onClick={() => openStatusHistory(order)}
                                                    title="View status history"
                                                >
                                                    <History size={14} />
                                                    History
                                                </button>

                                            </div>
                                        </td>

                                    </tr>
                                ))
                            )}

                        </tbody>

                    </table>

                </div>

                {/* PAGINATION */}
                <div className="orders-pagination">

                    <span>
                        Showing <strong>{startRecord}</strong> to{" "}
                        <strong>{endRecord}</strong> of{" "}
                        <strong>{pagination.total}</strong> orders
                    </span>

                    <div className="pagination-controls">

                        <button
                            type="button"
                            onClick={() =>
                                handlePageChange(pagination.page - 1)
                            }
                            disabled={
                                pagination.page <= 1 || loading
                            }
                        >
                            <ChevronLeft size={17} />
                            Previous
                        </button>

                        <span className="pagination-page">
                            {pagination.page} / {pagination.totalPages || 1}
                        </span>

                        <button
                            type="button"
                            onClick={() =>
                                handlePageChange(pagination.page + 1)
                            }
                            disabled={
                                pagination.page >= pagination.totalPages ||
                                loading
                            }
                        >
                            Next
                            <ChevronRight size={17} />
                        </button>

                    </div>

                </div>

            </div>
            {/* STATUS MANAGEMENT MODAL */}
            {statusModal && (
                <div
                    className="status-modal-overlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget && !statusSaving) {
                            setStatusModal(null);
                            setStatusError("");
                        }
                    }}
                >
                    <div className="status-modal">

                        <div className="status-modal-header">
                            <div>
                                <h2>
                                    {statusModal.type === "update"
                                        ? "Update Order Status"
                                        : "Status History"}
                                </h2>

                               <p>{statusModal.order?.invoice_no || "N/A"}</p>
                            </div>

                            <button
                                type="button"
                                className="status-modal-close"
                                onClick={() => {
                                    setStatusModal(null);
                                    setStatusError("");
                                }}
                                disabled={statusSaving}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {statusError && (
                            <div className="status-modal-error">
                                <span>{statusError}</span>
                            </div>
                        )}

                        {statusModal.type === "update" ? (
                            <form
                                className="status-update-form"
                                onSubmit={handleUpdateStatus}
                            >
                                <div className="current-status-box">
                                    <span>Current Status</span>

                                    <strong
                                        className={`order-status status-${statusModal.order.order_status.toLowerCase()}`}
                                    >
                                        {getStatusLabel(
                                            statusModal.order.order_status
                                        )}
                                    </strong>
                                </div>

                                <div className="status-form-group">
                                    <label htmlFor="new-order-status">
                                        Select New Status
                                    </label>

                                    <select
                                        value={selectedStatus}
                                        onChange={(e) => handleNewStatusChange(e.target.value)}
                                        required
                                    >
                                        <option value="">Select Status</option>

                                        {(statusTransitions[statusModal.order.order_status] || []).map((status) => (
                                            <option key={status} value={status}>
                                                {getStatusLabel(status)}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="status-form-group">
                                    <label htmlFor="status-remarks">
                                        Remarks (Optional)
                                    </label>

                                    <textarea
                                        value={statusRemarks}
                                        onChange={(e) => setStatusRemarks(e.target.value)}
                                        placeholder="Enter remarks..."
                                        rows={3}
                                    />

                                    <small>
                                        {statusRemarks.length}/255 characters
                                    </small>
                                </div>

                                <div className="status-modal-footer">
                                    <button
                                        type="button"
                                        className="status-cancel-btn"
                                        onClick={() => setStatusModal(null)}
                                        disabled={statusSaving}
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        className="status-save-btn"
                                        disabled={statusSaving || !selectedStatus}
                                    >
                                        {statusSaving ? (
                                            <>
                                                <span className="status-btn-spinner" />
                                                Updating...
                                            </>
                                        ) : (
                                            <>
                                                <CheckCircle2 size={16} />
                                                Update Status
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div className="status-history-content">

                                {historyLoading ? (
                                    <div className="status-history-loading">
                                        <span className="orders-spinner" />
                                        Loading status history...
                                    </div>
                                ) : historyData.length === 0 ? (
                                    <div className="status-history-empty">
                                        <History size={35} />
                                        <strong>No status history found</strong>
                                    </div>
                                ) : (
                                    <div className="status-timeline">
                                        {historyData.map((item) => (
                                            <div
                                                className="status-timeline-item"
                                                key={item.id}
                                            >
                                                <div className="status-timeline-icon">
                                                    <Clock size={15} />
                                                </div>

                                                <div className="status-timeline-details">

                                                    <strong>
                                                        {item.old_status
                                                            ? getStatusLabel(item.old_status)
                                                            : "Order Created"}

                                                        {item.old_status && (
                                                            <>
                                                                <ArrowRight
                                                                    size={14}
                                                                    className="timeline-arrow"
                                                                />
                                                            </>
                                                        )}

                                                        <span
                                                            className={`order-status status-${item.new_status?.toLowerCase()}`}
                                                        >
                                                            {getStatusLabel(item.new_status)}
                                                        </span>
                                                    </strong>

                                                    <p>{item.remarks || "No remarks added"}</p>

                                                    <div className="status-timeline-meta">
                                                        <span>
                                                            {item.changed_by_name || "Unknown user"}
                                                        </span>

                                                        <span>
                                                            {formatDateTime(item.changed_at)}
                                                        </span>
                                                    </div>

                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="status-modal-footer">
                                    <button
                                        type="button"
                                        className="status-cancel-btn"
                                        onClick={() => setStatusModal(null)}
                                    >
                                        Close
                                    </button>
                                </div>

                            </div>
                        )}

                    </div>
                </div>
            )}
        </div>
    );
}
