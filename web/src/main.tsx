import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ReservationForm } from "./ReservationForm.tsx";
import "./styles.css";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Elemento #root não encontrado no index.html.");
}

createRoot(rootElement).render(
  <StrictMode>
    <ReservationForm />
  </StrictMode>,
);
