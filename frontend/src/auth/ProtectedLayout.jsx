import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import Layout from "../components/Layout";

export default function ProtectedLayout() {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return <Layout />;
}
