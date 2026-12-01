import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { MotionConfig } from "motion/react";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import { AuthProvider } from "./AuthContext.js";
import App from "./App.js";

const e = React.createElement;

// reducedMotion "user": movement animations switch off when the OS asks for reduced motion.
createRoot(document.getElementById("root")).render(
  e(MotionConfig, { reducedMotion: "user" },
    e(BrowserRouter, null, e(AuthProvider, null, e(App))))
);

import "./theme.css";
