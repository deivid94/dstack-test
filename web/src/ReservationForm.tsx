import { useState, type JSX, type SubmitEvent } from "react";
import { formatCpfMask } from "./formatCpfMask.ts";
import { requestReservation, type ReservationOutcome } from "./requestReservation.ts";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

// O seletor bloqueia dias passados no fuso do restaurante, igual à API.
function getTodayInSaoPaulo(): string {
  const todayText = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  return todayText;
}

function describeOutcome(outcome: ReservationOutcome): string {
  if (!outcome.success) {
    return `❌ ${outcome.message}`;
  }
  const [, month, day] = outcome.date.split("-");
  const successMessage = `✅ Mesa ${String(outcome.table)} reservada para ${day ?? ""}/${month ?? ""}!`;
  return successMessage;
}

export function ReservationForm(): JSX.Element {
  const [name, setName] = useState("");
  const [cpf, setCpf] = useState("");
  const [date, setDate] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  async function submitReservation(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setIsSending(true);
    const outcome = await requestReservation({ name, cpf, date }, API_URL);
    setStatusMessage(describeOutcome(outcome));
    setIsSending(false);
  }

  return (
    <main className="card">
      <h1>🍽️ Reserve sua mesa</h1>
      <form onSubmit={(event) => void submitReservation(event)}>
        <label htmlFor="name">Nome</label>
        <input id="name" value={name} onChange={(event) => { setName(event.target.value); }} required />

        <label htmlFor="cpf">CPF</label>
        <input
          id="cpf"
          inputMode="numeric"
          placeholder="000.000.000-00"
          value={cpf}
          onChange={(event) => { setCpf(formatCpfMask(event.target.value)); }}
          required
        />

        <label htmlFor="date">Data</label>
        <input
          id="date"
          type="date"
          min={getTodayInSaoPaulo()}
          value={date}
          onChange={(event) => { setDate(event.target.value); }}
          required
        />

        <button type="submit" disabled={isSending}>{isSending ? "Reservando..." : "Reservar"}</button>
      </form>
      <p role="status" className="status">{statusMessage}</p>
    </main>
  );
}
