import React from "react";
import { LoaderCircle } from "lucide-react";

export default function Loading({ text = "Loading…" }) {
  return (
    <div className="loading">
      <LoaderCircle className="spin" /> {text}
    </div>
  );
}
