const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

export function compactCount(count: number) {
  if (count < 1000) return String(count);
  if (count < 999950) return decimal.format(count / 1000) + "k";
  return decimal.format(count / 1000000) + "M";
}
