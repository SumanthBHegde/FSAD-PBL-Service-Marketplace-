import React, { useEffect, useState } from "react";
import { Routes, Route, Navigate, Link, useNavigate, useLocation } from "react-router-dom";
import { Navbar, Nav, Offcanvas } from "react-bootstrap";
import { motion, useReducedMotion } from "motion/react";
import { useAuth } from "./AuthContext.js";
import { useScrolledPast } from "./components/ui.js";
import Login from "./pages/Login.js";
import Register from "./pages/Register.js";
import AdminPros from "./pages/AdminPros.js";
import Services from "./pages/Services.js";
import ProProfile from "./pages/ProProfile.js";
import AdminServices from "./pages/AdminServices.js";
import BookService from "./pages/BookService.js";
import MyBookings from "./pages/MyBookings.js";
import ProJobs from "./pages/ProJobs.js";
import AdminBookings from "./pages/AdminBookings.js";

const e = React.createElement;

// Navbar links for each role ("guest" = not logged in): [path, label, bootstrap-icons name].
const links = {
  guest: [["/services", "Services", "grid"], ["/register", "Register", "person-plus"]],
  customer: [["/services", "Services", "grid"], ["/bookings", "My bookings", "calendar-check"]],
  professional: [["/pro/profile", "My profile", "person-badge"], ["/pro/jobs", "My jobs", "briefcase"]],
  admin: [["/admin/pros", "Professionals", "people"], ["/admin/services", "Services", "tools"], ["/admin/bookings", "Bookings", "journal-check"]]
};
const icon = (name) => e("i", { className: "bi bi-" + name + " me-1", "aria-hidden": "true" });

// Sticky navbar: shrinks after scrolling; on small screens the links slide in from the right.
function SiteNav() {
  const { user, logout, live } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const scrolled = useScrolledPast(10);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const pending = user && user.approvalStatus && user.approvalStatus !== "approved";
  useEffect(() => { setOpen(false); }, [pathname]); // close the mobile menu after navigating

  return e(Navbar, { expand: "md", sticky: "top", expanded: open, onToggle: setOpen, "data-bs-theme": "dark",
      className: "site-nav px-3 mb-4" + (scrolled ? " scrolled" : "") },
    e(Navbar.Brand, { as: Link, to: "/" }, e("i", { className: "bi bi-house-heart me-2", "aria-hidden": "true" }), "HomeEase"),
    e(Navbar.Toggle, { "aria-controls": "site-menu" }),
    e(Navbar.Offcanvas, { id: "site-menu", className: "site-menu", "data-bs-theme": "dark", placement: "end", "aria-labelledby": "site-menu-title" },
      e(Offcanvas.Header, { closeButton: true }, e(Offcanvas.Title, { id: "site-menu-title" }, "Menu")),
      e(Offcanvas.Body, { className: "align-items-md-center" },
        e(Nav, { className: "me-auto" },
          links[user ? user.role : "guest"].map(([to, label, name]) =>
            e(Nav.Link, { key: to, as: Link, to, active: pathname === to }, icon(name), label))),
        !user && e(Link, { className: "btn btn-outline-light", to: "/login" }, icon("box-arrow-in-right"), "Login"),
        user && e("span", { className: "navbar-text me-3" },
          e("span", { className: "live-dot me-2" + (live ? " on" : ""), role: "img",
            "aria-label": live ? "Live updates connected" : "Live updates reconnecting", title: live ? "Live" : "Reconnecting" }),
          user.name + (pending ? " (" + user.approvalStatus + ")" : "")),
        user && e("button", { className: "btn btn-sm btn-outline-light", onClick: () => { setError(""); logout().then(() => navigate("/")).catch((err) => setError(err.message)); } }, icon("box-arrow-right"), "Logout"),
        error && e("span", { role: "alert", className: "text-warning ms-2" }, error))));
}

// Round button in the corner that appears after scrolling down a screen.
function BackToTop() {
  const show = useScrolledPast(600);
  const reduce = useReducedMotion();
  return show && e("button", { type: "button", className: "btn btn-primary back-to-top", "aria-label": "Back to top",
    onClick: () => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }) }, e("i", { className: "bi bi-arrow-up", "aria-hidden": "true" }));
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]); // each new page starts at the top
  return e(
    React.Fragment,
    null,
    e(SiteNav),
    e(BackToTop),
    e(
      // key: a new page fades in on every route change.
      motion.main,
      { key: pathname, className: "container", initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.25 } },
      e(
        Routes,
        null,
        e(Route, { path: "/", element: e(Navigate, { to: "/services", replace: true }) }),
        e(Route, { path: "/login", element: e(Login) }),
        e(Route, { path: "/register", element: e(Register) }),
        e(Route, { path: "/admin/pros", element: e(AdminPros) }),
        e(Route, { path: "/services", element: e(Services) }),
        e(Route, { path: "/pro/profile", element: e(ProProfile) }),
        e(Route, { path: "/admin/services", element: e(AdminServices) }),
        e(Route, { path: "/book/:serviceId", element: e(BookService) }),
        e(Route, { path: "/bookings", element: e(MyBookings) }),
        e(Route, { path: "/pro/jobs", element: e(ProJobs) }),
        e(Route, { path: "/admin/bookings", element: e(AdminBookings) })
      )
    )
  );
}
