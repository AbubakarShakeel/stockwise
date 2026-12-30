export function mapUser(row) {
  return {
    id: row.user_code,
    dbId: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    address: row.address || '',
    role: row.role,
    registeredAt: row.created_at,
  };
}

export function mapProduct(row) {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    originalPrice: Number(row.original_price),
    stock: Number(row.stock),
    minStockThreshold: Number(row.min_stock_threshold),
    status: row.status,
    featured: Boolean(row.featured),
    bestSeller: Boolean(row.best_seller),
    rating: Number(row.rating),
    soldCount: Number(row.sold_count),
    image: row.image || '',
    description: row.description || '',
    specs: Array.isArray(row.specs) ? row.specs : [],
    version: Number(row.version || 1),
    updatedAt: row.updated_at,
  };
}

export function mapOrder(orderRow, items = []) {
  return {
    id: orderRow.id,
    customerId: orderRow.customer_code,
    customerName: orderRow.customer_name,
    customerEmail: orderRow.customer_email,
    shippingAddress: orderRow.shipping_address,
    createdAt: orderRow.created_at,
    totalAmount: Number(orderRow.total_amount),
    orderStatus: orderRow.order_status,
    paymentStatus: orderRow.payment_status,
    paymentMethod: orderRow.payment_method,
    items: items.map((item) => ({
      productId: item.product_id,
      name: item.product_name,
      price: Number(item.unit_price),
      quantity: Number(item.quantity),
    })),
  };
}

export function mapPayment(row) {
  return {
    id: row.id,
    orderId: row.order_id,
    customerName: row.customer_name,
    amount: Number(row.amount),
    status: row.status,
    method: row.method,
    reference: row.transaction_reference,
    paidAt: row.paid_at,
  };
}

export function mapAudit(row) {
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    previousStock: Number(row.previous_stock),
    newStock: Number(row.new_stock),
    reason: row.reason,
    actor: row.actor,
    timestamp: row.created_at,
  };
}
