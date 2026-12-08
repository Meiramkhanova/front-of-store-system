import React, { createContext, useContext, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useNavigate,
} from "react-router-dom";
import {
  ShoppingBag,
  UserRound,
  LogOut,
  Plus,
  Trash2,
  Pencil,
  Package,
  LoaderCircle,
  LayoutDashboard,
  ClipboardList,
  AlertTriangle,
} from "lucide-react";
import "./style.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const Auth = createContext(null);
function useAuth() {
  return useContext(Auth);
}
async function api(path, options = {}) {
  const token = localStorage.getItem("token");
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { ...options, headers });
  if (res.status === 204) return null;
  const data = await res
    .json()
    .catch(() => ({ error: "Unexpected server response" }));
  if (!res.ok) {
    if (res.status === 401 && token) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.dispatchEvent(new Event("auth-expired"));
    }
    throw new Error(data.error || "Request failed");
  }
  return data;
}
function Provider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const login = (data) => {
    localStorage.setItem("token", data.access_token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setToken(data.access_token);
    setUser(data.user);
  };
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  };
  useEffect(() => {
    const expired = () => logout();
    window.addEventListener("auth-expired", expired);
    if (token)
      api("/auth/me")
        .then((d) => setUser(d.user))
        .catch(() => logout());
    return () => window.removeEventListener("auth-expired", expired);
  }, []);
  return (
    <Auth.Provider value={{ user, token, login, logout }}>
      {children}
    </Auth.Provider>
  );
}
function Protected({ children }) {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" replace />;
}
function Shell({ children }) {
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
function AuthPage({ mode }) {
  const { login } = useAuth(),
    nav = useNavigate();
  const [form, setForm] = useState({
    username: "",
    name: "",
    email: "",
    password: "",
  });
  const [busy, setBusy] = useState(false),
    [err, setErr] = useState("");
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const data = await api(
        mode === "login" ? "/auth/login" : "/auth/signup",
        { method: "POST", body: JSON.stringify(form) },
      );
      login(data);
      nav("/dashboard");
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <Link className="brand" to="/">
          ATELIER<span>.</span>
        </Link>
        <p className="eyebrow">STORE MANAGEMENT WORKSPACE</p>
        <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="muted">
          {mode === "login"
            ? "Sign in to manage store inventory and customer orders."
            : "Create a manager account to keep your store organised."}
        </p>
        <form onSubmit={submit}>
          {mode === "signup" && (
            <>
              <label>
                Username
                <input
                  name="username"
                  value={form.username}
                  onChange={change}
                  required
                  placeholder="yourname"
                />
              </label>
              <label>
                Full name
                <input
                  name="name"
                  value={form.name}
                  onChange={change}
                  required
                  placeholder="Your name"
                />
              </label>
            </>
          )}
          <label>
            Email
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={change}
              required
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={change}
              required
              minLength="8"
              placeholder="At least 8 characters"
            />
          </label>
          {err && <div className="error">{err}</div>}
          <button className="primary full" disabled={busy}>
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>
        <p className="switch">
          {mode === "login"
            ? "Don't have an account? "
            : "Already registered? "}
          <Link to={mode === "login" ? "/signup" : "/login"}>
            {mode === "login" ? "Sign up" : "Sign in"}
          </Link>
        </p>
      </div>
    </div>
  );
}
function Products() {
  const [items, setItems] = useState([]),
    [loading, setLoading] = useState(true),
    [err, setErr] = useState(""),
    [modal, setModal] = useState(false),
    [editing, setEditing] = useState(null),
    [form, setForm] = useState({
      name: "",
      description: "",
      price: "",
      stock: 10,
      category: "Tops",
    });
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
        : { name: "", description: "", price: "", stock: 10, category: "Tops" },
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
              <label>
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
function Dashboard() {
  const [products, setProducts] = useState([]),
    [orders, setOrders] = useState([]),
    [loading, setLoading] = useState(true),
    [err, setErr] = useState("");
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

function Profile() {
  const { user, logout } = useAuth();
  const [me, setMe] = useState(null),
    [username, setUsername] = useState(user?.username || ""),
    [password, setPassword] = useState({
      current_password: "",
      new_password: "",
    }),
    [msg, setMsg] = useState(""),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    api("/auth/me")
      .then((d) => {
        setMe(d);
        setUsername(d.user.username);
      })
      .catch((e) => setErr(e.message));
  }, []);
  async function update(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      const d = await api("/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ username }),
      });
      setMe({ ...me, user: d.user });
      localStorage.setItem("user", JSON.stringify(d.user));
      setMsg("Username updated successfully");
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function change(e) {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      const d = await api("/auth/change-password", {
        method: "POST",
        body: JSON.stringify(password),
      });
      setMsg(d.message);
      setPassword({ current_password: "", new_password: "" });
    } catch (e) {
      setErr(e.message);
    }
  }
  return (
    <Shell>
      <section className="page-head">
        <div>
          <p className="eyebrow">ACCOUNT SETTINGS</p>
          <h1>Your profile</h1>
          <p className="muted">
            Manage your personal information and security.
          </p>
        </div>
      </section>
      {err && <div className="error banner">{err}</div>}
      {msg && <div className="success banner">{msg}</div>}
      <div className="profile-grid">
        <section className="panel">
          <div className="profile-top">
            <div className="avatar big">{username?.[0]?.toUpperCase()}</div>
            <div>
              <h2>{me?.user?.name || "Your account"}</h2>
              <p className="muted">{me?.user?.email}</p>
            </div>
          </div>
          <h3>Personal information</h3>
          <form onSubmit={update}>
            <label>
              Username
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </label>
            <label>
              Email
              <input value={me?.user?.email || ""} disabled />
            </label>
            <label>
              Full name
              <input
                value={me?.profile?.full_name || me?.user?.name || ""}
                disabled
              />
            </label>
            <button className="primary" disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </button>
          </form>
        </section>
        <section className="panel">
          <h3>Change password</h3>
          <p className="muted">
            Choose a strong password with at least 8 characters.
          </p>
          <form onSubmit={change}>
            <label>
              Current password
              <input
                type="password"
                value={password.current_password}
                onChange={(e) =>
                  setPassword({ ...password, current_password: e.target.value })
                }
                required
              />
            </label>
            <label>
              New password
              <input
                type="password"
                minLength="8"
                value={password.new_password}
                onChange={(e) =>
                  setPassword({ ...password, new_password: e.target.value })
                }
                required
              />
            </label>
            <button className="primary">Update password</button>
          </form>
        </section>
      </div>
    </Shell>
  );
}
function Orders() {
  const [orders, setOrders] = useState([]),
    [products, setProducts] = useState([]),
    [productId, setProductId] = useState(""),
    [quantity, setQuantity] = useState(1),
    [customerName, setCustomerName] = useState(""),
    [loading, setLoading] = useState(true),
    [err, setErr] = useState("");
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
                  onClick={async () => {
                    if (
                      !confirm(
                        "Delete this order? Product quantities will be restored.",
                      )
                    )
                      return;
                    try {
                      await api(`/orders/${o.id}`, { method: "DELETE" });
                      load();
                    } catch (e) {
                      setErr(e.message);
                    }
                  }}>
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
function App() {
  return (
    <Provider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route
            path="/dashboard"
            element={
              <Protected>
                <Dashboard />
              </Protected>
            }
          />
          <Route path="/products" element={<Products />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route
            path="/profile"
            element={
              <Protected>
                <Profile />
              </Protected>
            }
          />
          <Route
            path="/orders"
            element={
              <Protected>
                <Orders />
              </Protected>
            }
          />
          <Route path="*" element={<Navigate to="/products" />} />
        </Routes>
      </BrowserRouter>
    </Provider>
  );
}

createRoot(document.getElementById("root")).render(<App />);
