export type Currency = {
  code: string;
  symbol: string;
  flag: string;
  label: string;
};

// Shown in this order in the currency picker. PHP must stay first: it is the
// default (CURRENCIES[0]) for new subscriptions. Subscriptions store only the
// code, so adding or reordering currencies never affects saved data.
export const CURRENCIES: Currency[] = [
  // Starters: the most used worldwide
  { code: "PHP", symbol: "₱", flag: "🇵🇭", label: "Philippine Peso" },
  { code: "EUR", symbol: "€", flag: "🇪🇺", label: "Euro" },
  { code: "GBP", symbol: "£", flag: "🇬🇧", label: "British Pound" },
  { code: "USD", symbol: "$", flag: "🇺🇸", label: "US Dollar" },
  { code: "JPY", symbol: "¥", flag: "🇯🇵", label: "Japanese Yen" },
  { code: "CAD", symbol: "$", flag: "🇨🇦", label: "Canadian Dollar" },
  { code: "AUD", symbol: "$", flag: "🇦🇺", label: "Australian Dollar" },
  { code: "INR", symbol: "₹", flag: "🇮🇳", label: "Indian Rupee" },
  { code: "NZD", symbol: "$", flag: "🇳🇿", label: "New Zealand Dollar" },
  { code: "CHF", symbol: "CHF", flag: "🇨🇭", label: "Swiss Franc" },
  // East Asia
  { code: "CNY", symbol: "¥", flag: "🇨🇳", label: "Chinese Yuan" },
  { code: "HKD", symbol: "$", flag: "🇭🇰", label: "Hong Kong Dollar" },
  { code: "TWD", symbol: "$", flag: "🇹🇼", label: "New Taiwan Dollar" },
  { code: "KRW", symbol: "₩", flag: "🇰🇷", label: "South Korean Won" },
  // Southeast Asia
  { code: "SGD", symbol: "$", flag: "🇸🇬", label: "Singapore Dollar" },
  { code: "MYR", symbol: "RM", flag: "🇲🇾", label: "Malaysian Ringgit" },
  { code: "THB", symbol: "฿", flag: "🇹🇭", label: "Thai Baht" },
  { code: "IDR", symbol: "Rp", flag: "🇮🇩", label: "Indonesian Rupiah" },
  { code: "VND", symbol: "₫", flag: "🇻🇳", label: "Vietnamese Dong" },
  { code: "BND", symbol: "$", flag: "🇧🇳", label: "Brunei Dollar" },
  { code: "KHR", symbol: "៛", flag: "🇰🇭", label: "Cambodian Riel" },
  // South Asia (INR is a starter)
  { code: "PKR", symbol: "Rs", flag: "🇵🇰", label: "Pakistani Rupee" },
  { code: "BDT", symbol: "৳", flag: "🇧🇩", label: "Bangladeshi Taka" },
  { code: "LKR", symbol: "Rs", flag: "🇱🇰", label: "Sri Lankan Rupee" },
  { code: "NPR", symbol: "Rs", flag: "🇳🇵", label: "Nepalese Rupee" },
  // Middle East (where many OFWs earn and pay)
  { code: "AED", symbol: "AED", flag: "🇦🇪", label: "United Arab Emirates Dirham" },
  { code: "SAR", symbol: "SAR", flag: "🇸🇦", label: "Saudi Riyal" },
  { code: "QAR", symbol: "QAR", flag: "🇶🇦", label: "Qatari Riyal" },
  { code: "KWD", symbol: "KWD", flag: "🇰🇼", label: "Kuwaiti Dinar" },
];
