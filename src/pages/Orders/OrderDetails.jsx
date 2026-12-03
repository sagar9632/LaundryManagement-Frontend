
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    ArrowLeft, Printer, RefreshCw, UserRound, Phone,
    Mail, MapPin, CalendarDays, Receipt, Package,
    CreditCard, Clock, IndianRupee, AlertCircle
} from "lucide-react";
import api from "../../services/api";
import "./OrderDetails.css";

const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

const money = (value) => currency.format(Number(value) || 0);

const formatDate = (value, includeTime = false) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", includeTime
        ? {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }
        : {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }
    );
};

const statusLabel = (status) => ({
    RECEIVED: "Received",
    PROCESSING: "Processing",
    READY: "Ready",
    DELIVERED: "Delivered",
    CANCELLED: "Cancelled"
}[status] || status || "—");

const paymentStatusLabel = (status) => ({
    PAID: "Paid",
    UNPAID: "Unpaid",
    PARTIALLY_PAID: "Partially Paid"
}[status] || status || "—");

export default function OrderDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [order, setOrder] = useState(null);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadOrder = async () => {
        try {
            setLoading(true);
            setError("");

            const [orderResponse, historyResponse] = await Promise.all([
                api.get(`/orders/${id}`),
                api.get(`/orders/${id}/status-history`).catch(() => null)
            ]);

            if (!orderResponse.data?.success || !orderResponse.data?.data) {
                throw new Error(
                    orderResponse.data?.message || "Unable to load order details."
                );
            }

            setOrder(orderResponse.data.data);

            setHistory(
                historyResponse?.data?.success &&
                Array.isArray(historyResponse.data.data)
                    ? historyResponse.data.data
                    : []
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load order details."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadOrder();
    }, [id]);

    const handlePrint = () => {
        window.print();
    };

    if (loading) {
        return (
            <div className="order-details-loading">
                <span className="orders-spinner" />
                Loading order details...
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="order-details-error">
                <AlertCircle size={35} />
                <h3>Unable to load order</h3>
                <p>{error || "Order not found."}</p>
                <button onClick={() => navigate("/orders")}>
                    Back to Orders
                </button>
            </div>
        );
    }

    const summary = order.payment_summary || {};
    const totalPaid = Number(summary.total_paid ?? 0);
    const balance = Number(
        summary.balance_amount ??
        (Number(order.grand_total) - totalPaid)
    );

    const isIntraState = order.supply_type === "INTRA_STATE";

    return (
        <div className="order-details-page">

            {/* PAGE ACTIONS - hidden while printing */}
            <div className="order-details-actions no-print">
                <button
                    className="details-back-btn"
                    onClick={() => navigate("/orders")}
                >
                    <ArrowLeft size={17} />
                    Back to Orders
                </button>

                <button
                    className="details-print-btn"
                    onClick={handlePrint}
                >
                    <Printer size={17} />
                    Print Invoice
                </button>
            </div>

            {/* INVOICE */}
            <div className="invoice-paper">

                <div className="invoice-header">
                    <div>
                        <div className="invoice-brand">
                            <Package size={25} />
                            <span>Laundry & Dry Cleaning</span>
                        </div>
                        <p className="invoice-business-subtitle">
                            Professional Laundry Management
                        </p>
                        <p className="invoice-business-note">
                            Business address and GSTIN can be configured in Settings.
                        </p>
                    </div>

                    <div className="invoice-heading">
                        <h1>TAX INVOICE</h1>
                        <span className={`order-status status-${order.order_status?.toLowerCase()}`}>
                            {statusLabel(order.order_status)}
                        </span>
                    </div>
                </div>

                <div className="invoice-divider" />

                {/* INVOICE + CUSTOMER */}
                <div className="invoice-info-grid">

                    <div className="invoice-info-box">
                        <h3><Receipt size={16} /> Invoice Details</h3>

                        <div className="invoice-info-row">
                            <span>Invoice Number</span>
                            <strong>{order.invoice_no}</strong>
                        </div>

                        <div className="invoice-info-row">
                            <span>Invoice Date</span>
                            <strong>{formatDate(order.order_date)}</strong>
                        </div>

                        <div className="invoice-info-row">
                            <span>Expected Delivery</span>
                            <strong>{formatDate(order.expected_delivery)}</strong>
                        </div>

                        {order.delivered_at && (
                            <div className="invoice-info-row">
                                <span>Delivered On</span>
                                <strong>{formatDate(order.delivered_at, true)}</strong>
                            </div>
                        )}
                    </div>

                    <div className="invoice-info-box">
                        <h3><UserRound size={16} /> Customer Details</h3>

                        <strong className="invoice-customer-name">
                            {order.customer_name}
                        </strong>

                        <p><Phone size={14} /> {order.customer_mobile || "—"}</p>
                        <p><Mail size={14} /> {order.customer_email || "—"}</p>
                        <p><MapPin size={14} /> {order.customer_address || "—"}</p>

                        <small>Customer Code: {order.customer_code || "—"}</small>
                    </div>
                </div>

                {/* ITEMS */}
                <div className="invoice-section">
                    <h3><Package size={17} /> Order Items</h3>

                    <div className="invoice-table-wrapper">
                        <table className="invoice-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Service / Item</th>
                                    <th>Category</th>
                                    <th>Billing</th>
                                    <th className="text-right">Qty / Weight</th>
                                    <th className="text-right">Rate</th>
                                    <th className="text-right">Amount</th>
                                </tr>
                            </thead>

                            <tbody>
                                {(order.items || []).map((item, index) => (
                                    <tr key={item.id}>
                                        <td>{index + 1}</td>
                                        <td>
                                            <strong>{item.item_name || item.service_name}</strong>
                                            {item.item_notes && (
                                                <small className="invoice-item-note">
                                                    {item.item_notes}
                                                </small>
                                            )}
                                        </td>
                                        <td>{item.category_name || "—"}</td>
                                        <td>{item.billing_type}</td>
                                        <td className="text-right">
                                            {item.billing_type === "KG"
                                                ? `${Number(item.weight_kg).toFixed(3)} kg`
                                                : Number(item.quantity)}
                                        </td>
                                        <td className="text-right">
                                            {money(item.unit_price)}
                                            {item.billing_type === "KG" ? " / kg" : " / item"}
                                        </td>
                                        <td className="text-right">
                                            <strong>{money(item.line_total)}</strong>
                                        </td>
                                    </tr>
                                ))}

                                {(!order.items || order.items.length === 0) && (
                                    <tr>
                                        <td colSpan="7" className="invoice-no-items">
                                            No order items found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* BILLING SUMMARY */}
                <div className="invoice-bottom-grid">

                    <div className="invoice-notes">
                        <h3>Order Notes</h3>
                        <p>{order.notes || "No additional notes."}</p>

                        <div className="invoice-payment-status">
                            <span>Payment Status</span>
                            <strong>{paymentStatusLabel(summary.payment_status)}</strong>
                        </div>

                        <div className="invoice-payment-status">
                            <span>Supply Type</span>
                            <strong>
                                {isIntraState ? "Intra-State" : "Inter-State"}
                            </strong>
                        </div>
                    </div>

                    <div className="invoice-totals">
                        <div className="invoice-total-row">
                            <span>Subtotal</span>
                            <strong>{money(order.subtotal)}</strong>
                        </div>

                        <div className="invoice-total-row">
                            <span>
                                Discount
                                {order.discount_type === "PERCENT"
                                    ? ` (${order.discount_value}%)`
                                    : order.discount_type === "FIXED"
                                        ? " (Fixed)"
                                        : ""}
                            </span>
                            <strong className="invoice-discount">
                                - {money(order.discount_amount)}
                            </strong>
                        </div>

                        <div className="invoice-total-row">
                            <span>Taxable Amount</span>
                            <strong>
                                {money(Number(order.subtotal) - Number(order.discount_amount))}
                            </strong>
                        </div>

                        {Number(order.tax_amount) > 0 && (
                            <>
                                <div className="invoice-total-row">
                                    <span>GST ({Number(order.tax_rate)}%)</span>
                                    <strong>{money(order.tax_amount)}</strong>
                                </div>

                                {isIntraState ? (
                                    <>
                                        <div className="invoice-tax-detail">
                                            <span>CGST</span>
                                            <span>{money(order.cgst_amount)}</span>
                                        </div>
                                        <div className="invoice-tax-detail">
                                            <span>SGST</span>
                                            <span>{money(order.sgst_amount)}</span>
                                        </div>
                                    </>
                                ) : (
                                    <div className="invoice-tax-detail">
                                        <span>IGST</span>
                                        <span>{money(order.igst_amount)}</span>
                                    </div>
                                )}
                            </>
                        )}

                        <div className="invoice-grand-total">
                            <span>Grand Total</span>
                            <strong>{money(order.grand_total)}</strong>
                        </div>

                        <div className="invoice-total-row">
                            <span>Total Paid</span>
                            <strong className="invoice-paid">{money(totalPaid)}</strong>
                        </div>

                        <div className="invoice-balance">
                            <span>Balance Due</span>
                            <strong>{money(balance)}</strong>
                        </div>
                    </div>
                </div>

                {/* PAYMENT HISTORY */}
                <div className="invoice-section invoice-payments">
                    <h3><CreditCard size={17} /> Payment History</h3>

                    <div className="invoice-table-wrapper">
                        <table className="invoice-table">
                            <thead>
                                <tr>
                                    <th>Receipt No.</th>
                                    <th>Date</th>
                                    <th>Method</th>
                                    <th>Reference</th>
                                    <th>Received By</th>
                                    <th className="text-right">Amount</th>
                                </tr>
                            </thead>

                            <tbody>
                                {(order.payments || []).map((payment) => (
                                    <tr key={payment.id}>
                                        <td><strong>{payment.payment_receipt_no}</strong></td>
                                        <td>{formatDate(payment.payment_date, true)}</td>
                                        <td>{payment.payment_method}</td>
                                        <td>{payment.transaction_reference || "—"}</td>
                                        <td>{payment.received_by_name || "—"}</td>
                                        <td className="text-right">
                                            <strong>{money(payment.amount)}</strong>
                                        </td>
                                    </tr>
                                ))}

                                {(!order.payments || order.payments.length === 0) && (
                                    <tr>
                                        <td colSpan="6" className="invoice-no-items">
                                            No payments recorded.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* STATUS HISTORY */}
                <div className="invoice-section invoice-status-history">
                    <h3><Clock size={17} /> Order Status History</h3>

                    {history.length > 0 ? (
                        <div className="invoice-history-list">
                            {history.map((item) => (
                                <div className="invoice-history-item" key={item.id}>
                                    <div>
                                        <strong>
                                            {item.old_status
                                                ? `${statusLabel(item.old_status)} → ${statusLabel(item.new_status)}`
                                                : `Order Created · ${statusLabel(item.new_status)}`}
                                        </strong>
                                        <p>{item.remarks || "No remarks added"}</p>
                                    </div>
                                    <small>
                                        {item.changed_by_name || "—"}<br />
                                        {formatDate(item.changed_at, true)}
                                    </small>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="invoice-muted">No status history available.</p>
                    )}
                </div>

                <div className="invoice-footer">
                    <p>Thank you for choosing our laundry service!</p>
                    <small>This is a computer-generated invoice.</small>
                </div>

            </div>
        </div>
    );
}
