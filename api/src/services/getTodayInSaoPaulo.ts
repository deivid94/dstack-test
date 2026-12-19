// O locale en-CA já formata a data como YYYY-MM-DD.
const SAO_PAULO_DATE_FORMAT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getTodayInSaoPaulo(now: Date): string {
  const todayInSaoPaulo = SAO_PAULO_DATE_FORMAT.format(now);
  return todayInSaoPaulo;
}
