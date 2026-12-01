import React, { useEffect, useRef, useState } from "react";
import { Modal, Toast, ToastContainer } from "react-bootstrap";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.js";
import { e, field, select, alert, badge, money, skeleton, todayIST, Access, useRemote } from "./ui.js";
// What a live booking event means, for the toast (prd.md 17.1).
const happened = { booked: "New booking", assigned: "New job assigned to you", cancelled: "Cancelled by the customer",
  started: "Job started", completed: "Job completed", paid: "Paid online", cash: "Cash payment received", reviewed: "New review" };
const describe = (event) => event.action === "declined"
  ? (event.status === "cancelled" ? "Cancelled: no other professional was free" : "Moved to another professional")
  : happened[event.action] || "Booking updated";
function ReviewForm({ onSubmit, busy }) {
  const [rating, setRating] = useState("5");
  const [review, setReview] = useState("");
  return e("form", { className: "mt-3", onSubmit: (ev) => { ev.preventDefault(); onSubmit({ rating: Number(rating), review }); } },
    select("Rating", { value: rating, onChange: (ev) => setRating(ev.target.value) }, [1, 2, 3, 4, 5].map((n) => [n, n + " stars"])),
    field("Review", { value: review, onChange: (ev) => setReview(ev.target.value) }),
    e("button", { className: "btn btn-outline-primary", disabled: busy }, "Submit review"));
}
export default function BookingList({ role, path, title }) {
  const { user, versions, lastBooking } = useAuth();
  // versions.booking goes up on every live booking event, so the list re-fetches by itself.
  const { data, error, loading, reload } = useRemote(user?.role === role ? path : null, versions.booking);
  // Toast for changes made by someone else (our own changes already show a message).
  const [notice, setNotice] = useState(null);
  const firstEvent = useRef(lastBooking); // ignore an event from before this page opened
  useEffect(() => {
    if (lastBooking && lastBooking !== firstEvent.current && lastBooking.by !== user?._id) setNotice(lastBooking);
  }, [lastBooking]);
  const noticed = notice && data.find((b) => b._id === notice.id);
  const [failure, setFailure] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  // Cancel and decline ask "are you sure?" first: { show, b, action }.
  const [ask, setAsk] = useState({ show: false });
  const cancelling = ask.action === "cancel";
  async function act(b, action, body) {
    setBusy(true); setFailure(""); setMessage("");
    const base = role === "professional" ? "/api/jobs/" : "/api/bookings/";
    try {
      const result = await api(base + b._id + "/" + action, { method: "PATCH", body });
      setMessage(action === "decline" ? (result.status === "cancelled" ? "No replacement available; booking cancelled." : "Booking assigned to another professional.") : "Booking updated.");
      reload();
    } catch (err) { setFailure(err.message); reload(); } finally { setBusy(false); }
  }
  return e(Access, { role }, e("h2", null, title),
    e("button", { className: "btn btn-outline-secondary mb-3", onClick: reload, disabled: loading || busy }, "Refresh bookings"),
    alert(error || failure), alert(message, "success"), loading ? skeleton(4) :
    e("div", { className: "row g-3 mb-4" }, !data.length && !error && e("p", null, "No bookings yet."), data.map((b) => {
      const confirmed = b.status === "confirmed";
      const beforeDate = b.date > todayIST();
      const completed = b.status === "completed";
      const unpaid = b.paymentStatus === "unpaid";
      const button = (label, action, body, style = "outline-primary") => e("button", {
        type: "button", className: "btn btn-" + style + " me-2 mb-2", disabled: busy,
        onClick: () => action === "cancel" || action === "decline" ? setAsk({ show: true, b, action }) : act(b, action, body)
      }, label);
      return e("div", { className: "col-lg-6", key: b._id }, e("article", { className: "card p-3 h-100" },
        e("h3", { className: "h5" }, b.service?.name || "Service unavailable"),
        e("p", { className: "mb-1" }, b.date + " · " + b.slot + " (IST)"),
        e("p", { className: "mb-1" }, "Status: ", badge(b.status)),
        e("p", { className: "mb-1" }, "Price: " + money(b.price) + " · " + b.paymentStatus + (b.paymentMethod ? " (" + b.paymentMethod + ")" : "")),
        e("p", { className: "mb-1" }, "Address: " + b.address + ", " + b.pincode),
        e("p", { className: "mb-1" }, "Professional: " + (b.professional?.name || "Unavailable") + (b.professional?.phone ? " · " + b.professional.phone : "")),
        e("p", null, "Customer: " + (b.customer?.name || "Unavailable") + (b.customer?.phone ? " · " + b.customer.phone : "")),
        e("div", null,
          role === "customer" && confirmed && beforeDate && button("Cancel booking", "cancel", undefined, "outline-danger"),
          role === "customer" && completed && unpaid && button("Pay online (simulated)", "pay"),
          role === "professional" && confirmed && button("Start job", "status", { status: "in_progress" }),
          role === "professional" && b.status === "in_progress" && button("Complete job", "status", { status: "completed" }),
          role === "professional" && confirmed && beforeDate && button("Decline job", "decline", undefined, "outline-danger"),
          role === "professional" && completed && unpaid && button("Mark cash received", "cash")),
        b.rating != null && e("p", null, "Rating: " + b.rating + "/5" + (b.review ? " · " + b.review : "")),
        role === "customer" && completed && b.rating == null && e(ReviewForm, { busy, onSubmit: (body) => act(b, "review", body) })));
    })),
    e(ToastContainer, { position: "bottom-end", containerPosition: "fixed", className: "p-3 mb-5" },
      notice && e(Toast, { key: notice.id + notice.action + notice.status, onClose: () => setNotice(null), autohide: true, delay: 6000 },
        e(Toast.Header, null, e("i", { className: "bi bi-bell me-2", "aria-hidden": "true" }), e("strong", { className: "me-auto" }, "Booking update")),
        e(Toast.Body, null, (noticed ? noticed.service?.name + ", " + noticed.date + ": " : "") + describe(notice)))),
    e(Modal, { show: ask.show, onHide: () => setAsk({ ...ask, show: false }), centered: true },
      e(Modal.Header, { closeButton: true }, e(Modal.Title, null, cancelling ? "Cancel this booking?" : "Decline this job?")),
      e(Modal.Body, null, cancelling ? "The professional is told straight away. This cannot be undone."
        : "The job moves to another free professional, or is cancelled if no one is free."),
      e(Modal.Footer, null,
        e("button", { type: "button", className: "btn btn-outline-secondary", onClick: () => setAsk({ ...ask, show: false }) }, "Keep it"),
        e("button", { type: "button", className: "btn btn-danger", onClick: () => { setAsk({ ...ask, show: false }); act(ask.b, ask.action); } },
          cancelling ? "Cancel booking" : "Decline job"))));
}
