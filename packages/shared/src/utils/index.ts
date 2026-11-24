/**
 * Formats a monetary value in paise to an Indian Rupee string (INR)
 * @param paise Amount in integer minor units (paise)
 * @returns Formatted currency string, e.g. "₹1,499.50"
 */
export function formatINR(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(rupees);
}

/**
 * Validates whether an email string adheres to basic email structure
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
