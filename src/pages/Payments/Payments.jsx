
import { useEffect, useState } from "react";
import {
    Search,
    RefreshCw,
    CreditCard,
    IndianRupee,
    Wallet,
    Receipt,
    X,
    Printer,
    Clock,
    UserRound,
    Phone,
    AlertCircle,
    CheckCircle2,
    ChevronLeft,
    ChevronRight
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import "./Payments.css";

const paymentMethods = [
    "CASH",
    "UPI",
    "CARD",
    "BANK_TRANSFER",
    "OTHER"
];

const currency = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    }).format(Number(value) || 0);

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
};

const getPaymentStatus = (order) => {
    const total = Number(order.grand_total || 0);
    const paid = Number(order.total_paid || 0);

    if (total > 0 && paid >= total) return "PAID";
    if (paid > 0) return "PARTIALLY_PAID";

    return "UNPAID";
};

const statusLabel = (status) => ({
    PAID: "Paid",
    UNPAID: "Unpaid",
    PARTIALLY_PAID: "Partially Paid"
}[status] || status);

export default function Payments() {
    const { user } = useAuth();

    const [orders, setOrders] = useState([]);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
    });

    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [page, setPage] = useState(1);
    const [pageError, setPageError] = useState("");

    const [selectedOrder, setSelectedOrder] = useState(null);
    const [modalLoading, setModalLoading] = useState(false);
    const [modalError, setModalError] = useState("");
    const [saving, setSaving] = useState(false);

    const [amount, setAmount] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("CASH");
    const [transactionReference, setTransactionReference] = useState("");
    const [paymentNotes, setPaymentNotes] = useState("");

    const [receipt, setReceipt] = useState(null);
    const [successMessage, setSuccessMessage] = useState("");

    const loadOrders = async (showRefresh = false) => {
        try {
            if (showRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setPageError("");

            const response = await api.get("/orders", {
                params: {
                    page,
                    limit: 10,
                    search: search.trim()
                }
            });

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to load orders"
                );
            }

            setOrders(response.data.data || []);
            setPagination(response.data.pagination || {
                page: 1,
                limit: 10,
                total: 0,
                totalPages: 1
            });

        } catch (error) {
            setPageError(
                error.response?.data?.message ||
                error.message ||
                "Unable to load payment records"
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            loadOrders();
        }, 350);

        return () => clearTimeout(timer);
    }, [search, page]);

    const openPaymentModal = async (order) => {
        setSelectedOrder(null);
        setModalLoading(true);
        setModalError("");
        setReceipt(null);
        setSuccessMessage("");

        setAmount("");
        setPaymentMethod("CASH");
        setTransactionReference("");
        setPaymentNotes("");

        try {
            const response = await api.get(`/orders/${order.id}`);

            if (!response.data?.success || !response.data?.data) {
                throw new Error("Unable to load order details");
            }

            setSelectedOrder(response.data.data);

        } catch (error) {
            setModalError(
                error.response?.data?.message ||
                error.message ||
                "Unable to load order details"
            );
        } finally {
            setModalLoading(false);
        }
    };

    const closeModal = () => {
        if (saving) return;

        setSelectedOrder(null);
        setModalError("");
        setReceipt(null);
        setSuccessMessage("");
    };

    const handlePaymentSubmit = async (event) => {
        event.preventDefault();

        if (!selectedOrder) return;

        const paymentAmount = Number(amount);

        if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
            setModalError("Enter a valid payment amount.");
            return;
        }

        if (!Number.isInteger(paymentAmount * 100)) {
            setModalError("Payment can have maximum 2 decimal places.");
            return;
        }

        const summary = selectedOrder.payment_summary || {};
        const balance = Number(summary.balance_amount || 0);

        if (paymentAmount > balance) {
            setModalError(
                `Payment cannot exceed outstanding balance of ${currency(balance)}.`
            );
            return;
        }

        try {
            setSaving(true);
            setModalError("");

            const response = await api.post(
                `/payments/${selectedOrder.id}`,
                {
                    amount: paymentAmount,
                    payment_method: paymentMethod,
                    transaction_reference: transactionReference.trim(),
                    notes: paymentNotes.trim()
                }
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Payment failed"
                );
            }

            const paymentResult = response.data.data;

            setReceipt({
                ...paymentResult,
                payment_method: paymentMethod,
                transaction_reference: transactionReference.trim(),
                notes: paymentNotes.trim(),
                payment_date: new Date().toISOString(),
                received_by_name: user?.name || "Logged-in User",
                customer_name: selectedOrder.customer_name,
                customer_mobile: selectedOrder.customer_mobile,
                invoice_no: selectedOrder.invoice_no
            });

            setSuccessMessage(
                response.data.message || "Payment received successfully."
            );

            // Refresh order details to show updated payment history
            const updatedResponse = await api.get(
                `/orders/${selectedOrder.id}`
            );

            if (updatedResponse.data?.success) {
                setSelectedOrder(updatedResponse.data.data);
            }

            await loadOrders(true);

        } catch (error) {
            setModalError(
                error.response?.data?.message ||
                error.message ||
                "Unable to process payment"
            );
        } finally {
            setSaving(false);
        }
    };

    const handlePrintReceipt = () => {
        window.print();
    };

    const visibleTotal = orders.reduce(
        (sum, order) => sum + Number(order.grand_total || 0),
        0
    );

    const visiblePaid = orders.reduce(
        (sum, order) => sum + Number(order.total_paid || 0),
        0
    );

    const visibleBalance = orders.reduce(
        (sum, order) => sum + Number(order.balance_amount || 0),
        0
    );

    const currentSummary = selectedOrder?.payment_summary || {};
    const currentBalance = Number(currentSummary.balance_amount || 0);
    const currentPaid = Number(currentSummary.total_paid || 0);
    const currentGrandTotal = Number(
        currentSummary.grand_total ?? selectedOrder?.grand_total ?? 0
    );

    return (
        <div className="payments-page">

            {/* HEADER */}
            <div className="payments-header">
                <div>
                    <h1>Payment Management</h1>
                    <p>Manage customer payments and outstanding balances.</p>
                </div>

                <button
                    className="payment-refresh-btn"
                    onClick={() => loadOrders(true)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={16}
                        className={refreshing ? "payment-spinning" : ""}
                    />
                    Refresh
                </button>
            </div>

            {/* SUMMARY CARDS */}
            <div className="payment-summary-grid">

                <div className="payment-summary-card">
                    <div className="payment-summary-icon purple">
                        <Receipt size={21} />
                    </div>
                    <div>
                        <span>Visible Orders Total</span>
                        <h2>{currency(visibleTotal)}</h2>
                    </div>
                </div>

                <div className="payment-summary-card">
                    <div className="payment-summary-icon green">
                        <Wallet size={21} />
                    </div>
                    <div>
                        <span>Amount Collected</span>
                        <h2>{currency(visiblePaid)}</h2>
                    </div>
                </div>

                <div className="payment-summary-card">
                    <div className="payment-summary-icon orange">
                        <IndianRupee size={21} />
                    </div>
                    <div>
                        <span>Outstanding Balance</span>
                        <h2>{currency(visibleBalance)}</h2>
                    </div>
                </div>

                <div className="payment-summary-card">
                    <div className="payment-summary-icon blue">
                        <CreditCard size={21} />
                    </div>
                    <div>
                        <span>Total Orders</span>
                        <h2>{pagination.total || 0}</h2>
                    </div>
                </div>

            </div>

            {/* SEARCH */}
            <div className="payment-toolbar">
                <div className="payment-search">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search invoice, customer name or mobile..."
                        value={search}
                        onChange={(event) => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch("")}
                            aria-label="Clear search"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>
            </div>

            {/* ERROR */}
            {pageError && (
                <div className="payment-page-error">
                    <AlertCircle size={18} />
                    {pageError}
                    <button onClick={() => loadOrders(true)}>Retry</button>
                </div>
            )}

            {/* ORDERS TABLE */}
            <div className="payment-table-card">
                <div className="payment-table-heading">
                    <div>
                        <h3>Order Payments</h3>
                        <p>Collect pending payments and view payment records.</p>
                    </div>
                    <span>{orders.length} records on this page</span>
                </div>

                <div className="payment-table-wrapper">
                    <table className="payment-orders-table">
                        <thead>
                            <tr>
                                <th>Invoice</th>
                                <th>Customer</th>
                                <th>Order Date</th>
                                <th className="payment-align-right">Grand Total</th>
                                <th className="payment-align-right">Paid</th>
                                <th className="payment-align-right">Balance</th>
                                <th>Payment Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="8" className="payment-empty">
                                        <span className="payment-loader" />
                                        Loading payment records...
                                    </td>
                                </tr>
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="payment-empty">
                                        <CreditCard size={30} />
                                        <strong>No orders found</strong>
                                        <span>Try another invoice number or customer name.</span>
                                    </td>
                                </tr>
                            ) : (
                                orders.map((order) => {
                                    const status = getPaymentStatus(order);
                                    const balance = Number(order.balance_amount || 0);

                                    return (
                                        <tr key={order.id}>
                                            <td>
                                                <strong className="payment-invoice-number">
                                                    {order.invoice_no}
                                                </strong>
                                            </td>

                                            <td>
                                                <div className="payment-customer-cell">
                                                    <strong>{order.customer_name}</strong>
                                                    <span>{order.customer_mobile}</span>
                                                </div>
                                            </td>

                                            <td>{formatDate(order.order_date)}</td>

                                            <td className="payment-align-right">
                                                {currency(order.grand_total)}
                                            </td>

                                            <td className="payment-align-right payment-paid-text">
                                                {currency(order.total_paid)}
                                            </td>

                                            <td className="payment-align-right payment-balance-text">
                                                {currency(balance)}
                                            </td>

                                            <td>
                                                <span className={`payment-status-badge ${status.toLowerCase()}`}>
                                                    {statusLabel(status)}
                                                </span>
                                            </td>

                                            <td>
                                                <button
                                                    className="payment-action-btn"
                                                    onClick={() => openPaymentModal(order)}
                                                >
                                                    <CreditCard size={15} />
                                                    {balance > 0 ? "Collect" : "History"}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* PAGINATION */}
                <div className="payment-pagination">
                    <span>
                        Page {pagination.page || page} of {pagination.totalPages || 1}
                    </span>

                    <div>
                        <button
                            disabled={page <= 1 || loading}
                            onClick={() => setPage((current) => current - 1)}
                        >
                            <ChevronLeft size={17} />
                            Previous
                        </button>

                        <button
                            disabled={page >= (pagination.totalPages || 1) || loading}
                            onClick={() => setPage((current) => current + 1)}
                        >
                            Next
                            <ChevronRight size={17} />
                        </button>
                    </div>
                </div>
            </div>

            {/* PAYMENT MODAL */}
            {(selectedOrder || modalLoading || modalError) && (
                <div className="payment-modal-overlay">
                    <div className="payment-modal">

                        <div className="payment-modal-header">
                            <div>
                                <h2>
                                    {receipt ? "Payment Receipt" : "Collect Payment"}
                                </h2>
                                <p>
                                    {selectedOrder?.invoice_no || "Order payment"}
                                </p>
                            </div>

                            <button
                                className="payment-modal-close"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {modalLoading ? (
                            <div className="payment-modal-loading">
                                <span className="payment-loader" />
                                Loading order details...
                            </div>
                        ) : modalError && !selectedOrder ? (
                            <div className="payment-modal-error">
                                <AlertCircle size={22} />
                                {modalError}
                                <button onClick={closeModal}>Close</button>
                            </div>
                        ) : receipt ? (
                            <>
                                <div className="payment-success-message">
                                    <CheckCircle2 size={19} />
                                    {successMessage}
                                </div>

                                <div className="payment-receipt">
                                    <div className="receipt-brand">
                                        <h2>Laundry & Dry Cleaning</h2>
                                        <p>Payment Receipt</p>
                                    </div>

                                    <div className="receipt-divider" />

                                    <div className="receipt-row">
                                        <span>Receipt Number</span>
                                        <strong>{receipt.receipt_no}</strong>
                                    </div>

                                    <div className="receipt-row">
                                        <span>Invoice Number</span>
                                        <strong>{receipt.invoice_no}</strong>
                                    </div>

                                    <div className="receipt-row">
                                        <span>Customer</span>
                                        <strong>{receipt.customer_name}</strong>
                                    </div>

                                    <div className="receipt-row">
                                        <span>Mobile</span>
                                        <strong>{receipt.customer_mobile || "—"}</strong>
                                    </div>

                                    <div className="receipt-row">
                                        <span>Payment Date</span>
                                        <strong>{formatDate(receipt.payment_date)}</strong>
                                    </div>

                                    <div className="receipt-row">
                                        <span>Payment Method</span>
                                        <strong>{receipt.payment_method}</strong>
                                    </div>

                                    {receipt.transaction_reference && (
                                        <div className="receipt-row">
                                            <span>Reference</span>
                                            <strong>{receipt.transaction_reference}</strong>
                                        </div>
                                    )}

                                    <div className="receipt-divider" />

                                    <div className="receipt-amount">
                                        <span>Received Amount</span>
                                        <strong>{currency(receipt.payment_amount)}</strong>
                                    </div>

                                    <div className="receipt-row">
                                        <span>Total Paid</span>
                                        <strong>{currency(receipt.total_paid)}</strong>
                                    </div>

                                    <div className="receipt-row">
                                        <span>Balance Due</span>
                                        <strong>{currency(receipt.balance_amount)}</strong>
                                    </div>

                                    <div className="receipt-row">
                                        <span>Received By</span>
                                        <strong>{receipt.received_by_name}</strong>
                                    </div>

                                    {receipt.notes && (
                                        <div className="receipt-notes">
                                            Notes: {receipt.notes}
                                        </div>
                                    )}

                                    <div className="receipt-footer">
                                        Thank you for your payment!
                                    </div>
                                </div>

                                <div className="payment-modal-actions">
                                    <button
                                        className="payment-print-btn"
                                        onClick={handlePrintReceipt}
                                    >
                                        <Printer size={16} />
                                        Print Receipt
                                    </button>

                                    <button
                                        className="payment-secondary-btn"
                                        onClick={closeModal}
                                    >
                                        Close
                                    </button>
                                </div>
                            </>
                        ) : selectedOrder && (
                            <>
                                <div className="payment-customer-summary">
                                    <div className="payment-customer-avatar">
                                        <UserRound size={22} />
                                    </div>
                                    <div>
                                        <strong>{selectedOrder.customer_name}</strong>
                                        <span>
                                            <Phone size={13} />
                                            {selectedOrder.customer_mobile || "—"}
                                        </span>
                                    </div>
                                </div>

                                <div className="payment-balance-grid">
                                    <div>
                                        <span>Grand Total</span>
                                        <strong>{currency(currentGrandTotal)}</strong>
                                    </div>
                                    <div>
                                        <span>Total Paid</span>
                                        <strong className="payment-paid-text">
                                            {currency(currentPaid)}
                                        </strong>
                                    </div>
                                    <div>
                                        <span>Balance Due</span>
                                        <strong className="payment-balance-text">
                                            {currency(currentBalance)}
                                        </strong>
                                    </div>
                                </div>

                                {modalError && (
                                    <div className="payment-modal-inline-error">
                                        <AlertCircle size={16} />
                                        {modalError}
                                    </div>
                                )}

                                {currentBalance > 0 ? (
                                    <form
                                        className="payment-form"
                                        onSubmit={handlePaymentSubmit}
                                    >
                                        <div className="payment-form-group">
                                            <label>Payment Amount *</label>
                                            <div className="payment-amount-input">
                                                <span>₹</span>
                                                <input
                                                    type="number"
                                                    min="0.01"
                                                    max={currentBalance}
                                                    step="0.01"
                                                    placeholder="Enter amount"
                                                    value={amount}
                                                    onChange={(event) =>
                                                        setAmount(event.target.value)
                                                    }
                                                    required
                                                />
                                            </div>
                                            <small>
                                                Maximum payable: {currency(currentBalance)}
                                            </small>
                                        </div>

                                        <div className="payment-form-group">
                                            <label>Payment Method *</label>
                                            <select
                                                value={paymentMethod}
                                                onChange={(event) =>
                                                    setPaymentMethod(event.target.value)
                                                }
                                                required
                                            >
                                                {paymentMethods.map((method) => (
                                                    <option key={method} value={method}>
                                                        {method.replace("_", " ")}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        {paymentMethod !== "CASH" && (
                                            <div className="payment-form-group">
                                                <label>Transaction Reference</label>
                                                <input
                                                    type="text"
                                                    maxLength="150"
                                                    placeholder="Transaction ID / Reference"
                                                    value={transactionReference}
                                                    onChange={(event) =>
                                                        setTransactionReference(event.target.value)
                                                    }
                                                />
                                            </div>
                                        )}

                                        <div className="payment-form-group">
                                            <label>Notes</label>
                                            <textarea
                                                rows="2"
                                                maxLength="255"
                                                placeholder="Optional payment notes"
                                                value={paymentNotes}
                                                onChange={(event) =>
                                                    setPaymentNotes(event.target.value)
                                                }
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            className="payment-submit-btn"
                                            disabled={saving}
                                        >
                                            {saving ? (
                                                <>
                                                    <span className="payment-button-spinner" />
                                                    Processing...
                                                </>
                                            ) : (
                                                <>
                                                    <CheckCircle2 size={17} />
                                                    Receive Payment
                                                </>
                                            )}
                                        </button>
                                    </form>
                                ) : (
                                    <div className="payment-fully-paid">
                                        <CheckCircle2 size={20} />
                                        This order is fully paid.
                                    </div>
                                )}

                                {/* PAYMENT HISTORY */}
                                <div className="payment-history-section">
                                    <h3>
                                        <Clock size={17} />
                                        Payment History
                                    </h3>

                                    {selectedOrder.payments?.length > 0 ? (
                                        <div className="payment-history-list">
                                            {selectedOrder.payments.map((payment) => (
                                                <div
                                                    className="payment-history-item"
                                                    key={payment.id}
                                                >
                                                    <div>
                                                        <strong>
                                                            {payment.payment_receipt_no}
                                                        </strong>
                                                        <span>
                                                            {payment.payment_method} · {formatDate(payment.payment_date)}
                                                        </span>
                                                    </div>
                                                    <strong>{currency(payment.amount)}</strong>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="payment-no-history">
                                            No payments recorded yet.
                                        </p>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

        </div>
    );
}
