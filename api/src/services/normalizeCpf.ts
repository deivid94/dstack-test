export function normalizeCpf(cpf: string): string {
  const cpfDigits = cpf.replace(/\D/g, "");
  return cpfDigits;
}
