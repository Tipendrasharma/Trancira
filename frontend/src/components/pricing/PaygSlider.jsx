import { useState } from 'react';
import { Lightning, Check, ArrowRight } from '@phosphor-icons/react';

export default function PaygSlider({ currency, onPurchase }) {
  const [hours, setHours] = useState(5); // Default 5 hours

  const isINR = currency === 'INR';
  const ratePerHour = isINR ? 15 : 1;
  const currencySymbol = isINR ? '₹' : '$';
  const totalAmount = hours * ratePerHour;
  const totalMinutes = hours * 60;

  return (
    <div className="w-full rounded-3xl p-7 sm:p-9 bg-surface border border-line shadow-xl text-left font-sans select-none relative overflow-hidden">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-line">
        <div className="flex items-center space-x-3.5">
          <div className="h-11 w-11 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
            <Lightning size={22} weight="fill" />
          </div>
          <div>
            <h3 className="text-[20px] font-bold text-ink tracking-tight">
              Pay As You Go
            </h3>
            <p className="text-[13px] text-ink-muted">
              Slide to choose hours. Credits remain valid for 6 months.
            </p>
          </div>
        </div>

        {/* Dynamic Price Output */}
        <div className="text-left sm:text-right">
          <span className="text-[36px] font-bold text-ink tracking-tight">
            {currencySymbol}{totalAmount}
          </span>
          <span className="text-[13px] text-ink-muted font-mono block">
            {hours} {hours === 1 ? 'Hour' : 'Hours'} ({totalMinutes} Mins)
          </span>
        </div>
      </div>

      {/* Interactive Slider Bar */}
      <div className="py-8 space-y-4">
        <div className="flex justify-between text-[12px] font-mono text-ink-muted">
          <span>1 Hour ({currencySymbol}{ratePerHour})</span>
          <span className="font-semibold text-ink text-[14px] bg-elevated px-3 py-1 rounded-full border border-line">
            {hours} Hours Selected
          </span>
          <span>50 Hours ({currencySymbol}{50 * ratePerHour})</span>
        </div>

        <input
          type="range"
          min="1"
          max="50"
          value={hours}
          onChange={(e) => setHours(Number(e.target.value))}
          className="w-full h-2.5 rounded-lg appearance-none cursor-pointer bg-elevated accent-zinc-950 dark:accent-white"
        />

        {/* Quick Click Hour Chips */}
        <div className="flex items-center justify-center gap-2 pt-2">
          {[1, 5, 10, 20, 50].map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHours(h)}
              className={`px-3 py-1 rounded-lg text-[12px] font-mono transition-all cursor-pointer ${
                hours === h
                  ? 'bg-cta text-cta-text font-bold shadow-sm'
                  : 'bg-elevated text-ink-muted hover:text-ink'
              }`}
            >
              {h}h
            </button>
          ))}
        </div>
      </div>

      {/* Feature Checklist & Purchase Button */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-line items-center">
        <div className="space-y-2 text-[13px] text-ink-muted">
          <div className="flex items-center space-x-2">
            <Check size={15} weight="bold" className="text-emerald-500" />
            <span>Groq Turbo High-Speed Processing</span>
          </div>
          <div className="flex items-center space-x-2">
            <Check size={15} weight="bold" className="text-emerald-500" />
            <span>No recurring subscription / Pay only what you need</span>
          </div>
          <div className="flex items-center space-x-2">
            <Check size={15} weight="bold" className="text-emerald-500" />
            <span>Valid for 6 full months</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onPurchase({ type: 'payg', hours, amount: totalAmount, currency })}
          className="h-12 w-full sm:w-auto px-8 rounded-full bg-cta text-cta-text hover:opacity-90 font-semibold text-[14px] transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-lg active:scale-[0.98] sm:self-center sm:justify-self-end"
        >
          <span>Purchase {hours} Hours ({currencySymbol}{totalAmount})</span>
          <ArrowRight size={15} weight="bold" />
        </button>
      </div>

    </div>
  );
}
