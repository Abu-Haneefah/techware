/** Normalize Nigerian phone input such as 09069115484 or 2349069115484 to +2349069115484. */
export function normalizeNigerianPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";

  let nationalNumber = digits.startsWith("234") ? digits.slice(3) : digits;
  if (nationalNumber.startsWith("0")) nationalNumber = nationalNumber.slice(1);
  return `+234${nationalNumber}`;
}
