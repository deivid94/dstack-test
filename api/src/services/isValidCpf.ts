import { normalizeCpf } from "./normalizeCpf.ts";

const CPF_LENGTH = 11;

function calculateCheckDigit(digits: number[]): number {
  const firstWeight = digits.length + 1;
  let weightedSum = 0;
  for (const [index, digit] of digits.entries()) {
    weightedSum += digit * (firstWeight - index);
  }
  const remainder = weightedSum % CPF_LENGTH;
  if (remainder < 2) {
    return 0;
  }
  const checkDigit = CPF_LENGTH - remainder;
  return checkDigit;
}

export function isValidCpf(cpf: string): boolean {
  const cpfDigits = normalizeCpf(cpf);
  if (cpfDigits.length !== CPF_LENGTH) {
    return false;
  }
  const isRepeatedSequence = /^(\d)\1+$/.test(cpfDigits);
  if (isRepeatedSequence) {
    return false;
  }
  const digits = Array.from(cpfDigits, Number);
  const firstCheckDigit = calculateCheckDigit(digits.slice(0, 9));
  const secondCheckDigit = calculateCheckDigit(digits.slice(0, 10));
  const hasValidCheckDigits = digits[9] === firstCheckDigit && digits[10] === secondCheckDigit;
  return hasValidCheckDigits;
}
