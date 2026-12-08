
import { Bell, Search } from "lucide-react";

function Navbar() {
  return (
    <header className="navbar">

      {/* Page Information */}
      <div className="navbar-title">
        <h2>Dashboard</h2>
        <p>Welcome back! Here's your finance overview.</p>
      </div>

      {/* Right Section */}
      <div className="navbar-right">

        {/* Search */}
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search invoices..."
          />
        </div>

        {/* Notifications */}
        <button className="notification-btn">
          <Bell size={20} />
        </button>

        {/* Profile */}
        <div className="profile">
          <div className="avatar">AD</div>

          <div className="profile-info">
            <strong>Admin</strong>
            <span>Finance Manager</span>
          </div>
        </div>

      </div>
    </header>
  );
}

export default Navbar;
