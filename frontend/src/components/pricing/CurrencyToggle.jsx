export default function CurrencyToggle({ currency, onChange }) {
  return (
    <div className="flex items-center justify-center space-x-2 mb-8 select-none">
      <div className="p-1 rounded-full bg-elevated border border-line flex items-center shadow-inner">
        <button
          type="button"
          onClick={() => onChange('INR')}
          className={`px-4 py-1.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer flex items-center space-x-1.5 ${
            currency === 'INR'
              ? 'bg-cta text-cta-text shadow-sm'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <span>🇮🇳 India (INR ₹)</span>
        </button>

        <button
          type="button"
          onClick={() => onChange('USD')}
          className={`px-4 py-1.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer flex items-center space-x-1.5 ${
            currency === 'USD'
              ? 'bg-cta text-cta-text shadow-sm'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <span>🌍 International (USD $)</span>
        </button>
      </div>
    </div>
  );
}