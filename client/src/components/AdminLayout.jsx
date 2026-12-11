import { BarChart3, FolderTree, Package, ShoppingBag, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';

export default function AdminLayout({ title, subtitle, action, children }) {
  return (
    <div className="container page-section">
      <div className="section-header">
        <div>
          <h1>{title}</h1>
          {subtitle && <p className="section-subtitle">{subtitle}</p>}
        </div>
        {action}
      </div>

      <div className="dashboard-shell">
        <aside className="dashboard-sidebar">
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--ink-soft)',
              padding: '4px 12px 10px'
            }}
          >
            Admin Studio
          </div>
          <NavLink to="/admin" end className="sidebar-link">
            <BarChart3 size={16} /> Overview &amp; Sales
          </NavLink>
          <NavLink to="/admin/products" className="sidebar-link">
            <Package size={16} /> Products &amp; Stock
          </NavLink>
          <NavLink to="/admin/categories" className="sidebar-link">
            <FolderTree size={16} /> Categories
          </NavLink>
          <NavLink to="/admin/orders" className="sidebar-link">
            <ShoppingBag size={16} /> Orders
          </NavLink>
          <NavLink to="/admin/users" className="sidebar-link">
            <Users size={16} /> Customers
          </NavLink>
        </aside>

        <div>{children}</div>
      </div>
    </div>
  );
}
