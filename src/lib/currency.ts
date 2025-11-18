// Currency symbol mapping
export const getCurrencySymbol = (currencyCode: string): string => {
  const currencyMap: Record<string, string> = {
    INR: "₹",
    USD: "$",
    EUR: "€",
    GBP: "£",
    JPY: "¥",
    AUD: "A$",
    CAD: "C$",
    CHF: "CHF",
    CNY: "¥",
    SEK: "kr",
    NZD: "NZ$",
    MXN: "$",
    SGD: "S$",
    HKD: "HK$",
    NOK: "kr",
    TRY: "₺",
    RUB: "₽",
    ZAR: "R",
    BRL: "R$",
    KRW: "₩",
  };

  return currencyMap[currencyCode?.toUpperCase()] || currencyCode || "₹";
};

// Format currency amount with symbol
export const formatCurrency = (amount: number, currencyCode: string = "INR"): string => {
  const symbol = getCurrencySymbol(currencyCode);
  return `${symbol}${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// Format currency amount without decimals for display
export const formatCurrencySimple = (amount: number, currencyCode: string = "INR"): string => {
  const symbol = getCurrencySymbol(currencyCode);
  return `${symbol}${amount.toLocaleString()}`;
};

