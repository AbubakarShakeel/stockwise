import { MOCK_CATEGORIES } from '../../data/mock/categories';
import { MOCK_CUSTOMERS } from '../../data/mock/customers';
import { MOCK_INVENTORY_AUDIT } from '../../data/mock/inventoryAudit';
import { MOCK_ORDERS } from '../../data/mock/orders';
import { MOCK_PAYMENTS } from '../../data/mock/payments';
import { MOCK_PRODUCTS } from '../../data/mock/products';
import { MOCK_DAILY_SALES, MOCK_MONTHLY_SALES } from '../../data/mock/salesReports';
import { storage } from '../../utils/storage';

const DEMO_DB_KEY = 'stockwise_demo_db_v2';

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

function buildInitialDb() {
  return {
    categories: structuredClone(MOCK_CATEGORIES),
    products: structuredClone(MOCK_PRODUCTS),
    customers: structuredClone(MOCK_CUSTOMERS),
    orders: structuredClone(MOCK_ORDERS),
    payments: structuredClone(MOCK_PAYMENTS),
    inventoryAudit: structuredClone(MOCK_INVENTORY_AUDIT),
    dailySales: structuredClone(MOCK_DAILY_SALES),
    monthlySales: structuredClone(MOCK_MONTHLY_SALES),
    settings: {
      storeName: 'STOCKWISE',
      defaultLowStockThreshold: 5,
      currency: 'USD',
      concurrencyStrategy: 'pessimistic',
    },
  };
}

function readDb() {
  const existing = storage.get(DEMO_DB_KEY);
  if (existing && Array.isArray(existing.products)) {
    return existing;
  }
  const initial = buildInitialDb();
  storage.set(DEMO_DB_KEY, initial);
  return initial;
}

function writeDb(db) {
  storage.set(DEMO_DB_KEY, db);
  return db;
}

function nextId(prefix, list) {
  const numbers = list
    .map((item) => {
      const match = String(item.id || '').match(/(\d+)$/);
      return match ? Number(match[1]) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  const max = numbers.length ? Math.max(...numbers) : 1000;
  return `${prefix}-${max + 1}`;
}

export const mockAdapter = {
  async resetDemoDatabase() {
    await delay(150);
    const fresh = buildInitialDb();
    writeDb(fresh);
    return fresh;
  },

  async getSettings() {
    await delay(100);
    return readDb().settings;
  },

  async updateSettings(patch) {
    await delay(150);
    const db = readDb();
    db.settings = { ...db.settings, ...patch };
    writeDb(db);
    return db.settings;
  },

  async getCategories() {
    await delay(120);
    const db = readDb();
    return db.categories.map((cat) => ({
      ...cat,
      productCount: db.products.filter((p) => p.category === cat.name).length,
    }));
  },

  async getProducts(filters = {}) {
    await delay(160);
    const db = readDb();
    let list = [...db.products];

    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q)
      );
    }

    if (filters.category && filters.category !== 'All') {
      list = list.filter((p) => p.category === filters.category);
    }

    if (filters.availability) {
      if (filters.availability === 'in_stock') {
        list = list.filter((p) => p.stock > p.minStockThreshold);
      } else if (filters.availability === 'low_stock') {
        list = list.filter((p) => p.stock > 0 && p.stock <= p.minStockThreshold);
      } else if (filters.availability === 'out_of_stock') {
        list = list.filter((p) => p.stock <= 0);
      } else if (filters.availability === 'available') {
        list = list.filter((p) => p.stock > 0);
      }
    }

    if (filters.sortBy) {
      switch (filters.sortBy) {
        case 'price_asc':
          list.sort((a, b) => a.price - b.price);
          break;
        case 'price_desc':
          list.sort((a, b) => b.price - a.price);
          break;
        case 'name_asc':
          list.sort((a, b) => a.name.localeCompare(b.name));
          break;
        case 'name_desc':
          list.sort((a, b) => b.name.localeCompare(a.name));
          break;
        case 'best_selling':
          list.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
          break;
        default:
          break;
      }
    }

    return list;
  },

  async getProductById(productId) {
    await delay(140);
    const db = readDb();
    const product = db.products.find((p) => p.id === productId);
    if (!product) {
      throw new Error(`Product "${productId}" not found.`);
    }
    return product;
  },

  async createProduct(payload) {
    await delay(200);
    const db = readDb();
    const newProduct = {
      id: nextId('PROD', db.products),
      sku: payload.sku || `SW-${Math.floor(100 + Math.random() * 900)}`,
      name: payload.name.trim(),
      category: payload.category,
      price: Number(payload.price),
      originalPrice: Number(payload.originalPrice || payload.price),
      stock: Number(payload.stock ?? 0),
      minStockThreshold: Number(payload.minStockThreshold ?? db.settings.defaultLowStockThreshold),
      status: payload.status || 'Active',
      featured: Boolean(payload.featured),
      bestSeller: Boolean(payload.bestSeller),
      rating: 4.7,
      soldCount: 0,
      updatedAt: new Date().toISOString(),
      image:
        payload.image ||
        'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
      description: payload.description || 'Enterprise-ready hardware engineered for reliability.',
      specs: Array.isArray(payload.specs) && payload.specs.length
        ? payload.specs
        : ['1-Year Manufacturer Warranty', 'Quality Inspected Stock'],
    };

    db.products.unshift(newProduct);

    if (newProduct.stock > 0) {
      db.inventoryAudit.unshift({
        id: nextId('AUD', db.inventoryAudit),
        productId: newProduct.id,
        productName: newProduct.name,
        previousStock: 0,
        newStock: newProduct.stock,
        reason: 'Initial product creation',
        actor: 'Admin Catalog Desk',
        timestamp: new Date().toISOString(),
      });
    }

    writeDb(db);
    return newProduct;
  },

  async updateProduct(productId, payload) {
    await delay(200);
    const db = readDb();
    const idx = db.products.findIndex((p) => p.id === productId);
    if (idx === -1) throw new Error('Product not found.');

    const existing = db.products[idx];
    const nextStock = payload.stock !== undefined ? Number(payload.stock) : existing.stock;

    if (nextStock !== existing.stock) {
      db.inventoryAudit.unshift({
        id: nextId('AUD', db.inventoryAudit),
        productId: existing.id,
        productName: payload.name || existing.name,
        previousStock: existing.stock,
        newStock: nextStock,
        reason: 'Product edit stock update',
        actor: 'Admin Catalog Desk',
        timestamp: new Date().toISOString(),
      });
    }

    const updated = {
      ...existing,
      ...payload,
      price: payload.price !== undefined ? Number(payload.price) : existing.price,
      stock: nextStock,
      minStockThreshold:
        payload.minStockThreshold !== undefined
          ? Number(payload.minStockThreshold)
          : existing.minStockThreshold,
      updatedAt: new Date().toISOString(),
    };

    db.products[idx] = updated;
    writeDb(db);
    return updated;
  },

  async deleteProduct(productId) {
    await delay(180);
    const db = readDb();
    const exists = db.products.some((p) => p.id === productId);
    if (!exists) throw new Error('Product not found.');
    db.products = db.products.filter((p) => p.id !== productId);
    writeDb(db);
    return { deletedId: productId };
  },

  async getCustomers() {
    await delay(150);
    return readDb().customers;
  },

  async upsertCustomer(profile) {
    await delay(100);
    const db = readDb();
    const now = new Date().toISOString();
    const idx = db.customers.findIndex(
      (c) =>
        (profile.id && c.id === profile.id) ||
        (profile.email && c.email.toLowerCase() === profile.email.toLowerCase())
    );

    if (idx !== -1) {
      db.customers[idx] = {
        ...db.customers[idx],
        name: profile.name ?? db.customers[idx].name,
        email: profile.email ?? db.customers[idx].email,
        phone: profile.phone ?? db.customers[idx].phone,
        address: profile.address ?? db.customers[idx].address,
      };
      writeDb(db);
      return db.customers[idx];
    }

    const newCustomer = {
      id: profile.id || nextId('CUST', db.customers),
      name: profile.name || 'Customer',
      email: profile.email || 'customer@gmail.com',
      phone: profile.phone || '',
      address: profile.address || '',
      registeredAt: now,
      totalOrders: 0,
      totalSpent: 0,
    };
    db.customers.unshift(newCustomer);
    writeDb(db);
    return newCustomer;
  },

  async getOrders(filters = {}) {
    await delay(160);
    const db = readDb();
    let list = [...db.orders];
    if (filters.customerId) {
      list = list.filter((o) => o.customerId === filters.customerId);
    }
    if (filters.status && filters.status !== 'All') {
      list = list.filter((o) => o.orderStatus === filters.status);
    }
    return list;
  },

  /**
   * Simulates creating an order + simulated payment + inventory deduction + audit trail.
   * NOTE: In production, PostgreSQL handles stock validation and deduction atomically.
   */
  async createOrder(orderPayload) {
    await delay(320);
    const db = readDb();
    const now = new Date().toISOString();
    const orderId = nextId('ORD', db.orders);
    const paymentId = nextId('PAY', db.payments);
    const ref = `DEMO-TXN-${Math.floor(100000 + Math.random() * 899999)}`;

    const items = orderPayload.items || [];
    if (!items.length) {
      throw new Error('Cannot place an order with an empty cart.');
    }

    // Check simulated payment failure
    if (orderPayload.simulatedPaymentOutcome === 'failed') {
      const failedOrder = {
        id: orderId,
        customerId: orderPayload.customerId || 'CUST-001',
        customerName: orderPayload.customerName,
        customerEmail: orderPayload.customerEmail,
        shippingAddress: orderPayload.shippingAddress,
        createdAt: now,
        totalAmount: Number(orderPayload.totalAmount),
        orderStatus: 'Cancelled',
        paymentStatus: 'Failed',
        paymentMethod: `${orderPayload.paymentMethod || 'Demo Card'} (Simulated)`,
        items,
      };

      const failedPayment = {
        id: paymentId,
        orderId,
        customerName: orderPayload.customerName,
        amount: Number(orderPayload.totalAmount),
        status: 'Failed',
        method: `${orderPayload.paymentMethod || 'Demo Card'} (Simulated)`,
        reference: ref,
        paidAt: now,
      };

      db.orders.unshift(failedOrder);
      db.payments.unshift(failedPayment);
      writeDb(db);

      return {
        success: false,
        order: failedOrder,
        payment: failedPayment,
        message: 'Simulated payment was declined. Inventory was NOT deducted.',
      };
    }

    // Validate available demo stock before deducting
    for (const item of items) {
      const product = db.products.find((p) => p.id === item.productId);
      if (!product) {
        throw new Error(`Product "${item.name}" no longer exists.`);
      }
      if (product.stock < item.quantity) {
        throw new Error(
          `Insufficient demo stock for "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}.`
        );
      }
    }

    // Deduct stock and record audit logs
    for (const item of items) {
      const product = db.products.find((p) => p.id === item.productId);
      const oldStock = product.stock;
      const newStock = oldStock - item.quantity;
      product.stock = newStock;
      product.soldCount = (product.soldCount || 0) + item.quantity;
      product.updatedAt = now;

      db.inventoryAudit.unshift({
        id: nextId('AUD', db.inventoryAudit),
        productId: product.id,
        productName: product.name,
        previousStock: oldStock,
        newStock,
        reason: `Customer order (${orderId})`,
        actor: 'Checkout Engine (Demo)',
        timestamp: now,
      });
    }

    const confirmedOrder = {
      id: orderId,
      customerId: orderPayload.customerId || 'CUST-001',
      customerName: orderPayload.customerName,
      customerEmail: orderPayload.customerEmail,
      shippingAddress: orderPayload.shippingAddress,
      createdAt: now,
      totalAmount: Number(orderPayload.totalAmount),
      orderStatus: 'Confirmed',
      paymentStatus: 'Paid',
      paymentMethod: `${orderPayload.paymentMethod || 'Demo Card'} (Simulated)`,
      items,
    };

    const succeededPayment = {
      id: paymentId,
      orderId,
      customerName: orderPayload.customerName,
      amount: Number(orderPayload.totalAmount),
      status: 'Succeeded',
      method: `${orderPayload.paymentMethod || 'Demo Card'} (Simulated)`,
      reference: ref,
      paidAt: now,
    };

    db.orders.unshift(confirmedOrder);
    db.payments.unshift(succeededPayment);

    // Upsert real-time customer record (supports current user + future customers)
    let customer = db.customers.find(
      (c) =>
        c.id === confirmedOrder.customerId ||
        c.email.toLowerCase() === confirmedOrder.customerEmail.toLowerCase()
    );
    if (customer) {
      customer.name = confirmedOrder.customerName;
      customer.email = confirmedOrder.customerEmail;
      customer.totalOrders += 1;
      customer.totalSpent = Number((customer.totalSpent + confirmedOrder.totalAmount).toFixed(2));
    } else {
      customer = {
        id: confirmedOrder.customerId || nextId('CUST', db.customers),
        name: confirmedOrder.customerName,
        email: confirmedOrder.customerEmail,
        phone: orderPayload.customerPhone || '',
        address: confirmedOrder.shippingAddress,
        registeredAt: now,
        totalOrders: 1,
        totalSpent: confirmedOrder.totalAmount,
      };
      db.customers.unshift(customer);
    }

    writeDb(db);
    return {
      success: true,
      order: confirmedOrder,
      payment: succeededPayment,
      message: 'Simulated payment succeeded and order is confirmed.',
    };
  },

  async updateOrderStatus(orderId, nextStatus) {
    await delay(160);
    const db = readDb();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found.');
    order.orderStatus = nextStatus;
    writeDb(db);
    return order;
  },

  async getInventory() {
    await delay(150);
    const db = readDb();
    return db.products.map((p) => ({
      productId: p.id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      stock: p.stock,
      minStockThreshold: p.minStockThreshold,
      updatedAt: p.updatedAt,
      price: p.price,
    }));
  },

  async updateInventory({ productId, newStock, reason, actor = 'Admin Inventory Desk' }) {
    await delay(180);
    const db = readDb();
    const product = db.products.find((p) => p.id === productId);
    if (!product) throw new Error('Product not found.');

    const parsedStock = Math.max(0, Number(newStock));
    const previousStock = product.stock;
    const now = new Date().toISOString();

    product.stock = parsedStock;
    product.updatedAt = now;

    const auditEntry = {
      id: nextId('AUD', db.inventoryAudit),
      productId: product.id,
      productName: product.name,
      previousStock,
      newStock: parsedStock,
      reason: reason || (parsedStock > previousStock ? 'Manual restock' : 'Inventory adjustment'),
      actor,
      timestamp: now,
    };

    db.inventoryAudit.unshift(auditEntry);
    writeDb(db);

    return { product, auditEntry };
  },

  async getPayments() {
    await delay(150);
    return readDb().payments;
  },

  async getInventoryAudit() {
    await delay(150);
    return readDb().inventoryAudit;
  },

  async getSalesReports() {
    await delay(180);
    const db = readDb();
    const paidOrders = db.orders.filter((o) => o.paymentStatus === 'Paid');
    const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const avgOrderValue = paidOrders.length ? totalRevenue / paidOrders.length : 0;
    const bestSellers = [...db.products]
      .sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0))
      .slice(0, 6);

    // Build live daily & monthly buckets from actual orders
    const dailyMap = new Map();
    const monthlyMap = new Map();

    for (const order of db.orders) {
      const d = new Date(order.createdAt);
      const dayLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const monthLabel = d.toLocaleDateString('en-US', { month: 'short' });
      const rev = order.paymentStatus === 'Paid' ? order.totalAmount : 0;

      const dayEntry = dailyMap.get(dayLabel) || { date: dayLabel, revenue: 0, orders: 0 };
      dayEntry.revenue = Number((dayEntry.revenue + rev).toFixed(2));
      dayEntry.orders += 1;
      dailyMap.set(dayLabel, dayEntry);

      const monthEntry = monthlyMap.get(monthLabel) || { month: monthLabel, revenue: 0, orders: 0 };
      monthEntry.revenue = Number((monthEntry.revenue + rev).toFixed(2));
      monthEntry.orders += 1;
      monthlyMap.set(monthLabel, monthEntry);
    }

    const todayLabel = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const thisMonthLabel = new Date().toLocaleDateString('en-US', { month: 'short' });

    const dailySales = dailyMap.size
      ? Array.from(dailyMap.values()).reverse()
      : [{ date: todayLabel, revenue: 0, orders: 0 }];
    const monthlySales = monthlyMap.size
      ? Array.from(monthlyMap.values()).reverse()
      : [{ month: thisMonthLabel, revenue: 0, orders: 0 }];

    return {
      dailySales,
      monthlySales,
      bestSellers,
      summary: {
        totalRevenue,
        totalOrders: db.orders.length,
        paidOrdersCount: paidOrders.length,
        cancelledOrdersCount: db.orders.filter((o) => o.orderStatus === 'Cancelled').length,
        avgOrderValue,
      },
    };
  },

  /**
   * FRONTEND UI SIMULATION ONLY — NOT real PostgreSQL concurrency control.
   * Demonstrates how safe locking / isolation prevents overselling when Customer A and B
   * submit simultaneous checkout requests for limited inventory.
   */
  async simulateConcurrentCheckout({
    productId,
    qtyA = 1,
    qtyB = 1,
    strategy = 'pessimistic',
    applyToDemoStore = false,
  }) {
    await delay(420);
    const db = readDb();
    const product = db.products.find((p) => p.id === productId);
    if (!product) throw new Error('Selected product not found.');

    const initialStock = product.stock;
    const reqA = Math.max(1, Number(qtyA));
    const reqB = Math.max(1, Number(qtyB));

    let txA;
    let txB;
    let workingStock = initialStock;

    // Customer A arrives first in serialized / locked execution
    if (workingStock >= reqA) {
      workingStock -= reqA;
      txA = {
        customer: 'Customer A',
        requestedQty: reqA,
        status: 'Successful',
        reason:
          strategy === 'pessimistic'
            ? 'Acquired FOR UPDATE row lock, validated stock, committed deduction.'
            : strategy === 'optimistic'
              ? 'Version check passed on commit; stock updated atomically.'
              : strategy === 'serializable'
                ? 'Committed cleanly inside Serializable transaction.'
                : 'Read Committed statement verified available stock and committed.',
        stockAfter: workingStock,
      };
    } else {
      txA = {
        customer: 'Customer A',
        requestedQty: reqA,
        status: 'Rejected',
        reason: `Insufficient stock (available: ${workingStock}, requested: ${reqA}). Transaction rolled back.`,
        stockAfter: workingStock,
      };
    }

    // Customer B executes against remaining post-commit / locked state
    if (workingStock >= reqB) {
      workingStock -= reqB;
      txB = {
        customer: 'Customer B',
        requestedQty: reqB,
        status: 'Successful',
        reason: 'Sufficient remaining inventory after Customer A committed.',
        stockAfter: workingStock,
      };
    } else {
      const rejectionByStrategy = {
        pessimistic: `Blocked on row lock until Tx A committed; saw remaining stock = ${workingStock}. Rejected to prevent overselling.`,
        optimistic: `Detected stale inventory version (modified by Tx A). Remaining stock = ${workingStock}; retry rejected.`,
        serializable: `Serialization failure / stock check failed (remaining = ${workingStock}). Rolled back safely.`,
        read_committed: `Re-evaluated row after Tx A commit; stock = ${workingStock} < ${reqB}. Update rejected.`,
      };
      txB = {
        customer: 'Customer B',
        requestedQty: reqB,
        status: 'Rejected',
        reason: rejectionByStrategy[strategy] || rejectionByStrategy.pessimistic,
        stockAfter: workingStock,
      };
    }

    const successfulOrders = [txA, txB].filter((t) => t.status === 'Successful').length;
    const rejectedOrders = [txA, txB].filter((t) => t.status === 'Rejected').length;

    if (applyToDemoStore && workingStock !== initialStock) {
      const now = new Date().toISOString();
      product.stock = workingStock;
      product.updatedAt = now;
      db.inventoryAudit.unshift({
        id: nextId('AUD', db.inventoryAudit),
        productId: product.id,
        productName: product.name,
        previousStock: initialStock,
        newStock: workingStock,
        reason: `Concurrency Demo simulation (${strategy})`,
        actor: 'Concurrency Simulator (Demo)',
        timestamp: now,
      });
      writeDb(db);
    }

    return {
      isSimulation: true,
      productId: product.id,
      productName: product.name,
      strategy,
      initialStock,
      finalStock: workingStock,
      successfulOrders,
      rejectedOrders,
      transactionA: txA,
      transactionB: txB,
      executedAt: new Date().toISOString(),
    };
  },
};
