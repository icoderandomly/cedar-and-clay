import { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import api from '../services/api';
import { formatCurrency } from '../utils/currency';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/users')
      .then((res) => setUsers(res.data.users || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayout
      title="Registered Accounts"
      subtitle="Overview of customers and studio administrators."
    >
      <div className="card">
        {loading ? (
          <p>Loading accounts...</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Orders</th>
                  <th>Total Spent</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span
                        className={`badge ${
                          u.role === 'admin' ? 'badge-terracotta' : 'badge-sage'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td>{u.ordersCount}</td>
                    <td>{formatCurrency(u.totalSpent)}</td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
