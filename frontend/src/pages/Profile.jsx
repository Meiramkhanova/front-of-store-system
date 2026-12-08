import React, { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import Shell from "../components/Shell";

export default function Profile() {
  const { user } = useAuth();
  const [me, setMe] = useState(null);
  const [username, setUsername] = useState(user?.username || "");
  const [password, setPassword] = useState({
    current_password: "",
    new_password: "",
  });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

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
