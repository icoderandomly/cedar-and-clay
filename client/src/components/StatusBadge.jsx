const STATUS_STYLES = {
  Placed: 'badge-terracotta',
  Confirmed: 'badge-ochre',
  Shipped: 'badge-ochre',
  Delivered: 'badge-sage',
  Cancelled: 'badge-danger',
  'Paid (Test Mode)': 'badge-sage',
  'Refunded (Test Mode)': 'badge-neutral',
  Pending: 'badge-ochre',
  'Failed (Test Mode)': 'badge-danger'
};

export default function StatusBadge({ status }) {
  const cls = STATUS_STYLES[status] || 'badge-neutral';
  return <span className={`badge ${cls}`}>{status}</span>;
}
