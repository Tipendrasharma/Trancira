// File: backend/src/config/pricing.js

export const PLANS = {
  FREE: 'free',
  PRO_MONTHLY: 'pro_monthly',
  PRO_YEARLY: 'pro_yearly',
  PAYG: 'payg',
};

export const CURRENCIES = {
  INR: 'INR',
  USD: 'USD',
};

export const PRICING_CONFIG = {
  // 1. FREE FOREVER
  [PLANS.FREE]: {
    id: 'free',
    name: 'Starter',
    quotaMinutes: 10, // 10 minutes free Groq Turbo
    maxFileSizeMb: 100, // 100 MB max upload
    billingCycle: 'free',
    prices: {
      [CURRENCIES.INR]: { amount: 0, formatted: '₹0' },
      [CURRENCIES.USD]: { amount: 0, formatted: '$0' },
    },
    features: [
      { text: 'Local Whisper Free Forever', available: true },
      { text: 'File upload up to 100 MB', available: true },
      { text: 'Audio & Video transcription', available: true },
      { text: 'TXT / SRT / VTT Download', available: true },
      { text: '10 min free Groq (fast)', available: true },
      { text: 'Fast Processing', available: false },
      { text: 'Priority Queue', available: false },
    ],
  },

  // 2. PRO MONTHLY (₹89 / $7)
  [PLANS.PRO_MONTHLY]: {
    id: 'pro_monthly',
    name: 'Pro Monthly',
    description: 'High-speed Whisper engine for creators & professionals.',
    quotaMinutes: 600, // 600 minutes / month
    maxFileSizeMb: 500,
    billingCycle: 'monthly',
    gateway: {
      [CURRENCIES.INR]: 'razorpay',
      [CURRENCIES.USD]: 'dodo',
    },
    prices: {
      [CURRENCIES.INR]: { amount: 89, paise: 8900, currency: 'INR', formatted: '₹89' },
      [CURRENCIES.USD]: { amount: 7, cents: 700, currency: 'USD', formatted: '$7' },
    },
    features: [
      { text: '600 minutes / month', available: true },
      { text: 'Groq Turbo (Fast)', available: true },
      { text: 'TXT / SRT / VTT Export', available: true },
      { text: 'Search Transcript', available: true },
      { text: 'Priority Processing Queue', available: true },
      { text: 'Future Premium Features', available: true },
    ],
  },

  // 3. PRO ANNUAL (₹950 / $75 - 10% Off)
  [PLANS.PRO_YEARLY]: {
    id: 'pro_yearly',
    name: 'Pro Annual',
    description: 'Best value for serious editors and media teams.',
    quotaMinutes: 600, // 600 minutes renewed every month
    maxFileSizeMb: 500,
    billingCycle: 'yearly',
    gateway: {
      [CURRENCIES.INR]: 'razorpay',
      [CURRENCIES.USD]: 'dodo',
    },
    prices: {
      [CURRENCIES.INR]: { amount: 950, paise: 95000, currency: 'INR', formatted: '₹950', monthlyEquivalent: '₹79' },
      [CURRENCIES.USD]: { amount: 75, cents: 7500, currency: 'USD', formatted: '$75', monthlyEquivalent: '$6.25' },
    },
    features: [
      { text: 'Everything in Pro Monthly', available: true },
      { text: '600 Minutes Every Month', available: true },
      { text: 'Annual Savings (10% Off)', available: true },
      { text: 'Priority Email Support', available: true },
      { text: 'Early Access to New Features', available: true },
    ],
  },

  // 4. PAY AS YOU GO (₹15 / $1 per Hour)
  [PLANS.PAYG]: {
    id: 'payg',
    name: 'Pay As You Go',
    description: 'No recurring subscription. Pay only for what you transcribe.',
    billingCycle: 'one_time',
    expiryMonths: 6, // 6 months validity
    ratePerHour: {
      [CURRENCIES.INR]: { amount: 15, paise: 1500, currency: 'INR', symbol: '₹' },
      [CURRENCIES.USD]: { amount: 1, cents: 100, currency: 'USD', symbol: '$' },
    },
    features: [
      { text: 'Groq Turbo (Fast)', available: true },
      { text: 'No Subscription / One-time payment', available: true },
      { text: 'Pay Only For What You Use', available: true },
      { text: 'Credits Valid for 6 Months', available: true },
      { text: 'Unused credits expire after 6 months', available: true },
    ],
  },
};

// =============================================================================
// THE EXPORTED CALCULATOR (Named 'calculatePayg' for payment.service.js)
// =============================================================================
export function calculatePayg(hours = 1, currency = CURRENCIES.INR) {
  const safeHours = Math.max(1, Math.min(50, Math.floor(hours)));
  const rateConfig =
    PRICING_CONFIG[PLANS.PAYG].ratePerHour[currency] ||
    PRICING_CONFIG[PLANS.PAYG].ratePerHour[CURRENCIES.INR];

  const totalAmount = safeHours * rateConfig.amount;
  const totalMinutes = safeHours * 60;

  const expiresAt = new Date();
  expiresAt.setMonth(expiresAt.getMonth() + 6); // 6 Months Validity

  return {
    hours: safeHours,
    totalMinutes,
    totalAmount,
    currency: rateConfig.currency,
    symbol: rateConfig.symbol,
    formattedPrice: `${rateConfig.symbol}${totalAmount}`,
    expiresAt,
  };
}

// Alias to ensure 100% backward-compatibility
export const calculatePaygDetails = calculatePayg;

export function getPlanDetails(planKey) {
  const plan = PRICING_CONFIG[planKey];
  if (!plan) {
    throw new Error(`Invalid plan specified: ${planKey}`);
  }
  return plan;
}