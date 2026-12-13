// File: frontend/src/pages/dashboard/DashboardPricing.jsx

import { useState, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import toast from "react-hot-toast";
import {
  ShieldCheck,
  CreditCard,
  Globe,
  Check,
  X, // <-- Fixed: X icon imported
  ArrowRight,
  Lightning,
  Sparkle,
} from "@phosphor-icons/react";

import { useAuth } from "../../contexts/AuthContext";
import { paymentService } from "../../services/payment.service";
import BillingToggle from "../../components/pricing/BillingToggle";
import PricingFaq from "../../components/pricing/PricingFaq";

export default function DashboardPricing() {
  const { user, checkAuth } = useAuth();
  const reduceMotion = useReducedMotion();

  const [pricingData, setPricingData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState("monthly"); // 'monthly' | 'annual'
  const [paygHours, setPaygHours] = useState(5); // Default 5 hours

  // 1. Backend Auto-detects User Country & Gateway
  useEffect(() => {
    paymentService
      .getPricingConfig()
      .then((res) => setPricingData(res))
      .catch(() => toast.error("Failed to load localized pricing."))
      .finally(() => setLoading(false));
  }, []);

  const isAnnual = billingCycle === "annual";

  // 2. Dynamically Load Razorpay Checkout Script
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // 3. REAL PRODUCTION PAYMENT INITIATOR (Razorpay & Dodo)
  const handleInitiatePayment = async (planId, hours = 1) => {
    try {
      toast.loading("Initializing secure checkout...", { id: "checkout" });

      // Step A: Backend creates Order & resolves exact price
      const order = await paymentService.createOrder({ planId, hours });

      // CASE 1: INTERNATIONAL USER (Dodo Payments Hosted Checkout)
      if (order.provider === "dodo" && order.checkoutUrl) {
        toast.success("Redirecting to Dodo Payments...", { id: "checkout" });
        window.location.href = order.checkoutUrl;
        return;
      }

      // CASE 2: INDIA USER (Razorpay Native Popup Modal)
      if (order.provider === "razorpay") {
        const isLoaded = await loadRazorpayScript();
        if (!isLoaded) {
          toast.error(
            "Failed to load Razorpay SDK. Check internet connection.",
            { id: "checkout" },
          );
          return;
        }

        toast.dismiss("checkout");

        // 2. handleInitiatePayment ke andar Razorpay handler me:
        const options = {
          key: order.keyId,
          amount: order.amount * 100,
          currency: "INR",
          name: "Trancira Studio", // <-- Updated to Trancira
          description: `Subscription for ${planId}`,
          order_id: order.orderId,
          handler: async function (response) {
            try {
              toast.loading("Activating Pro subscription...", { id: "verify" });

              // Backend verify karega aur credits dega
              await paymentService.verifyRazorpay(response);

              // RE-SYNC USER SESSION SEAMLESSLY (Zero Reload, Zero Logout!)
              await checkAuth();

              toast.success("🎉 Welcome to Pro! 600 Minutes activated.", {
                id: "verify",
              });
            } catch (err) {
              toast.error(
                err.response?.data?.message || "Payment verification failed.",
                { id: "verify" },
              );
            }
          },
          prefill: {
            name: user?.fullName || "",
            email: user?.email || "",
          },
          theme: {
            color: "#09090b",
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
      }
    } catch (err) {
      console.error("❌ Checkout Initiation Error:", err);
      const serverMessage =
        err.response?.data?.message ||
        err.message ||
        "Failed to initialize payment.";
      toast.error(serverMessage, { id: "checkout" });
    }
  };

  const enter = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] },
        };

  if (loading) {
    return (
      <div className="w-full max-w-[1080px] mx-auto px-6 py-24 text-center font-mono text-[13px] text-ink-muted">
        Resolving regional payment gateway &amp; pricing...
      </div>
    );
  }

  const isIndia = pricingData?.isIndia ?? true;
  const gateway = pricingData?.gateway ?? "razorpay";
  const symbol = isIndia ? "₹" : "$";

  const paygRate = isIndia ? 15 : 1;
  const paygTotal = paygHours * paygRate;
  const paygTotalMinutes = paygHours * 60;

  const currentPlan = user?.subscription?.plan || "free";

  const plans = {
    free: {
      id: "free",
      name: "Starter",
      description: "Essential audio extraction for individuals and tests.",
      priceDisplay: `${symbol}0`,
      periodNote: "forever free",
      isCurrent: currentPlan === "free",
      features: [
        { text: "Local Whisper Free Forever", available: true },
        { text: "File upload up to 100 MB", available: true },
        { text: "Audio & Video transcription", available: true },
        { text: "TXT / SRT / VTT Download", available: true },
        { text: "10 min free Groq (fast)", available: true },
        { text: "Fast Processing", available: false },
        { text: "Priority Queue", available: false },
      ],
    },
    pro_monthly: {
      id: "pro_monthly",
      name: "Pro Monthly",
      badge: isIndia ? "Razorpay" : "Dodo",
      description: "Full capabilities for creators, editors, and podcasts.",
      priceDisplay: isIndia ? "₹89" : "$7",
      periodNote: isIndia ? "per month (via Razorpay)" : "per month (via Dodo)",
      isCurrent: currentPlan === "pro_monthly",
      features: [
        { text: "600 minutes / month", available: true },
        { text: "Groq Turbo (Fast)", available: true },
        { text: "TXT / SRT / VTT Export", available: true },
        { text: "Search Transcript", available: true },
        { text: "Priority Processing Queue", available: true },
        { text: "Future Premium Features", available: true },
      ],
    },
    pro_yearly: {
      id: "pro_yearly",
      name: "Pro Annual",
      badge: "10% off",
      description: "Best value with annual savings & priority support.",
      priceDisplay: isIndia ? "₹950" : "$75",
      periodNote: isIndia
        ? "per year (≈ ₹79/month)"
        : "per year (≈ $6.25/month)",
      isCurrent: currentPlan === "pro_yearly",
      features: [
        { text: "Everything in Pro Monthly", available: true },
        { text: "600 Minutes Every Month", available: true },
        { text: "Annual Savings (10% Off)", available: true },
        { text: "Priority Email Support", available: true },
        { text: "Early Access to New Features", available: true },
      ],
    },
    payg: {
      features: [
        { text: "Groq Turbo High-Speed Processing", available: true },
        { text: "No Subscription · One-time checkout", available: true },
        { text: "Credits valid for 6 months", available: true },
        { text: "Unused credits expire after 6 months", available: true },
      ],
    },
  };

  return (
    <div className="mx-auto w-full max-w-[1080px] px-6 py-12 font-sans text-ink antialiased selection:bg-cta selection:text-cta-text text-left">
      {/* 1. TOP HEADER & BREADCRUMB */}
      <header className="max-w-[920px] select-none mb-10">
        <motion.div
          {...enter(0)}
          className="flex items-center gap-3 text-[13px] text-ink-muted"
        >
          <span>Studio</span>
          <span className="text-ink-subtle">/</span>
          <span className="font-medium text-ink">Plans &amp; Subscription</span>
        </motion.div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-6">
          <motion.h1
            {...enter(0.05)}
            className="text-[40px] sm:text-[46px] leading-tight font-semibold tracking-[-0.04em] text-ink"
          >
            Workspace plans
          </motion.h1>

          {/* Region Badge */}
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-ink/[0.05] border border-line text-[12px] font-mono select-none self-start sm:self-auto">
            <Globe size={15} weight="duotone" className="text-blue-500" />
            <span className="text-ink font-semibold">
              {isIndia ? "India (INR ₹)" : "International (USD $)"}
            </span>
            <span className="text-ink-muted">•</span>
            <span className="text-ink-subtle uppercase">{gateway}</span>
          </div>
        </div>

        <motion.p
          {...enter(0.1)}
          className="mt-3 max-w-[580px] text-[15px] leading-relaxed text-ink-muted"
        >
          Choose a monthly or annual subscription, or purchase Pay As You Go
          hours as needed.
        </motion.p>
      </header>

      {/* 2. MONTHLY / ANNUAL TOGGLE */}
      <motion.div {...enter(0.12)} className="mb-10 flex justify-start">
        <BillingToggle
          billingCycle={billingCycle}
          onChange={setBillingCycle}
          savePercent={10}
        />
      </motion.div>

      {/* ========================================================================= */}
      {/* 3. 3-COLUMN CARDS GRID (EXACT SCREENSHOT LAYOUT)                          */}
      {/* ========================================================================= */}
      <motion.div
        {...enter(0.15)}
        className="mb-20 grid grid-cols-1 gap-6 md:grid-cols-3 items-stretch text-left"
      >
        {/* CARD 1: STARTER / FREE */}
        <section className="flex flex-col justify-between rounded-3xl p-7 sm:p-8 bg-surface border border-line shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[19px] font-semibold tracking-tight text-ink">
                {plans.free.name}
              </h3>
              {plans.free.isCurrent && (
                <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-[11px] font-medium text-success">
                  Active
                </span>
              )}
            </div>
            <p className="mt-2 min-h-[40px] text-[13px] leading-relaxed text-ink-muted">
              {plans.free.description}
            </p>

            <div className="mt-6 flex items-baseline">
              <span className="text-[44px] font-bold tracking-[-0.04em] text-ink tabular-nums leading-none">
                {plans.free.priceDisplay}
              </span>
              <span className="ml-2 text-[14px] text-ink-muted font-normal">
                {plans.free.periodNote}
              </span>
            </div>

            {/* Button below price */}
            <div className="mt-6">
              <p className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink/[0.06] text-[14px] font-medium text-ink-muted select-none cursor-default">
                {plans.free.isCurrent ? "Current Plan" : "Free Tier"}
                <ArrowRight size={14} weight="bold" />
              </p>
            </div>

            <div className="w-full border-t border-line my-7" />

            <ul className="space-y-3.5">
              {plans.free.features.map((feature, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-[14px] leading-snug"
                >
                  {feature.available ? (
                    <Check
                      size={16}
                      weight="bold"
                      className="mt-0.5 shrink-0 text-emerald-500"
                    />
                  ) : (
                    <X
                      size={16}
                      weight="bold"
                      className="mt-0.5 shrink-0 text-zinc-400"
                    />
                  )}
                  <span
                    className={
                      feature.available ? "text-ink-soft" : "text-ink-subtle/60"
                    }
                  >
                    {feature.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* CARD 2: PRO STUDIO (FLIPS MONTHLY / ANNUAL WITH QUIET TINT) */}
        <section className="relative flex flex-col justify-between rounded-3xl p-7 sm:p-8 bg-ink/[0.045] border-2 border-zinc-950 dark:border-white shadow-xl">
          <AnimatePresence mode="wait">
            {!isAnnual ? (
              /* PRO MONTHLY */
              <motion.div
                key="pro-monthly-card"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="flex flex-col justify-between h-full"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[19px] font-semibold tracking-tight text-ink">
                      {plans.pro_monthly.name}
                    </h3>
                    <span className="rounded-full bg-cta px-2.5 py-0.5 text-[11px] font-medium text-cta-text">
                      Most popular
                    </span>
                  </div>

                  <p className="mt-2 min-h-[40px] text-[13px] leading-relaxed text-ink-muted">
                    {plans.pro_monthly.description}
                  </p>

                  <div className="mt-6 flex items-baseline">
                    <span className="text-[44px] font-bold tracking-[-0.04em] text-ink tabular-nums leading-none">
                      {plans.pro_monthly.priceDisplay}
                    </span>
                    <span className="ml-2 text-[14px] text-ink-muted font-normal">
                      / month
                    </span>
                  </div>

                  {/* REAL RAZORPAY / DODO CHECKOUT BUTTON */}
                  <div className="mt-6">
                    {user?.subscription?.plan === "pro_monthly" ? (
                      <div className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-[13px] font-semibold select-none">
                        <Check size={16} weight="bold" />
                        <span>Your Active Plan</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleInitiatePayment("pro_monthly")}
                        className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-cta text-cta-text hover:opacity-90 text-[14px] font-medium transition-all cursor-pointer shadow-md active:scale-[0.98]"
                      >
                        <Sparkle size={15} weight="fill" />
                        <span>Upgrade to Pro Monthly</span>
                        <ArrowRight size={14} weight="bold" />
                      </button>
                    )}
                  </div>
                  <div className="w-full border-t border-line my-7" />

                  <ul className="space-y-3.5">
                    {plans.pro_monthly.features.map((feature, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-[14px] leading-snug text-ink-soft"
                      >
                        <Check
                          size={16}
                          weight="bold"
                          className="mt-0.5 shrink-0 text-emerald-500"
                        />
                        <span>{feature.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            ) : (
              /* PRO ANNUAL (10% OFF) */
              <motion.div
                key="pro-annual-card"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="flex flex-col justify-between h-full"
              >
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="px-3.5 py-1 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-cta text-cta-text shadow-md font-mono">
                    ⭐ 10% Off Annual
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-2 mt-1">
                    <h3 className="text-[19px] font-semibold tracking-tight text-ink">
                      {plans.pro_yearly.name}
                    </h3>
                    <span className="rounded-full bg-cta px-2.5 py-0.5 text-[11px] font-medium text-cta-text">
                      Save 10%
                    </span>
                  </div>

                  <p className="mt-2 min-h-[40px] text-[13px] leading-relaxed text-ink-muted">
                    {plans.pro_yearly.description}
                  </p>

                  <div className="mt-6 flex items-baseline">
                    <span className="text-[44px] font-bold tracking-[-0.04em] text-ink tabular-nums leading-none">
                      {plans.pro_yearly.priceDisplay}
                    </span>
                    <span className="ml-2 text-[14px] text-ink-muted font-normal">
                      {plans.pro_yearly.periodNote}
                    </span>
                  </div>

                  {/* REAL ANNUAL CHECKOUT BUTTON */}
                  <div className="mt-6">
                    {user?.subscription?.plan === "pro_yearly" ? (
                      <div className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-[13px] font-semibold select-none">
                        <Check size={16} weight="bold" />
                        <span>Your Active Plan</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleInitiatePayment("pro_yearly")}
                        className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-cta text-cta-text hover:opacity-90 text-[14px] font-medium transition-all cursor-pointer shadow-md active:scale-[0.98]"
                      >
                        <Sparkle size={15} weight="fill" />
                        <span>Get Pro Annual</span>
                        <ArrowRight size={14} weight="bold" />
                      </button>
                    )}
                  </div>

                  <div className="w-full border-t border-line my-7" />

                  <ul className="space-y-3.5">
                    {plans.pro_yearly.features.map((feature, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-[14px] leading-snug text-ink-soft"
                      >
                        <Check
                          size={16}
                          weight="bold"
                          className="mt-0.5 shrink-0 text-emerald-500"
                        />
                        <span>{feature.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* CARD 3: PAY AS YOU GO (WITH COMPACT SLIDER) */}
        <section className="flex flex-col justify-between rounded-3xl p-7 sm:p-8 bg-surface border border-line shadow-sm select-none">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[19px] font-semibold tracking-tight text-ink">
                Pay As You Go
              </h3>
              <span className="rounded-full bg-ink/[0.08] px-2.5 py-0.5 text-[11px] font-medium text-ink font-mono">
                No subscription
              </span>
            </div>

            <p className="mt-2 min-h-[40px] text-[13px] leading-relaxed text-ink-muted">
              {symbol}
              {paygRate} per hour · Pay only for what you transcribe.
            </p>

            <div className="mt-6 flex items-baseline">
              <span className="text-[44px] font-bold tracking-[-0.04em] text-ink tabular-nums leading-none">
                {symbol}
                {paygTotal}
              </span>
              <span className="ml-2 text-[14px] text-ink-muted font-normal">
                / {paygHours}h ({paygTotalMinutes}m)
              </span>
            </div>

            {/* Slider */}
            <div className="mt-4 space-y-2">
              <input
                type="range"
                min="1"
                max="50"
                value={paygHours}
                onChange={(e) => setPaygHours(Number(e.target.value))}
                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-ink/[0.1] accent-zinc-950 dark:accent-white"
              />
              <div className="flex justify-between gap-1">
                {[1, 5, 10, 20, 50].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setPaygHours(h)}
                    className={`flex-1 py-0.5 rounded text-[11px] font-mono transition-all cursor-pointer ${
                      paygHours === h
                        ? "bg-cta text-cta-text font-bold"
                        : "bg-ink/[0.04] text-ink-muted hover:text-ink"
                    }`}
                  >
                    {h}h
                  </button>
                ))}
              </div>
            </div>

            {/* REAL PAYG CHECKOUT BUTTON */}
            <div className="mt-5">
              <button
                type="button"
                onClick={() => handleInitiatePayment("payg", paygHours)}
                className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink/[0.08] text-[14px] font-medium text-ink hover:bg-ink/[0.14] active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>
                  Get {paygHours} Hours ({symbol}
                  {paygTotal})
                </span>
                <ArrowRight
                  size={14}
                  weight="bold"
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </button>
            </div>

            <div className="w-full border-t border-line my-7" />

            <ul className="space-y-3.5">
              {plans.payg.features.map((feature, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-[14px] leading-snug text-ink-soft"
                >
                  <Check
                    size={16}
                    weight="bold"
                    className="mt-0.5 shrink-0 text-emerald-500"
                  />
                  <span>{feature.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </motion.div>

      {/* 4. REASSURANCE ROW */}
      <div className="mt-16 flex flex-col items-center justify-center gap-4 text-[13px] text-ink-subtle sm:flex-row sm:gap-8 select-none">
        <p className="flex items-center gap-2">
          <ShieldCheck size={16} weight="regular" />
          Payments are encrypted via {isIndia ? "Razorpay" : "Dodo Payments"}.
        </p>
        <p className="flex items-center gap-2">
          <CreditCard size={16} weight="regular" />
          Cancel or switch your plan anytime.
        </p>
      </div>

      {/* 5. FAQS ACCORDION */}
      <div id="faq" className="mx-auto mt-24 max-w-[760px] scroll-mt-24">
        <PricingFaq />
      </div>
    </div>
  );
}
