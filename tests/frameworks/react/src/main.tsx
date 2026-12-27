import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/field.css";
import "@gemakit/ambar/input.css";
import "@gemakit/ambar/textarea.css";
import "@gemakit/ambar/select.css";
import "@gemakit/ambar/checkbox.css";
import "@gemakit/ambar/radio.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/card.css";
import "@gemakit/ambar/dialog.css";
import "@gemakit/ambar/tooltip.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
