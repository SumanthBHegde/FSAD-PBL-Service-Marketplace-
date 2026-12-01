import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../AuthContext.js";
import { api } from "../api.js";
export const e = React.createElement;
export const categories = ["ac", "cleaning", "painting", "plumbing", "electrical", "appliance"];
export const slots = ["09-11", "11-13", "14-16", "16-18"];
export const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
export const money = (value) => "₹" + Number(value).toLocaleString("en-IN");
export const alert = (message, kind = "danger") => message && e("div", { className: "alert alert-" + kind, role: "alert" }, message);
export function field(label, props) {
  return e("label", { className: "d-block mb-3" }, label, e("input", { className: "form-control", ...props }));
}
export function select(label, props, values) {
  return e("label", { className: "d-block mb-3" }, label, e("select", { className: "form-select", "aria-label": label, ...props },
    values.map(([value, text]) => e("option", { key: value, value }, text))));
}
export function Access({ role, children }) {
  const location = useLocation();
  const { user, loading } = useAuth();
  if (loading) return e("p", null, "Restoring session…");
  if (!user) return e("p", null, e(Link, { to: "/login", state: { from: location.pathname + location.search } }, "Log in"), " to continue.");
  if (user.role !== role) return alert("This page is for " + role + " accounts.");
  return children;
}
// useRemote(path, liveVersion): loads path, and loads it again when reload() is called or
// liveVersion (a counter from AuthContext's versions) changes.
export function useRemote(path, liveVersion = 0) {
  const [data, setData] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(path));
  const [version, setVersion] = useState(0);
  const shown = useRef(null); // the path whose data is on screen
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    if (!path) { shown.current = null; setData([]); setError(""); setLoading(false); return; }
    let current = true;
    // Re-fetching the same path keeps the old data on screen, so live updates do not flash.
    if (shown.current !== path) { setLoading(true); setData([]); }
    setError("");
    api(path).then((value) => { if (current) { setData(value); shown.current = path; } })
      .catch((err) => { if (current) setError(err.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [path, version, liveVersion]);
  return { data, error, loading, reload };
}
