import "@/index.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { takeKeyFromAddress } from "@/api/client";
import { App } from "@/app";

takeKeyFromAddress();

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
