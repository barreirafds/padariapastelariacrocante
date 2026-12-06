export function normalizePhone(input: string): string {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00351")) digits = digits.slice(5);
  else if (digits.startsWith("351") && digits.length > 9) digits = digits.slice(3);
  return digits;
}

export function formatPhone(input: string | null | undefined): string {
  if (!input) return "-";
  const digits = normalizePhone(input);
  if (digits.length === 9) return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  return input.trim();
}
