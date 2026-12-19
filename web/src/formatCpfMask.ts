const CPF_LENGTH = 11;

// Formata enquanto a pessoa digita: 123 → 123, 1234 → 123.4, ... → 123.456.789-09.
export function formatCpfMask(text: string): string {
  const cpfDigits = text.replace(/\D/g, "").slice(0, CPF_LENGTH);
  const maskedCpf = cpfDigits
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
  return maskedCpf;
}
