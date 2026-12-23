export type MoneyInput = string | number | null | undefined;

export function toCents(value: MoneyInput): number {
  if (value == null || value === "") return 0;
  const normalized = String(value).trim().replace(/\s/g, "").replace("€", "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return 0;
  const negative = normalized.startsWith("-");
  const [ints, frac = ""] = normalized.replace("-", "").split(".");
  const digits = (frac + "000").slice(0, 3);
  let cents = Number(ints) * 100 + Number(digits.slice(0, 2));
  if (Number(digits[2]) >= 5) cents += 1;
  return negative ? -cents : cents;
}

export function fromCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.round(cents));
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

export function mulDivRoundHalfUp(value: number, numerator: number, denominator: number): number {
  if (!denominator) return 0;
  const product = value * numerator;
  const sign = product < 0 ? -1 : 1;
  const abs = Math.abs(product);
  const quotient = Math.floor(abs / denominator);
  const remainder = abs % denominator;
  const roundUp = remainder * 2 >= denominator;
  return sign * (quotient + (roundUp ? 1 : 0));
}

export function moneyTimesQuantity(unitPrice: MoneyInput, quantity: number): string {
  return fromCents(toCents(unitPrice) * quantity);
}

export function weightToMilli(weight: string): number {
  const normalized = weight.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(normalized)) return 0;
  const [ints, frac = ""] = normalized.split(".");
  const milliDigits = (frac + "000").slice(0, 3);
  let milli = Number(ints) * 1000 + Number(milliDigits);
  const extra = frac[3];
  if (extra && Number(extra) >= 5) milli += 1;
  return milli;
}

export function moneyTimesWeight(pricePerKg: MoneyInput, weightKg: string): string {
  const milli = weightToMilli(weightKg);
  return fromCents(mulDivRoundHalfUp(toCents(pricePerKg) * milli, 1, 1000));
}

export function depositRate(percentage: MoneyInput): number {
  const normalized = String(percentage ?? "").trim().replace(",", ".");
  const rate = Number(normalized);
  if (!Number.isFinite(rate) || rate <= 0) return 0;
  return rate <= 1 ? rate : rate / 100;
}

export function requiredDepositCents(totalCents: number, threshold: MoneyInput, percentage: MoneyInput): number {
  const thresholdCents = toCents(threshold);
  if (totalCents <= thresholdCents) return 0;
  const rate = depositRate(percentage);
  const numerator = Math.round(rate * 10000);
  return mulDivRoundHalfUp(totalCents, numerator, 10000);
}

/**
 * Shows a weight with every stored decimal place. Values that lost trailing
 * zeros in JSON still keep the three places used for kilograms.
 */
export function formatWeight(value: MoneyInput): string {
  if (value == null || value === "") return "-";
  const raw = String(value).trim().replace(/\s/g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(raw)) return String(value).trim();
  const negative = raw.startsWith("-");
  const unsigned = negative ? raw.slice(1) : raw;
  const [ints, frac = ""] = unsigned.split(".");
  const decimals = frac.length > 3 ? frac : frac.padEnd(3, "0");
  return `${negative ? "-" : ""}${ints},${decimals}`;
}

export function formatAmount(value: MoneyInput): string {
  const cents = toCents(value);
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const euros = new Intl.NumberFormat("pt-PT").format(Math.floor(abs / 100));
  const text = `${euros},${String(abs % 100).padStart(2, "0")}`;
  return negative ? `-${text}` : text;
}

export function formatCurrency(value: MoneyInput): string {
  if (value == null || value === "") return "-";
  return `${formatAmount(value)} €`;
}

export function sumCents(values: MoneyInput[]): number {
  return values.reduce<number>((total, value) => total + toCents(value), 0);
}
