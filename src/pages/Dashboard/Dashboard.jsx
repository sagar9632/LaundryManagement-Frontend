
import {
  Users,
  ClipboardList,
  Wallet,
  TrendingUp
} from "lucide-react";

const stats = [
  {
    title: "Total Customers",
    value: "0",
    change: "Customer records",
    icon: Users
  },
  {
    title: "Total Orders",
    value: "0",
    change: "Orders received",
    icon: ClipboardList
  },
  {
    title: "Total Revenue",
    value: "₹0.00",
    change: "Revenue overview",
    icon: Wallet
  },
  {
    title: "Pending Payments",
    value: "₹0.00",
    change: "Outstanding balance",
    icon: TrendingUp
  }
];

export default function Dashboard() {
  return (
    <div className="dashboard">
      <div className="page-heading">
        <div>
          <h1>Dashboard</h1>
          <p>Monitor your laundry business performance.</p>
        </div>

        <button className="primary-button">
          + Create New Order
        </button>
      </div>

      <div className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={stat.title}>
              <div className="stat-top">
                <span>{stat.title}</span>
                <div className="stat-icon">
                  <Icon size={21} />
                </div>
              </div>

              <h2>{stat.value}</h2>
              <p>{stat.change}</p>
            </div>
          );
        })}
      </div>

      <div className="dashboard-grid">
        <div className="content-card">
          <h3>Order Overview</h3>
          <p className="muted">
            Order analytics will appear here once connected to your backend.
          </p>
          <div className="empty-chart">
            <TrendingUp size={42} />
            <span>Analytics coming soon</span>
          </div>
        </div>

        <div className="content-card">
          <h3>Order Status</h3>
          <div className="status-list">
            <p>Received <strong>0</strong></p>
            <p>Processing <strong>0</strong></p>
            <p>Ready <strong>0</strong></p>
            <p>Delivered <strong>0</strong></p>
          </div>
        </div>
      </div>
    </div>
  );
}
