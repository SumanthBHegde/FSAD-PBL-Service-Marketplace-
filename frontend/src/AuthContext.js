import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api } from "./api.js";
const e = React.createElement;
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, updateUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const revision = useRef(0);
  const syncNow = useRef(() => {}); // re-checks /me at once; set by the effect below
  const setUser = useCallback((value) => {
    revision.current += 1;
    updateUser(value);
    setLoading(false);
  }, []);
  useEffect(() => {
    let current = true;
    let sequence = 0;
    async function sync() {
      const started = revision.current;
      const request = ++sequence;
      const latest = () => current && request === sequence && started === revision.current;
      try {
        const value = await api("/api/auth/me");
        if (latest()) updateUser((old) => JSON.stringify(old) === JSON.stringify(value) ? old : value);
      } catch (error) {
        if (latest() && error.status === 401) updateUser(null);
      } finally { if (latest()) setLoading(false); }
    }
    function whenVisible() { if (!document.hidden) sync(); }
    syncNow.current = sync;
    sync();
    const timer = window.setInterval(whenVisible, 15000);
    window.addEventListener("focus", whenVisible);
    document.addEventListener("visibilitychange", whenVisible);
    return () => {
      current = false;
      clearInterval(timer);
      window.removeEventListener("focus", whenVisible);
      document.removeEventListener("visibilitychange", whenVisible);
    };
  }, [setUser]);
  // Live updates (prd.md 17.1): one event stream while logged in. Each event adds 1 to its counter;
  // pages pass a counter to useRemote, which re-fetches when it changes.
  const [versions, setVersions] = useState({ booking: 0, catalog: 0 });
  const [live, setLive] = useState(false); // true while the event stream is open (navbar dot)
  const [lastBooking, setLastBooking] = useState(null); // latest booking event, for toasts
  const userId = user?._id;
  useEffect(() => {
    if (!userId) return;
    let source, retry, dropped = false;
    const bump = (type) => setVersions((old) => ({ ...old, [type]: old[type] + 1 }));
    function connect() {
      source = new EventSource("/api/events");
      source.onopen = () => {
        setLive(true);
        // Events sent while we were disconnected are lost, so re-fetch everything once.
        if (dropped) setVersions((old) => ({ booking: old.booking + 1, catalog: old.catalog + 1 }));
        dropped = false;
      };
      source.onerror = () => {
        setLive(false);
        dropped = true;
        // The browser retries by itself, except after an error response (for example the
        // backend restarting behind the Vite proxy); then we reconnect ourselves.
        if (source.readyState === EventSource.CLOSED) retry = setTimeout(connect, 5000);
      };
      source.addEventListener("booking", (event) => { setLastBooking(JSON.parse(event.data)); bump("booking"); });
      source.addEventListener("catalog", () => bump("catalog"));
      // Signed out elsewhere, or approved / rejected by an admin: re-check the login now.
      source.addEventListener("session", () => syncNow.current());
    }
    connect();
    return () => { clearTimeout(retry); source.close(); setLive(false); };
  }, [userId]);
  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
  }
  return e(AuthContext.Provider, { value: { user, setUser, loading, logout, versions, live, lastBooking } }, children);
}
export function useAuth() { return useContext(AuthContext); }
