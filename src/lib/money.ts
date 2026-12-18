/** All amounts are integers in minor units (kobo, cents). */

export function minorDigits(currency: string): number {
    return (
      new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions()
        .maximumFractionDigits ?? 2
    );
  }
  
  export function toMinor(amount: number, currency: string): number {
    return Math.round(amount * 10 ** minorDigits(currency));
  }
  
  export function fromMinor(minor: number, currency: string): number {
    return minor / 10 ** minorDigits(currency);
  }
  
  export function formatMoney(minor: number, currency: string, locale = "en"): string {
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(
      fromMinor(minor, currency),
    );
  }
  
  /** The deposit and balance always add up exactly to the total. */
  export function splitDeposit(totalMinor: number, depositPercent = 50) {
    const deposit = Math.round((totalMinor * depositPercent) / 100);
    return { deposit, balance: totalMinor - deposit };
  }