
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Printer,
    RefreshCw,
    Package,
    User,
    CalendarDays,
    CreditCard
} from "lucide-react";

import api from "../../services/api";
import "./OrderDetails.css";

const money = (value) => Number(value || 0).toFixed(2);

const formatDate = (value) => {
    if (!value) return "—";

    return new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const formatDateTime = (value) => {
    if (!value) return "—";

    return new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

function OrderDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchOrder = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get(`/orders/${id}`);

            setOrder(response.data.data);
        } catch (err) {
            console.error("Order details error:", err.response?.data || err);

            setError(
                err.response?.data?.message ||
                "Unable to load order details."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrder();
    }, [id]);

    const handlePrint = () => {
        window.print();
    };

    if (loading) {
        return (
            <div className="order-details-loading">
                <div className="order-details-spinner" />
                <p>Loading order details...</p>
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="order-details-error">
                <h3>Unable to open order</h3>
                <p>{error || "Order not found."}</p>

                <button onClick={fetchOrder}>
                    <RefreshCw size={16} />
                    Try Again
                </button>

                <button
                    className="secondary-btn"
                    onClick={() => navigate("/orders")}
                >
                    Back to Orders
                </button>
            </div>
        );
    }

    const paymentSummary = order.payment_summary || {};
    const items = order.items || [];
    const payments = order.payments || [];

    return (
        <div className="order-details-page">

            {/* Page Header - Hidden while printing */}
            

            {/* Printable Invoice */}
            <div className="invoice-print-area">

                <div className="invoice-heading">
                    <div>
                        <h1>Order Details</h1>
                        <p>Laundry & Dry Cleaning Services</p>
                    </div>

                    <div className="invoice-title">
                        <h2>INVOICE</h2>
                        <strong>{order.invoice_no}</strong>
                    </div>
                </div>

                <div className="invoice-divider" />

                {/* Customer and Order Information */}
                <div className="invoice-info-grid">

                    <section className="invoice-info-card">
                        <h3>
                            <User size={17} />
                            Customer Details
                        </h3>

                        <strong>{order.customer_name}</strong>

                        <p>
                            Customer Code: {order.customer_code || "—"}
                        </p>

                        <p>Mobile: {order.customer_mobile || "—"}</p>
                        <p>Email: {order.customer_email || "—"}</p>
                        <p>Address: {order.customer_address || "—"}</p>
                    </section>

                    <section className="invoice-info-card">
                        <h3>
                            <CalendarDays size={17} />
                            Order Information
                        </h3>

                        <p>
                            <span>Invoice Date</span>
                            <strong>{formatDate(order.order_date)}</strong>
                        </p>

                        <p>
                            <span>Expected Delivery</span>
                            <strong>{formatDate(order.expected_delivery)}</strong>
                        </p>

                        <p>
                            <span>Order Status</span>
                            <strong className={`order-status ${String(order.order_status || "").toLowerCase()}`}>
                                {order.order_status}
                            </strong>
                        </p>

                        <p>
                            <span>Created By</span>
                            <strong>{order.created_by_name || "—"}</strong>
                        </p>
                    </section>
                </div>

                {/* Items */}
                <section className="invoice-section">
                    <h3>
                        <Package size={18} />
                        Order Items
                    </h3>

                    <div className="invoice-table-wrapper">
                        <table className="invoice-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Service / Item</th>
                                    <th>Type</th>
                                    <th className="text-right">Qty / Weight</th>
                                    <th className="text-right">Rate</th>
                                    <th className="text-right">Amount</th>
                                </tr>
                            </thead>

                            <tbody>
                                {items.map((item, index) => (
                                    <tr key={item.id || index}>
                                        <td>{index + 1}</td>

                                        <td>
                                            <strong>
                                                {item.item_name || item.service_name || "—"}
                                            </strong>

                                            {item.category_name && (
                                                <small>{item.category_name}</small>
                                            )}

                                            {item.item_notes && (
                                                <small>{item.item_notes}</small>
                                            )}
                                        </td>

                                        <td>{item.billing_type}</td>

                                        <td className="text-right">
                                            {item.billing_type === "KG"
                                                ? `${item.weight_kg} KG`
                                                : item.quantity}
                                        </td>

                                        <td className="text-right">
                                            ₹{money(item.unit_price)}
                                        </td>

                                        <td className="text-right">
                                            ₹{money(item.line_total)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Billing Summary */}
                <section className="invoice-summary-section">
                    <div className="invoice-notes">
                        <h3>Notes</h3>
                        <p>{order.notes || "No additional notes."}</p>
                    </div>

                    <div className="invoice-summary">
                        <div>
                            <span>Subtotal</span>
                            <strong>₹{money(order.subtotal)}</strong>
                        </div>

                        <div>
                            <span>
                                Discount
                                {order.discount_type === "PERCENT" &&
                                    ` (${order.discount_value}%)`}
                            </span>
                            <strong className="discount-amount">
                                - ₹{money(order.discount_amount)}
                            </strong>
                        </div>

                        <div>
                            <span>
                                GST ({money(order.tax_rate)}%)
                            </span>
                            <strong>₹{money(order.tax_amount)}</strong>
                        </div>

                        {order.supply_type === "INTRA_STATE" ? (
                            <>
                                <div>
                                    <span>CGST</span>
                                    <strong>₹{money(order.cgst_amount)}</strong>
                                </div>

                                <div>
                                    <span>SGST</span>
                                    <strong>₹{money(order.sgst_amount)}</strong>
                                </div>
                            </>
                        ) : (
                            <div>
                                <span>IGST</span>
                                <strong>₹{money(order.igst_amount)}</strong>
                            </div>
                        )}

                        <div className="invoice-grand-total">
                            <span>Grand Total</span>
                            <strong>₹{money(order.grand_total)}</strong>
                        </div>

                        <div>
                            <span>Total Paid</span>
                            <strong>₹{money(paymentSummary.total_paid)}</strong>
                        </div>

                        <div className="invoice-balance">
                            <span>Balance Due</span>
                            <strong>
                                ₹{money(paymentSummary.balance_amount)}
                            </strong>
                        </div>

                        <div>
                            <span>Payment Status</span>
                            <strong>
                                {paymentSummary.payment_status || "UNPAID"}
                            </strong>
                        </div>
                    </div>
                </section>

                {/* Payment History */}
                <section className="invoice-section payment-history-section">
                    <h3>
                        <CreditCard size={18} />
                        Payment History
                    </h3>

                    {payments.length > 0 ? (
                        <div className="invoice-table-wrapper">
                            <table className="invoice-table">
                                <thead>
                                    <tr>
                                        <th>Receipt No.</th>
                                        <th>Date</th>
                                        <th>Method</th>
                                        <th>Transaction Ref.</th>
                                        <th>Received By</th>
                                        <th className="text-right">Amount</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {payments.map((payment) => (
                                        <tr key={payment.id}>
                                            <td>{payment.payment_receipt_no}</td>
                                            <td>{formatDateTime(payment.payment_date)}</td>
                                            <td>{payment.payment_method}</td>
                                            <td>{payment.transaction_reference || "—"}</td>
                                            <td>{payment.received_by_name || "—"}</td>
                                            <td className="text-right">
                                                ₹{money(payment.amount)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="no-payment-message">
                            No payments received yet.
                        </p>
                    )}
                </section>

                <div className="invoice-footer">
                    <p>Thank you for choosing our laundry services!</p>
                    <small>This is a computer-generated invoice.</small>
                </div>

            </div>

            <div className="invoice-bottom-actions no-print">
                <Link to="/orders">Back to Orders</Link>

                <button onClick={handlePrint}>
                    <Printer size={16} />
                    Print Invoice
                </button>
            </div>
        </div>
    );
}

export default OrderDetails;
