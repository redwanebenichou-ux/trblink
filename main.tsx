import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/cairo/400.css";
import "@fontsource/cairo/500.css";
import "@fontsource/cairo/600.css";
import "@fontsource/cairo/700.css";
import "@fontsource/cairo/800.css";
import "./index.css";
import "./i18n";
import App from "./App";

function showRuntimeError(message: string) {
  const box = document.createElement("div");
  box.style.cssText =
    "position:fixed;bottom:8px;left:8px;right:8px;z-index:99999;" +
    "background:#7f1d1d;color:#fff;padding:10px 14px;font:12px/1.5 monospace;" +
    "white-space:pre-wrap;border-radius:8px;box-shadow:0 4px 20px rgba(0,0,0,.3)";
  box.textContent = message;
  document.body.appendChild(box);
}

window.addEventListener("error", (e) => {
  const stack = e.error instanceof Error ? e.error.stack : undefined;
  showRuntimeError(`JS Error: ${e.message}${stack ? `\n${stack}` : ""}`);
});
window.addEventListener("unhandledrejection", (e) => {
  const reason = e.reason as { message?: string; stack?: string } | undefined;
  showRuntimeError(
    `Unhandled Promise: ${reason?.message ?? String(e.reason)}${reason?.stack ? `\n${reason.stack}` : ""}`
  );
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);