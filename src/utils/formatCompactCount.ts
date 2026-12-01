// 12.3K, 1.2M in every language. Written out because Hermes ignores Intl's compact notation and prints
// "12,345"; cut down, not rounded, so 999 999 stays 999.9K instead of becoming 1000K
export const formatCompactCount = (count: number) => {
  if (count < 1e3) return String(count);
  // tenths of a thousand or a million, counted in whole numbers so no float rounding creeps in
  const [tenth, unit] = count >= 1e6 ? [1e5, "M"] : [1e2, "K"];
  return `${Math.floor(count / tenth) / 10}${unit}`;
};
