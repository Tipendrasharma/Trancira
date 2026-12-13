// File: frontend/src/components/ui/BrandLogo.jsx
import { useTheme } from '../../contexts/ThemeContext';

export default function BrandLogo(
  { className = 'h-7 w-7', size = 28 }) {
  const { isDark } = useTheme();

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 96 96"
      width={size}
      height={size}
      fill="none"
      className={`shrink-0 ${className}`}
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
     <rect x="0" y="0" width="96" height="16" rx="8" fill="url(#trancira_brand_grad)" />

<rect x="40" y="0" width="16" height="96" rx="8" fill="url(#trancira_brand_grad)" />

<rect x="0" y="24" width="16" height="48" rx="8" fill="url(#trancira_brand_grad)" />

<rect x="80" y="24" width="16" height="48" rx="8" fill="url(#trancira_brand_grad)" />

<circle cx="8" cy="88" r="4" fill="url(#trancira_brand_grad)" />

<circle cx="88" cy="88" r="4" fill="url(#trancira_brand_grad)" />
    </svg>
  );
}