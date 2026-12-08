
import {
  LayoutDashboard,
  FileText,
  Upload,
  ShieldAlert,
  ChartNoAxesCombined,
  Bot,
  Settings,
} from "lucide-react";

import { NavLink } from "react-router-dom";

function Sidebar() {
  return (
    <aside className="sidebar">

      <div className="logo">
        <div className="logo-icon">F</div>
        <h2>FinOps Copilot</h2>
      </div>

      <p className="menu-label">MAIN MENU</p>

      <nav className="sidebar-menu">

        <NavLink to="/" end className={({ isActive }) =>
          `menu-item ${isActive ? "active" : ""}`
        }>
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </NavLink>

        <NavLink to="/invoices" className="menu-item">
          <FileText size={20} />
          <span>Invoices</span>
        </NavLink>

        <NavLink to="/upload" className={({ isActive }) =>
          `menu-item ${isActive ? "active" : ""}`
        }>
          <Upload size={20} />
          <span>Upload Invoice</span>
        </NavLink>

        <NavLink to="/risk" className="menu-item">
          <ShieldAlert size={20} />
          <span>Risk Analysis</span>
        </NavLink>

        <NavLink to="/forecast" className="menu-item">
          <ChartNoAxesCombined size={20} />
          <span>Forecasting</span>
        </NavLink>

        <NavLink to="/copilot" className="menu-item">
          <Bot size={20} />
          <span>Finance Copilot</span>
        </NavLink>

      </nav>

      <div className="sidebar-bottom">
        <a href="#" className="menu-item">
          <Settings size={20} />
          <span>Settings</span>
        </a>
      </div>

    </aside>
  );
}

export default Sidebar;
