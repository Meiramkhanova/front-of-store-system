import React, { createContext, useContext, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../api/client";

const Auth = createContext(null);

export function useAuth() {
  return useContext(Auth);
}

export function AuthProvider({ children }) {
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

export function Protected({ children }) {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" replace />;
}
