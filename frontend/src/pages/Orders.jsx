import React, { useEffect, useState } from "react";
import { Plus, Trash2, Package, LoaderCircle } from "lucide-react";
import { api } from "../api/client";
import Shell from "../components/Shell";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [o, p] = await Promise.all([api("/orders"), api("/products")]);
      setOrders(o);
      setProducts(p);
      if (!productId && p.length) setProductId(String(p[0].id));
      setErr("");
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function create() {
    try {
      await api("/orders", {
        method: "POST",
        body: JSON.stringify({
          customer_name: customerName,
          items: [
            { product_id: Number(productId), quantity: Number(quantity) },
          ],
        }),
      });
      setCustomerName("");
      setQuantity(1);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function changeStatus(id, status) {
    try {
      await api(`/orders/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function remove(id) {
    if (
      !confirm("Delete this order? Product quantities will be restored.")
    )
      return;
    try {
      await api(`/orders/${id}`, { method: "DELETE" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <Shell>
      <section className="page-head">
        <div>
          <p className="eyebrow">SHOP OPERATIONS</p>
          <h1>Orders List</h1>
          <p className="muted">
            View and manage all customer orders in one place.
          </p>
        </div>
      </section>
      {err && <div className="error banner">{err}</div>}
      <div className="panel order-create">
        <h3>Record a customer order</h3>
        <div className="order-form">
          <label>
            Customer name
            <input
              placeholder="Customer name (optional)"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
          </label>
          <label>
            Product
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}>
              {products.map((p) => (
                <option key={p.id} value={p.id} disabled={p.stock < 1}>
                  {p.name} — ₸{p.price} · {p.stock} left
                </option>
              ))}
            </select>
          </label>
          <label>
            Quantity
            <input
              type="number"
              min="1"
              max="20"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </label>
          <button
            className="primary"
            disabled={!products.length || !productId}
            onClick={create}>
            <Plus size={16} /> Add order
          </button>
        </div>
      </div>
      {loading ? (
        <div className="loading">
          <LoaderCircle className="spin" /> Loading orders…
        </div>
      ) : (
        <>
          <div className="stats">
            <div>
              <small>TOTAL ORDERS</small>
              <b>{orders.length}</b>
            </div>
            <div>
              <small>ACTIVE ORDERS</small>
              <b>
                {
                  orders.filter(
                    (o) => !["completed", "cancelled"].includes(o.status),
                  ).length
                }
              </b>
            </div>
            <div>
              <small>COMPLETED</small>
              <b>{orders.filter((o) => o.status === "completed").length}</b>
            </div>
          </div>
          <div className="orders-list">
            {orders.map((o) => (
              <div className="order-row" key={o.id}>
                <div className="order-icon">
                  <Package />
                </div>
                <div>
                  <b>
                    Order #{o.id} · {o.customer_name || "Walk-in customer"}
                  </b>
                  <p className="muted">
                    {new Date(o.created_at).toLocaleString()} · Recorded by{" "}
                    {o.created_by || "store manager"}
                  </p>
                  <small>
                    {o.items
                      ?.map((i) => `${i.product_name} × ${i.quantity}`)
                      .join(", ") || "No items"}{" "}
                    · ₸
                    {(o.items || [])
                      .reduce((s, i) => s + i.line_total, 0)
                      .toLocaleString("en-US")}
                  </small>
                </div>
                <select
                  className="status-select"
                  value={o.status}
                  onChange={(e) => changeStatus(o.id, e.target.value)}>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="shipped">Shipped</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <button
                  className="icon-btn danger"
                  title="Delete order and restore stock"
                  onClick={() => remove(o.id)}>
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
            {!orders.length && (
              <div className="empty">
                No orders recorded yet. Add the first customer order above.
              </div>
            )}
          </div>
        </>
      )}
    </Shell>
  );
}
