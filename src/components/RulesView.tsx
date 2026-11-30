import {
  MAX_STREAK_TAP_BONUS,
  STREAK_TAP_BONUS_PER_DAY,
} from '../types/game';

interface RulesViewProps {
  onBackToArena: () => void;
}

export function RulesView({ onBackToArena }: RulesViewProps) {
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-8 py-8 lg:py-12">
      <div className="bg-[#131C26] border border-slate-800/90 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100">
              How ClickBank Energy Mint Works
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Game mechanics, daily streak rewards, and real blockchain boundaries
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToArena}
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Return to Game
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm leading-relaxed text-slate-300">
          <div className="space-y-2">
            <h2 className="font-display text-base font-semibold text-slate-100">
              01. Tapping & Kinetic Combos
            </h2>
            <p className="text-slate-400">
              Every click, touch tap, or Spacebar press produces ClickBank Energy (CBE). Rapid
              consecutive taps climb your Combo Multiplier from 1.0x up to your Harmonic cap,
              multiplying each tap until the combo timer drains.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-semibold text-slate-100">
              02. Daily Mining Streak Bonus
            </h2>
            <p className="text-slate-400">
              Return each consecutive day to claim your daily check-in and increase your permanent
              base tap power by +{STREAK_TAP_BONUS_PER_DAY} CBE/tap per consecutive day (up to +
              {MAX_STREAK_TAP_BONUS} CBE/tap at 20 days). Missing a day resets the streak to Day 1.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-semibold text-slate-100">
              03. Auto-Tap Background Node (4h / 8h / 12h)
            </h2>
            <p className="text-slate-400">
              Activate Auto-Tap Node Mode for 4, 8, or 12 hours to mine ClickBank Energy at 2
              auto-taps/sec using your current tap power. Saved timestamps calculate offline node
              yields whenever you return from a closed or backgrounded tab.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-base font-semibold text-slate-100">
              04. ClickBank & Crypto Honesty
            </h2>
            <p className="text-slate-400">
              ClickBank Energy inside this game is a simulated kinetic energy mechanic—ClickBank
              does not pay real money or mint crypto from screen taps. Real on-chain creation
              requires deploying the unlocked Solidity ERC-20 contract via a wallet.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-800 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-100">
              05. Open Source License (MIT)
            </h2>
            <span className="text-xs font-mono text-slate-400">
              SPDX-License-Identifier: MIT
            </span>
          </div>
          <pre className="p-4 rounded-xl bg-[#0B1117] border border-slate-800 text-xs font-mono text-slate-300 leading-relaxed whitespace-pre-wrap">
{`MIT License

Copyright (c) 2026 ClickBank Energy Mint Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`}
          </pre>
        </div>
      </div>
    </section>
  );
}
