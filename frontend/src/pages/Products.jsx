import React, { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, LoaderCircle } from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import Shell from "../components/Shell";

const EMPTY_FORM = {
  name: "",
  description: "",
  price: "",
  stock: 10,
  category: "Tops",
};

export default function Products() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const { token } = useAuth();

  async function load() {
    setLoading(true);
    try {
      setItems(await api("/products"));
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

  function open(p) {
    setEditing(p || null);
    setForm(
      p
        ? {
            name: p.name,
            description: p.description || "",
            price: p.price,
            stock: p.stock,
            category: p.category,
          }
        : { ...EMPTY_FORM },
    );
    setModal(true);
  }

  async function save(e) {
    e.preventDefault();
    try {
      await api(editing ? `/products/${editing.id}` : "/products", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          stock: Number(form.stock),
        }),
      });
      setModal(false);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function remove(id) {
    if (!confirm("Delete this product?")) return;
    try {
      await api(`/products/${id}`, { method: "DELETE" });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <Shell>
      <section className="page-head">
        <div>
          <p className="eyebrow">STORE INVENTORY</p>
          <h1>Products</h1>
          <p className="muted">
            Manage your product catalogue and keep track of stock levels.
          </p>
        </div>
        {token && (
          <button className="primary" onClick={() => open()}>
            <Plus size={17} /> Add product
          </button>
        )}
      </section>
      {err && <div className="error banner">{err}</div>}
      {loading ? (
        <div className="loading">
          <LoaderCircle className="spin" /> Loading collection…
        </div>
      ) : (
        <>
          <div className="stats">
            <div>
              <small>AVAILABLE PIECES</small>
              <b>{items.length}</b>
            </div>
            <div>
              <small>IN STOCK</small>
              <b>{items.reduce((s, p) => s + p.stock, 0)}</b>
            </div>
            <div>
              <small>CATEGORIES</small>
              <b>{new Set(items.map((p) => p.category)).size}</b>
            </div>
          </div>
          <div className="products-grid">
            {items.map((p, i) => (
              <article className="product" key={p.id}>
                <div className={`product-art art-${i % 6}`}>
                  <span>{p.category}</span>
                  <div className="art-letter">
                    {p.name
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)}
                  </div>
                </div>
                <div className="product-info">
                  <div>
                    <h3>{p.name}</h3>
                    <p>{p.description}</p>
                  </div>
                  <div className="product-foot">
                    <b>₸ {p.price.toLocaleString("en-US")}</b>
                    <span>{p.stock} in stock</span>
                  </div>
                  {token && (
                    <div className="actions">
                      <button onClick={() => open(p)}>
                        <Pencil size={14} /> Edit
                      </button>
                      <button onClick={() => remove(p.id)}>
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
          {!items.length && <p className="muted">No products yet.</p>}
        </>
      )}
      {modal && (
        <div className="modal-back">
          <form className="modal" onSubmit={save}>
            <button
              type="button"
              className="modal-x"
              onClick={() => setModal(false)}>
              ×
            </button>
            <h2>{editing ? "Edit product" : "New product"}</h2>
            {["name", "description", "price", "stock", "category"].map((k) => (
              <label key={k}>
                {k[0].toUpperCase() + k.slice(1)}
                <input
                  required={k !== "description"}
                  type={["price", "stock"].includes(k) ? "number" : "text"}
                  value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                />
              </label>
            ))}
            <button className="primary full">Save product</button>
          </form>
        </div>
      )}
    </Shell>
  );
}
