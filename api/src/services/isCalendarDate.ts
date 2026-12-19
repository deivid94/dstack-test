const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

export function isCalendarDate(text: string): boolean {
  if (!DATE_FORMAT.test(text)) {
    return false;
  }
  // new Date() "corrige" datas inexistentes (30/02 vira 02/03); se o texto voltar diferente, a data não existe.
  const parsedDate = new Date(`${text}T00:00:00Z`);
  if (Number.isNaN(parsedDate.getTime())) {
    return false;
  }
  const isSameDate = parsedDate.toISOString().startsWith(text);
  return isSameDate;
}
