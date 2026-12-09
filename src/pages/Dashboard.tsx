
import {
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  ArrowUpRight,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { useNavigate } from "react-router-dom";

// Dashboard statistics (temporary dummy data)
const stats = [
  {
    title: "Total Invoices",
    value: "1,248",
    change: "+12.5%",
    description: "Compared to last month",
    icon: FileText,
    color: "blue",
  },
  {
    title: "Pending Invoices",
    value: "186",
    change: "Needs attention",
    description: "Awaiting verification",
    icon: Clock,
    color: "orange",
  },
  {
    title: "Approved Invoices",
    value: "982",
    change: "+8.2%",
    description: "Compared to last month",
    icon: CheckCircle,
    color: "green",
  },
  {
    title: "Risk Alerts",
    value: "24",
    change: "Requires review",
    description: "Potential anomalies detected",
    icon: AlertTriangle,
    color: "red",
  },
];

// Recent invoice dummy data
const invoices = [
  {
    id: "INV-1025",
    vendor: "ABC Technologies",
    date: "08 Dec 2026",
    amount: "₹45,000",
    status: "Approved",
  },
  {
    id: "INV-1026",
    vendor: "Global Solutions",
    date: "07 Dec 2026",
    amount: "₹28,500",
    status: "Pending",
  },
  {
    id: "INV-1027",
    vendor: "Tech Supplies Ltd.",
    date: "06 Dec 2026",
    amount: "₹76,200",
    status: "Flagged",
  },
  {
    id: "INV-1028",
    vendor: "Prime Services",
    date: "05 Dec 2026",
    amount: "₹19,800",
    status: "Approved",
  },
];

const paymentData = [
  { month: "Jan", payments: 45000 },
  { month: "Feb", payments: 62000 },
  { month: "Mar", payments: 55000 },
  { month: "Apr", payments: 78000 },
  { month: "May", payments: 68000 },
  { month: "Jun", payments: 95000 },
];

function Dashboard() {
  const navigate = useNavigate();
  return (
    <div className="dashboard">

      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <h1>Overview</h1>
          <p>Monitor your accounts payable operations.</p>
        </div>

        <button
  className="primary-btn"
  onClick={() => navigate("/upload")}
>
  + Upload Invoice
</button>
      </div>

      {/* Statistics Cards */}
      <div className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={stat.title}>
              <div className="stat-card-top">
                <span>{stat.title}</span>

                <div className={`stat-icon ${stat.color}`}>
                  <Icon size={21} />
                </div>
              </div>

              <h2>{stat.value}</h2>

              <div className="stat-change">
                <TrendingUp size={14} />
                <span>{stat.change}</span>
              </div>

              <p>{stat.description}</p>
            </div>
          );
        })}
      </div>

      {/* Payment Analytics */}
      <div className="content-card analytics-card">
        <div className="card-heading">
          <div>
            <h3>Payment Analytics</h3>
            <p>Monthly payment overview</p>
          </div>
          <span className="chart-label">Last 6 Months</span>
        </div>

        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={paymentData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />

            <XAxis dataKey="month" />

            <YAxis
              tickFormatter={(value) => `₹${value / 1000}k`}
            />

            <Tooltip
              formatter={(value) => [
                `₹${Number(value).toLocaleString("en-IN")}`,
                "Payments",
              ]}
            />

            <Bar
              dataKey="payments"
              fill="#2563eb"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Main Dashboard Content */}
      <div className="dashboard-content">

        {/* Recent Invoices */}
        <div className="content-card invoice-card">
          <div className="card-heading">
            <div>
              <h3>Recent Invoices</h3>
              <p>Latest invoice activity</p>
            </div>

            <button className="view-all-btn">
              View all <ArrowUpRight size={15} />
            </button>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Invoice ID</th>
                  <th>Vendor</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td>{invoice.id}</td>
                    <td>{invoice.vendor}</td>
                    <td>{invoice.date}</td>
                    <td>{invoice.amount}</td>
                    <td>
                      <span
                        className={`status ${invoice.status.toLowerCase()}`}
                      >
                        {invoice.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Insights */}
        <div className="content-card insights-card">
          <h3>Quick Insights</h3>
          <p>Accounts payable summary</p>

          <div className="insight-item">
            <div className="insight-icon blue">
              <FileText size={19} />
            </div>
            <div>
              <strong>186 Pending</strong>
              <span>Invoices awaiting review</span>
            </div>
          </div>

          <div className="insight-item">
            <div className="insight-icon orange">
              <Clock size={19} />
            </div>
            <div>
              <strong>12 Due Soon</strong>
              <span>Payments approaching due date</span>
            </div>
          </div>

          <div className="insight-item">
            <div className="insight-icon red">
              <AlertTriangle size={19} />
            </div>
            <div>
              <strong>24 Risk Alerts</strong>
              <span>Require human verification</span>
            </div>
          </div>

          <div className="insight-item">
            <div className="insight-icon green">
              <CheckCircle size={19} />
            </div>
            <div>
              <strong>98.2% Accuracy</strong>
              <span>Illustrative extraction accuracy</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default Dashboard;
