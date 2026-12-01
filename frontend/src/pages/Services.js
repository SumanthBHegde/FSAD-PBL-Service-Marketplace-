// Member 2 (UI from phase 2 stage 5): landing page with PIN search, categories, steps and results.
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { e, categories, categoryLabel, categoryImage, select, alert, money, skeleton, useRemote } from "../components/ui.js";

// Props for motion: fade a block up the first time it scrolls into view (i staggers a list).
const reveal = (i = 0) => ({ initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 }, transition: { duration: 0.4, delay: i * 0.06 } });

const steps = [
  ["geo-alt", "Enter your PIN code", "You only see services that an approved professional offers in your area."],
  ["calendar2-check", "Pick a date and slot", "Choose a day and one of four daily time slots."],
  ["person-check", "Get a professional", "HomeEase assigns an available professional straight away."]
];

export default function Services() {
  const [params, setParams] = useSearchParams();
  const pin = params.get("pincode") || "";
  const hasPin = /^[1-9]\d{5}$/.test(pin);
  const [draft, setDraft] = useState(pin);
  const [category, setCategory] = useState("");
  const pinInput = useRef(null);
  const results = useRef(null);
  const jump = useRef(false); // true right after a search, so the results scroll into view
  const reduce = useReducedMotion();
  const query = new URLSearchParams({ pincode: pin });
  if (category) query.set("category", category);
  const { data, error, loading } = useRemote(hasPin ? "/api/services?" + query : null);
  useEffect(() => {
    if (jump.current && results.current) results.current.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    jump.current = false;
  }, [pin]);
  function search(event) {
    event.preventDefault();
    jump.current = true;
    setParams({ pincode: draft });
  }
  // A category tile remembers the category and moves the cursor to the PIN field.
  function pickCategory(c) {
    setCategory(c);
    pinInput.current.focus();
  }

  const intro = e("div", null,
    e("h2", { className: "section-title" }, "What we fix"),
    e("div", { className: "row g-3" }, categories.map((c, i) => e(motion.div, { key: c, className: "col-6 col-md-4 col-lg-2", ...reveal(i) },
      e("button", { type: "button", className: "category-tile" + (category === c ? " selected" : ""), "aria-pressed": category === c, onClick: () => pickCategory(c) },
        e("img", { src: categoryImage(c), alt: "", width: 400, height: 300, loading: "lazy" }),
        e("span", null, categoryLabel(c)))))),
    e("h2", { className: "section-title" }, "How it works"),
    e("ol", { className: "row g-4 steps list-unstyled" }, steps.map(([icon, title, text], i) => e(motion.li, { key: title, className: "col-md-4", ...reveal(i) },
      e("i", { className: "bi bi-" + icon, "aria-hidden": "true" }),
      e("h3", { className: "h5" }, i + 1 + ". " + title),
      e("p", null, text)))));

  const cards = data.map((s, i) => e(motion.div, { key: s._id, className: "col-sm-6 col-lg-4", ...reveal(i) },
    e("article", { className: "card service-card h-100" },
      e("img", { src: categoryImage(s.category), alt: "", width: 400, height: 300, loading: "lazy" }),
      e("div", { className: "card-body d-flex flex-column" },
        e("span", { className: "badge text-bg-light align-self-start mb-2" }, categoryLabel(s.category)),
        e("h3", { className: "h5" }, s.name),
        s.description && e("p", { className: "text-muted" }, s.description),
        e("p", { className: "price mt-auto" }, money(s.minPrice) + " – " + money(s.maxPrice)),
        e(Link, { to: "/book/" + s._id + "?pincode=" + pin, className: "btn btn-primary" }, "Book service")))));
  const loadingCards = [0, 1, 2].map((i) => e("div", { key: i, className: "col-sm-6 col-lg-4" },
    e("div", { className: "card service-card" }, e("div", { className: "image-slot" }), e("div", { className: "card-body" }, skeleton(3)))));

  return e("section", { className: "directory" },
    e("header", { className: "directory-head hero" },
      e("div", null,
        e("h1", null, "Home services in Bengaluru"),
        e("p", { className: "lead mb-4" }, "AC, cleaning, painting, plumbing, electrical and appliance repair by approved local professionals."),
        e("form", { onSubmit: search, className: "pin-search" },
          e("label", { htmlFor: "area-pin" }, "Find professionals in your PIN code"),
          e("div", { className: "input-group" },
            e("input", { id: "area-pin", ref: pinInput, className: "form-control", value: draft, placeholder: "e.g. 560001",
              required: true, inputMode: "numeric", autoComplete: "postal-code", pattern: "[1-9][0-9]{5}", maxLength: 6,
              onChange: (event) => setDraft(event.target.value) }),
            e("button", { className: "btn btn-primary" }, "Find services")))),
      e("img", { className: "hero-art", src: "/images/hero.svg", alt: "", width: 600, height: 460 })),
    !hasPin ? intro : e("section", { ref: results, className: "directory-results", "aria-live": "polite" },
      e("div", { className: "results-head" }, e("h2", null, "Services in " + pin),
        select("Category", { value: category, onChange: (ev) => setCategory(ev.target.value) },
          [["", "All categories"], ...categories.map((c) => [c, categoryLabel(c)])])),
      error ? alert(error) :
      loading ? e("div", { className: "row g-4" }, loadingCards) :
      data.length === 0 ? e("div", { className: "empty-state" },
        e("i", { className: "bi bi-search", "aria-hidden": "true" }),
        e("h3", { className: "h5" }, "No professionals here yet"),
        e("p", null, "No one offers matching services in " + pin + ". Try a nearby PIN code or another category.")) :
      e("div", { className: "row g-4" }, cards)));
}
