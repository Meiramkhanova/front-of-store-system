import React from "react";
import { Link } from "react-router-dom";
import {
  ShoppingBag,
  UserRound,
  LogOut,
  LayoutDashboard,
  ClipboardList,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";

export default function Shell({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="app">
      <aside className="sidebar">
        <Link className="brand" to="/dashboard">
          ATELIER<span>.</span>
        </Link>
        <div className="side-label">STORE MANAGEMENT</div>
        <Link to="/dashboard">
          <LayoutDashboard size={18} /> Dashboard
        </Link>
        <Link to="/products">
          <ShoppingBag size={18} /> Inventory
        </Link>
        <Link to="/orders">
          <ClipboardList size={18} /> Orders List
        </Link>
        <div className="side-label">ACCOUNT</div>
        <Link to="/profile">
          <UserRound size={18} /> Profile
        </Link>
        <div className="side-bottom">
          <div className="avatar">
            {user?.username?.[0]?.toUpperCase() || "G"}
          </div>
          <div className="user-mini">
            <b>{user?.username || "Guest"}</b>
            <small>{user?.email || "Not signed in"}</small>
          </div>
          <button className="icon-btn" onClick={logout} title="Log out">
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <span>ATELIER · STORE MANAGEMENT</span>
          <span className="status">
            <i /> API connected
          </span>
        </header>
        {children}
      </main>
    </div>
  );
}
