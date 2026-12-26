import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// First, so the browser's install offer (beforeinstallprompt) is never missed
import "./lib/install";
import "./fonts.css";
import "./index.css";
import App from "./App.jsx";
import { ThemeProvider } from "./lib/theme.jsx";
import { AuthProvider } from "./lib/auth.jsx";

// Offline support and installability (production only, so development stays predictable)
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>
);
