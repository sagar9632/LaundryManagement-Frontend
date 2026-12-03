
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
    Plus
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

export default function Orders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [status, setStatus] = useState("ALL");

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

    const handleStatusChange = (value) => {
        setStatus(value);

        setPagination((prev) => ({
            ...prev,
            page: 1
        }));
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
                        onChange={(e) =>
                            handleStatusChange(e.target.value)
                        }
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
                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (
                                <tr>
                                    <td colSpan="8">
                                        <div className="orders-loading">
                                            <span className="orders-spinner"></span>
                                            Loading orders...
                                        </div>
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan="8">
                                        <div className="orders-empty">
                                            Unable to load orders.
                                        </div>
                                    </td>
                                </tr>
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td colSpan="8">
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

        </div>
    );
}
