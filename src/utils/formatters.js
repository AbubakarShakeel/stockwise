export function formatCurrency(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getStockStatus(stock, threshold = 5) {
  if (stock <= 0) {
    return { label: 'Out of Stock', variant: 'danger' };
  }
  if (stock <= threshold) {
    return { label: 'Low Stock', variant: 'warning' };
  }
  return { label: 'In Stock', variant: 'success' };
}

export function getOrderStatusVariant(status) {
  switch (status) {
    case 'Delivered':
    case 'Confirmed':
      return 'success';
    case 'Shipped':
      return 'info';
    case 'Pending':
      return 'warning';
    case 'Cancelled':
    case 'Rejected':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function getPaymentStatusVariant(status) {
  switch (status) {
    case 'Paid':
    case 'Succeeded':
      return 'success';
    case 'Pending':
      return 'warning';
    case 'Failed':
    case 'Refunded':
      return 'danger';
    default:
      return 'neutral';
  }
}
