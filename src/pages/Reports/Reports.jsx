
import { useState } from "react";
import {
    Download,
    FileSpreadsheet,
    RefreshCw,
    AlertCircle,
    CalendarDays,
    IndianRupee
} from "lucide-react";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from "recharts";

import api from "../../services/api";
import "../../pages/Dashboard/Dashboard.css";

const getLocalDate = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const currency = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value || 0));

const formatDate = (value) => {
    if (!value) return "—";

    return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const escapeCsv = (value) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
};

const Reports = () => {
    const today = getLocalDate();

    const [fromDate, setFromDate] = useState(today);
    const [toDate, setToDate] = useState(today);
    const [report, setReport] = useState(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const loadReport = async () => {
        if (!fromDate || !toDate) {
            setError("Please select both dates.");
            return;
        }

        if (fromDate > toDate) {
            setError("From date cannot be later than To date.");
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                `/dashboard/reports?from=${fromDate}&to=${toDate}`
            );

            if (!response.data.success) {
                throw new Error("Unable to generate report.");
            }

            setReport(response.data.data);
        } catch (err) {
            setReport(null);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load report."
            );
        } finally {
            setLoading(false);
        }
    };

    const exportCsv = () => {
        if (!report) return;

        const rows = [
            ["Laundry Management - Sales & Collection Report"],
            ["From Date", report.from],
            ["To Date", report.to],
            [],
            ["Order Summary"],
            ["Total Orders", report.orders.total_orders],
            ["Subtotal", report.orders.subtotal],
            ["Discount", report.orders.discount_amount],
            ["Tax", report.orders.tax_amount],
            ["Order Grand Total", report.orders.grand_total],
            [],
            ["Payment Summary"],
            ["Payment Count", report.payments.payment_count],
            ["Total Collection", report.payments.total_collection],
            [],
            ["Daily Collection"],
            ["Date", "Collection"],
            ...report.daily_collection.map((item) => [
                item.date,
                item.collection
            ]),
            [],
            ["Payment Method Summary"],
            ["Payment Method", "Payment Count", "Total Amount"],
            ...report.payment_methods.map((item) => [
                item.method,
                item.payment_count,
                item.total_amount
            ])
        ];

        const csvContent = "\uFEFF" + rows
            .map((row) => row.map(escapeCsv).join(","))
            .join("\r\n");

        const blob = new Blob([csvContent], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `Laundry-Report-${report.from}-to-${report.to}.csv`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    };

    return (
        <div className="reports-page">
            <div className="reports-header">
                <div>
                    <h1>Reports</h1>
                    <p>Analyze sales, orders and payment collections.</p>
                </div>

                {report && (
                    <button
                        className="report-export-btn"
                        onClick={exportCsv}
                    >
                        <Download size={17} />
                        Export CSV
                    </button>
                )}
            </div>

            <div className="report-filter">
                <div className="report-filter-group">
                    <label>From Date</label>
                    <input
                        type="date"
                        value={fromDate}
                        max={today}
                        onChange={(e) => setFromDate(e.target.value)}
                    />
                </div>

                <div className="report-filter-group">
                    <label>To Date</label>
                    <input
                        type="date"
                        value={toDate}
                        min={fromDate}
                        max={today}
                        onChange={(e) => setToDate(e.target.value)}
                    />
                </div>

                <button
                    className="report-primary-btn"
                    onClick={loadReport}
                    disabled={loading}
                >
                    {loading ? (
                        <RefreshCw size={16} className="spin" />
                    ) : (
                        <CalendarDays size={16} />
                    )}
                    {loading ? "Generating..." : "Generate Report"}
                </button>
            </div>

            {error && (
                <div className="report-message error">
                    <AlertCircle size={17} />
                    {error}
                </div>
            )}

            {!report && !loading && !error && (
                <div className="dashboard-panel dashboard-empty">
                    <FileSpreadsheet size={34} />
                    <p>Select a date range and generate your report.</p>
                </div>
            )}

            {report && (
                <>
                    <div className="report-message success">
                        <CalendarDays size={17} />
                        Report period: {formatDate(report.from)} – {formatDate(report.to)}
                    </div>

                    <div className="report-summary-grid">
                        <div className="report-summary-card">
                            <span>Total Orders</span>
                            <strong>{Number(report.orders.total_orders || 0).toLocaleString("en-IN")}</strong>
                        </div>

                        <div className="report-summary-card">
                            <span>Order Grand Total</span>
                            <strong>{currency(report.orders.grand_total)}</strong>
                        </div>

                        <div className="report-summary-card">
                            <span>Total Collection</span>
                            <strong>{currency(report.payments.total_collection)}</strong>
                        </div>

                        <div className="report-summary-card">
                            <span>Payment Transactions</span>
                            <strong>{Number(report.payments.payment_count || 0).toLocaleString("en-IN")}</strong>
                        </div>
                    </div>

                    <div className="report-content-grid">
                        <section className="dashboard-panel">
                            <div className="dashboard-panel-header">
                                <div>
                                    <h3>Daily Collection</h3>
                                    <p>Payments received during selected period</p>
                                </div>
                            </div>

                            <div className="report-chart">
                                {report.daily_collection.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart
                                            data={report.daily_collection.map((item) => ({
                                                ...item,
                                                label: formatDate(item.date)
                                            }))}
                                            margin={{ top: 10, right: 10, left: 5, bottom: 5 }}
                                        >
                                            <CartesianGrid
                                                strokeDasharray="3 3"
                                                vertical={false}
                                                stroke="var(--border-color)"
                                            />
                                            <XAxis
                                                dataKey="label"
                                                tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <YAxis
                                                tickFormatter={(value) =>
                                                    value >= 1000
                                                        ? `₹${(value / 1000).toFixed(0)}k`
                                                        : `₹${value}`
                                                }
                                                tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                                                axisLine={false}
                                                tickLine={false}
                                                width={65}
                                            />
                                            <Tooltip
                                                formatter={(value) => [
                                                    currency(value),
                                                    "Collection"
                                                ]}
                                                contentStyle={{
                                                    background: "var(--card-bg)",
                                                    border: "1px solid var(--border-color)",
                                                    borderRadius: 10,
                                                    color: "var(--text-primary)"
                                                }}
                                            />
                                            <Bar
                                                dataKey="collection"
                                                fill="#10b981"
                                                radius={[6, 6, 0, 0]}
                                                maxBarSize={45}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="dashboard-empty">
                                        <IndianRupee size={28} />
                                        <p>No collections in this period</p>
                                    </div>
                                )}
                            </div>
                        </section>

                        <section className="dashboard-panel">
                            <div className="dashboard-panel-header">
                                <div>
                                    <h3>Order Amount Breakdown</h3>
                                    <p>Order totals excluding cancelled orders</p>
                                </div>
                            </div>

                            <table className="report-data-table">
                                <tbody>
                                    <tr>
                                        <td>Subtotal</td>
                                        <td>{currency(report.orders.subtotal)}</td>
                                    </tr>
                                    <tr>
                                        <td>Discount</td>
                                        <td>{currency(report.orders.discount_amount)}</td>
                                    </tr>
                                    <tr>
                                        <td>Tax</td>
                                        <td>{currency(report.orders.tax_amount)}</td>
                                    </tr>
                                    <tr>
                                        <th>Grand Total</th>
                                        <th>{currency(report.orders.grand_total)}</th>
                                    </tr>
                                </tbody>
                            </table>
                        </section>
                    </div>

                    <section className="dashboard-panel">
                        <div className="dashboard-panel-header">
                            <div>
                                <h3>Daily Collection Details</h3>
                                <p>Date-wise payment collection</p>
                            </div>
                        </div>

                        <div className="dashboard-table-wrap">
                            <table className="report-data-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Collection</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {report.daily_collection.length > 0 ? (
                                        report.daily_collection.map((item) => (
                                            <tr key={item.date}>
                                                <td>{formatDate(item.date)}</td>
                                                <td>{currency(item.collection)}</td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="2">No collection records found.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section className="dashboard-panel" style={{ marginTop: 20 }}>
                        <div className="dashboard-panel-header">
                            <div>
                                <h3>Payment Method Summary</h3>
                                <p>Collection grouped by payment method</p>
                            </div>
                        </div>

                        <div className="dashboard-table-wrap">
                            <table className="report-data-table">
                                <thead>
                                    <tr>
                                        <th>Payment Method</th>
                                        <th>Transactions</th>
                                        <th>Total Collection</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {report.payment_methods.length > 0 ? (
                                        report.payment_methods.map((item) => (
                                            <tr key={item.method}>
                                                <td>{item.method.replaceAll("_", " ")}</td>
                                                <td>{item.payment_count}</td>
                                                <td>{currency(item.total_amount)}</td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="3">No payment records found.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </>
            )}
        </div>
    );
};

export default Reports;
