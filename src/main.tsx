import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

const view = new URLSearchParams(window.location.search).get("view");
document.documentElement.dataset.view = view === "widget" || view === "settings" ? view : "browser";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
