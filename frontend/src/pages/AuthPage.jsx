import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";

export default function AuthPage({ mode }) {
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({
    username: "",
    name: "",
    email: "",
    password: "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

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
