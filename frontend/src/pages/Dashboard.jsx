import React, { useEffect, useState } from "react";
import { Package, LoaderCircle, ClipboardList } from "lucide-react";
import { api } from "../api/client";
import Shell from "../components/Shell";

export default function Dashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([api("/products"), api("/orders")])
      .then(([p, o]) => {
        setProducts(p);
        setOrders(o);
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  const lowStock = products.filter((p) => p.stock <= 5);
  const pending = orders.filter((o) => o.status === "pending");

  return (
    <Shell>
      <section className="page-head">
        <div>
          <p className="eyebrow">STORE OVERVIEW</p>
          <h1>Dashboard</h1>
          <p className="muted">
            A quick overview of your inventory and customer orders.
          </p>
        </div>
      </section>
      {err && <div className="error banner">{err}</div>}
      {loading ? (
        <div className="loading">
          <LoaderCircle className="spin" /> Loading dashboard…
        </div>
      ) : (
        <>
          <div className="stats dashboard-stats">
            <div>
              <small>PRODUCTS IN CATALOGUE</small>
              <b>{products.length}</b>
            </div>
            <div>
              <small>UNITS IN STOCK</small>
              <b>{products.reduce((sum, p) => sum + p.stock, 0)}</b>
            </div>
            <div>
              <small>TOTAL ORDERS</small>
              <b>{orders.length}</b>
            </div>
            <div>
              <small>AWAITING PROCESSING</small>
              <b>{pending.length}</b>
            </div>
          </div>
          <div className="profile-grid">
            <section className="panel">
              <div className="panel-heading">
                <Package size={20} />
                <h3>Inventory alerts</h3>
              </div>
              {lowStock.length ? (
                lowStock.map((p) => (
                  <div className="order-row" key={p.id}>
                    <div>
                      <b>{p.name}</b>
                      <p className="muted">{p.category}</p>
                    </div>
                    <span className="pill">{p.stock} left</span>
                  </div>
                ))
              ) : (
                <p className="muted">
                  All products have more than 5 units in stock.
                </p>
              )}
            </section>
            <section className="panel">
              <div className="panel-heading">
                <ClipboardList size={20} />
                <h3>Recent orders</h3>
              </div>
              {orders.slice(0, 5).map((o) => (
                <div className="order-row" key={o.id}>
                  <div>
                    <b>
                      #{o.id} · {o.customer_name || "Walk-in customer"}
                    </b>
                    <p className="muted">
                      {o.items
                        ?.map((i) => `${i.product_name} × ${i.quantity}`)
                        .join(", ")}
                    </p>
                  </div>
                  <span className={`pill ${o.status}`}>{o.status}</span>
                </div>
              ))}
              {!orders.length && (
                <p className="muted">No orders recorded yet.</p>
              )}
            </section>
          </div>
        </>
      )}
    </Shell>
  );
}
