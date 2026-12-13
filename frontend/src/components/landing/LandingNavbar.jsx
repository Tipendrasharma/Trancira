import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, List, Waveform, X } from "@phosphor-icons/react";

import { useAuth } from "../../contexts/AuthContext";
import ThemeToggle from "../ui/ThemeToggle";
import { useTheme } from "../../contexts/ThemeContext";

// The sections themselves stay on the landing page. Only these links live in the navbar.
const NAV_LINKS = [
  { label: "Pricing", to: "/pricing" },
  { label: "Contact", to: "/contact" },
];

const baseLink =
  "rounded-md px-1 text-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25";

function NavItem({ item, isActive, onClick, className }) {
  const classes =
    className ||
    `${baseLink} ${isActive ? "text-ink" : "text-ink-muted hover:text-ink"}`;

  return item.to ? (
    <Link
      to={item.to}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={classes}
    >
      {item.label}
    </Link>
  ) : (
    <a href={item.href} onClick={onClick} className={classes}>
      {item.label}
    </a>
  );
}

export default function LandingNavbar() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { isDark } = useTheme();

  const isLanding = pathname === "/";
  const links = NAV_LINKS.filter((item) => !item.landingOnly || isLanding);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Escape closes the mobile menu; navigating to another page closes it too.
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => setOpen(false), [pathname]);

  const primaryTo = user ? "/dashboard" : "/register";
  const primaryLabel = user ? "Open Studio" : "Get started";
  const close = () => setOpen(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 font-sans">
      <div
        className={`mx-auto flex h-14 max-w-[1080px] items-center justify-between rounded-full px-4 shadow-card backdrop-blur-xl transition-colors duration-200 sm:px-5 ${
          scrolled ? "bg-surface/85" : "bg-surface/60"
        }`}
      >
        <Link
          to="/"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
        >
          {/* Logo */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 96 96"
            width="32"
            height="32"
            fill="none"
            className="block flex-shrink-0"
          >
            <defs>
              <linearGradient
                id="trancira_brand_grad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                {isDark ? (
                  <>
                    <>
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="50%" stopColor="#F4F4F5" />
                      <stop offset="100%" stopColor="#A1A1AA" />
                    </>
                  </>
                ) : (
                  <>
                    <stop offset="0%" stopColor="#000000" />
                    <stop offset="100%" stopColor="#5b5b5b" />
                  </>
                )}
              </linearGradient>
            </defs>

            <rect
              x="0"
              y="0"
              width="96"
              height="16"
              rx="8"
              fill="url(#trancira_brand_grad)"
            />
            <rect
              x="40"
              y="0"
              width="16"
              height="96"
              rx="8"
              fill="url(#trancira_brand_grad)"
            />
            <rect
              x="0"
              y="24"
              width="16"
              height="48"
              rx="8"
              fill="url(#trancira_brand_grad)"
            />
            <rect
              x="80"
              y="24"
              width="16"
              height="48"
              rx="8"
              fill="url(#trancira_brand_grad)"
            />
            <circle cx="8" cy="88" r="4" fill="url(#trancira_brand_grad)" />
            <circle cx="88" cy="88" r="4" fill="url(#trancira_brand_grad)" />
          </svg>

          {/* Brand Name */}
          <span className="text-[35px] font-bold leading-none tracking-tight text-ink">
            Trancira
          </span>
        </Link>

        {/* Right side: links, theme, account actions */}
        <div className="hidden items-center gap-7 md:flex">
          <nav aria-label="Primary" className="flex items-center gap-6">
            {links.map((item) => (
              <NavItem
                key={item.label}
                item={item}
                isActive={!!item.to && pathname === item.to}
              />
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle variant="icon" />
            {!user && (
              <Link
                to="/login"
                className="rounded-full px-3 py-1.5 text-[14px] text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
              >
                Sign in
              </Link>
            )}
            <Link
              to={primaryTo}
              className="group inline-flex h-9 items-center gap-1.5 rounded-full bg-cta px-4 text-[13px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
            >
              {primaryLabel}
              <ArrowRight
                size={13}
                weight="bold"
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle variant="icon" />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="grid h-9 w-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-ink/[0.07] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
          >
            {open ? (
              <X size={18} weight="bold" aria-hidden="true" />
            ) : (
              <List size={18} weight="bold" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {open && (
        <div
          id="mobile-menu"
          className="mx-auto mt-2 max-w-[1080px] rounded-3xl bg-surface p-3 shadow-pop md:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col">
            {links.map((item) => (
              <NavItem
                key={item.label}
                item={item}
                isActive={!!item.to && pathname === item.to}
                onClick={close}
                className="rounded-xl px-3 py-3 text-[15px] text-ink-soft transition-colors hover:bg-ink/[0.05] hover:text-ink"
              />
            ))}
          </nav>
          <div className="mt-2 flex flex-col gap-2 p-1">
            {!user && (
              <Link
                to="/login"
                onClick={close}
                className="flex h-11 items-center justify-center rounded-full bg-ink/[0.07] text-[14px] font-medium text-ink"
              >
                Sign in
              </Link>
            )}
            <Link
              to={primaryTo}
              onClick={close}
              className="flex h-11 items-center justify-center rounded-full bg-cta text-[14px] font-medium text-cta-text"
            >
              {primaryLabel}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
