
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Users,
    ClipboardList,
    Shirt,
    IndianRupee,
    Wallet,
    TrendingUp,
    RefreshCw,
    AlertCircle,
    ArrowUpRight,
    Clock,
    CheckCircle2,
    Package,
    CreditCard
} from "lucide-react";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    PieChart,
    Pie,
    Cell,
    Legend
} from "recharts";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import "./Dashboard.css";

const currency = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value || 0));

const numberFormat = (value) =>
    new Intl.NumberFormat("en-IN").format(Number(value || 0));

const statusColors = {
    RECEIVED: "#64748b",
    PROCESSING: "#3b82f6",
    READY: "#10b981",
    DELIVERED: "#8b5cf6",
    CANCELLED: "#ef4444"
};

const formatDate = (value) => {
    if (!value) return "—";

    return new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const Dashboard = () => {
    const { user } = useAuth();

    const [summary, setSummary] = useState(null);
    const [revenue, setRevenue] = useState([]);
    const [orderStatus, setOrderStatus] = useState([]);
    const [recent, setRecent] = useState({
        recent_orders: [],
        recent_payments: []
    });

    const [period, setPeriod] = useState("monthly");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadDashboard = async () => {
        try {
            setLoading(true);
            setError("");

            const [
                summaryResponse,
                revenueResponse,
                statusResponse,
                recentResponse
            ] = await Promise.all([
                api.get("/dashboard/summary"),
                api.get(`/dashboard/revenue?period=${period}`),
                api.get("/dashboard/order-status"),
                api.get("/dashboard/recent")
            ]);

            setSummary(summaryResponse.data.data || null);
            setRevenue(revenueResponse.data.data || []);
            setOrderStatus(statusResponse.data.data || []);
            setRecent(recentResponse.data.data || {
                recent_orders: [],
                recent_payments: []
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load dashboard data. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
    }, [period]);

    const statusChartData = orderStatus.map((item) => ({
        name: item.status,
        value: Number(item.total || 0),
        color: statusColors[item.status] || "#94a3b8"
    }));

    const cards = summary
        ? [
            {
                title: "Total Orders",
                value: numberFormat(summary.total_orders),
                subtitle: `${numberFormat(summary.today_orders)} orders today`,
                icon: ClipboardList,
                color: "blue"
            },
            {
                title: "Total Customers",
                value: numberFormat(summary.total_customers),
                subtitle: "Active customers",
                icon: Users,
                color: "purple"
            },
            {
                title: "Today's Collection",
                value: currency(summary.today_collection),
                subtitle: "Payments received today",
                icon: IndianRupee,
                color: "green"
            },
            {
                title: "Outstanding Balance",
                value: currency(summary.outstanding_balance),
                subtitle: "Pending collections",
                icon: Wallet,
                color: "orange"
            }
        ]
        : [];

    if (loading && !summary) {
        return (
            <div className="dashboard-page">
                <div className="dashboard-loading">
                    <RefreshCw size={28} className="spin" />
                    <p>Loading dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard-page">
            <div className="dashboard-header">
                <div>
                    <h1>Dashboard</h1>
                    <p>
                        Welcome back, {user?.name || "Admin"}.
                        Here's your laundry business overview.
                    </p>
                </div>

                <div className="dashboard-header-actions">
                    <Link to="/reports" className="dashboard-report-link">
                        <TrendingUp size={17} />
                        View Reports
                    </Link>

                    <button
                        className="dashboard-refresh-btn"
                        onClick={loadDashboard}
                        disabled={loading}
                        title="Refresh dashboard"
                    >
                        <RefreshCw size={17} className={loading ? "spin" : ""} />
                    </button>
                </div>
            </div>

            {error && (
                <div className="dashboard-error">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                    <button onClick={loadDashboard}>Retry</button>
                </div>
            )}

            <div className="dashboard-stat-grid">
                {cards.map((card) => {
                    const Icon = card.icon;

                    return (
                        <div className="dashboard-stat-card" key={card.title}>
                            <div className={`dashboard-stat-icon ${card.color}`}>
                                <Icon size={22} />
                            </div>

                            <div className="dashboard-stat-content">
                                <span>{card.title}</span>
                                <h2>{card.value}</h2>
                                <small>{card.subtitle}</small>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="dashboard-secondary-grid">
                <div className="dashboard-stat-card compact">
                    <div className="dashboard-stat-icon teal">
                        <Shirt size={21} />
                    </div>
                    <div className="dashboard-stat-content">
                        <span>Active Services</span>
                        <h2>{numberFormat(summary?.total_services)}</h2>
                    </div>
                </div>

                <div className="dashboard-stat-card compact">
                    <div className="dashboard-stat-icon green">
                        <CreditCard size={21} />
                    </div>
                    <div className="dashboard-stat-content">
                        <span>Total Collection</span>
                        <h2>{currency(summary?.total_collected)}</h2>
                    </div>
                </div>
            </div>

            <div className="dashboard-chart-grid">
                <section className="dashboard-panel">
                    <div className="dashboard-panel-header">
                        <div>
                            <h3>Collection Overview</h3>
                            <p>Actual payments received</p>
                        </div>

                        <select
                            value={period}
                            onChange={(e) => setPeriod(e.target.value)}
                            className="dashboard-select"
                        >
                            <option value="daily">Last 7 Days</option>
                            <option value="monthly">Last 12 Months</option>
                        </select>
                    </div>

                    <div className="dashboard-chart">
                        {revenue.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={revenue}
                                    margin={{ top: 10, right: 10, left: 5, bottom: 5 }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                        stroke="var(--border-color)"
                                    />
                                    <XAxis
                                        dataKey="label"
                                        tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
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
                                        formatter={(value) => [currency(value), "Collection"]}
                                        contentStyle={{
                                            background: "var(--card-bg)",
                                            border: "1px solid var(--border-color)",
                                            borderRadius: 10,
                                            color: "var(--text-primary)"
                                        }}
                                    />
                                    <Bar
                                        dataKey="collection"
                                        fill="#3b82f6"
                                        radius={[6, 6, 0, 0]}
                                        maxBarSize={42}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="dashboard-empty">
                                <TrendingUp size={28} />
                                <p>No collection data available</p>
                            </div>
                        )}
                    </div>
                </section>

                <section className="dashboard-panel">
                    <div className="dashboard-panel-header">
                        <div>
                            <h3>Order Status</h3>
                            <p>Current order distribution</p>
                        </div>
                    </div>

                    <div className="dashboard-status-chart">
                        {statusChartData.some((item) => item.value > 0) ? (
                            <>
                                <ResponsiveContainer width="100%" height={230}>
                                    <PieChart>
                                        <Pie
                                            data={statusChartData.filter((item) => item.value > 0)}
                                            dataKey="value"
                                            nameKey="name"
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={58}
                                            outerRadius={88}
                                            paddingAngle={3}
                                        >
                                            {statusChartData
                                                .filter((item) => item.value > 0)
                                                .map((item) => (
                                                    <Cell
                                                        key={item.name}
                                                        fill={item.color}
                                                    />
                                                ))}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>

                                <div className="dashboard-status-legend">
                                    {statusChartData.map((item) => (
                                        <div key={item.name}>
                                            <span>
                                                <i style={{ background: item.color }} />
                                                {item.name}
                                            </span>
                                            <strong>{numberFormat(item.value)}</strong>
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="dashboard-empty">
                                <Package size={28} />
                                <p>No orders available</p>
                            </div>
                        )}
                    </div>
                </section>
            </div>

            <section className="dashboard-panel dashboard-order-summary">
                <div className="dashboard-panel-header">
                    <div>
                        <h3>Order Pipeline</h3>
                        <p>Orders grouped by current status</p>
                    </div>
                </div>

                <div className="dashboard-pipeline">
                    {[
                        ["Received", summary?.order_status?.received, "received"],
                        ["Processing", summary?.order_status?.processing, "processing"],
                        ["Ready", summary?.order_status?.ready, "ready"],
                        ["Delivered", summary?.order_status?.delivered, "delivered"],
                        ["Cancelled", summary?.order_status?.cancelled, "cancelled"]
                    ].map(([label, value, key]) => (
                        <div className="dashboard-pipeline-item" key={key}>
                            <span className={`pipeline-dot ${key}`} />
                            <span>{label}</span>
                            <strong>{numberFormat(value)}</strong>
                        </div>
                    ))}
                </div>
            </section>

            <div className="dashboard-recent-grid">
                <section className="dashboard-panel">
                    <div className="dashboard-panel-header">
                        <div>
                            <h3>Recent Orders</h3>
                            <p>Latest customer orders</p>
                        </div>
                        <Link to="/orders" className="dashboard-view-all">
                            View All <ArrowUpRight size={15} />
                        </Link>
                    </div>

                    <div className="dashboard-table-wrap">
                        <table className="dashboard-table">
                            <thead>
                                <tr>
                                    <th>Invoice</th>
                                    <th>Customer</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recent.recent_orders?.length ? (
                                    recent.recent_orders.map((order) => (
                                        <tr key={order.id}>
                                            <td>
                                                <Link to={`/orders/${order.id}`}>
                                                    {order.invoice_no}
                                                </Link>
                                                <small>{formatDate(order.order_date)}</small>
                                            </td>
                                            <td>{order.customer_name}</td>
                                            <td>{currency(order.grand_total)}</td>
                                            <td>
                                                <span className={`dashboard-status-badge ${order.order_status?.toLowerCase()}`}>
                                                    {order.order_status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="4" className="dashboard-table-empty">
                                            No recent orders found
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="dashboard-panel">
                    <div className="dashboard-panel-header">
                        <div>
                            <h3>Recent Payments</h3>
                            <p>Latest received payments</p>
                        </div>
                        <Link to="/payments" className="dashboard-view-all">
                            View All <ArrowUpRight size={15} />
                        </Link>
                    </div>

                    <div className="dashboard-payment-list">
                        {recent.recent_payments?.length ? (
                            recent.recent_payments.map((payment) => (
                                <div className="dashboard-payment-item" key={payment.id}>
                                    <div className="dashboard-payment-icon">
                                        <IndianRupee size={18} />
                                    </div>

                                    <div className="dashboard-payment-info">
                                        <strong>{payment.customer_name}</strong>
                                        <span>
                                            {payment.invoice_no} · {payment.payment_method}
                                        </span>
                                        <small>{formatDate(payment.payment_date)}</small>
                                    </div>

                                    <strong className="dashboard-payment-amount">
                                        {currency(payment.amount)}
                                    </strong>
                                </div>
                            ))
                        ) : (
                            <div className="dashboard-empty">
                                <CreditCard size={25} />
                                <p>No recent payments found</p>
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
};

export default Dashboard;
