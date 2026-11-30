import { Check, ExternalLink, Share2 } from 'lucide-react';
import { useState } from 'react';
import { ALLOY_DETAILS, MintReceipt } from '../types/game';
import { CoinArtwork } from './CoinArtwork';

interface VictoryScreenProps {
  receipt: MintReceipt;
  onOpenContractKit: () => void;
  onPlayAgain: () => void;
}

export function VictoryScreen({
  receipt,
  onOpenContractKit,
  onPlayAgain,
}: VictoryScreenProps) {
  const [shareFeedback, setShareFeedback] = useState<'idle' | 'shared' | 'fallback'>('idle');

  const alloyLabel = ALLOY_DETAILS[receipt.alloy].label;
  const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const shareTitle = `Minted ${receipt.coinName} (${receipt.symbol})`;
  const shareText = `I forged 1.000000 ${receipt.coinName} (${receipt.symbol}) in ${alloyLabel} with ${receipt.totalTaps.toLocaleString()} total taps (${receipt.peakCombo.toFixed(1)}x peak combo, ${receipt.elapsedSeconds}s) in ClickBank Energy Mint! Receipt: ${receipt.hash.slice(0, 12)}...`;
  const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    `${shareText}${shareUrl ? ` ${shareUrl}` : ''}`
  )}`;

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          ...(shareUrl ? { url: shareUrl } : {}),
        });
        setShareFeedback('shared');
        window.setTimeout(() => setShareFeedback('idle'), 3000);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText}${shareUrl ? ` ${shareUrl}` : ''}`);
    } catch {
      // Clipboard fallback ignored if blocked
    }
    setShareFeedback('fallback');
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-8 py-10 lg:py-16">
      <div className="bg-[#131C26] border border-amber-500/40 rounded-2xl p-6 sm:p-10 text-center">
        <p className="text-xs font-medium text-emerald-400 tracking-wide">
          Forge Complete · 1.000000 Coin Minted
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-slate-100 [text-wrap:balance]">
          {receipt.coinName} ({receipt.symbol})
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          You generated enough ClickBank Energy to forge your single-edition digital coin and
          unlock its custom ERC-20 deployment blueprint.
        </p>

        <div className="my-8 flex justify-center">
          <div className="p-4 rounded-full bg-[#0B1117] border border-amber-500/40">
            <CoinArtwork
              alloy={receipt.alloy}
              symbol={receipt.symbol}
              sizeClass="w-44 h-44 sm:w-52 sm:h-52"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left bg-[#0B1117]/80 border border-slate-800 rounded-xl p-5">
          <div>
            <span className="block text-xs text-slate-400">Total Screen Taps</span>
            <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-slate-100">
              {receipt.totalTaps.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Peak Tap Combo</span>
            <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-emerald-400">
              {receipt.peakCombo.toFixed(1)}x
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Forge Time · Alloy</span>
            <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-slate-100">
              {receipt.elapsedSeconds}s · {alloyLabel}
            </span>
          </div>
        </div>

        <div className="mt-4 p-4 rounded-xl bg-[#0B1117]/80 border border-slate-800 text-left">
          <span className="block text-xs text-slate-400 mb-1">
            SHA-256 In-Game Mint Receipt Hash
          </span>
          <code className="block font-mono text-xs text-amber-300 break-all">
            {receipt.hash}
          </code>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onOpenContractKit}
            className="min-h-[46px] px-7 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            Open ERC-20 Contract Kit
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            className="inline-flex items-center gap-2 min-h-[46px] px-6 py-3 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-700 text-slate-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {shareFeedback === 'shared' ? (
              <>
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Shared</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Share on Twitter/X</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="min-h-[46px] px-6 py-3 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-700 text-slate-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Play Again
          </button>
        </div>

        {shareFeedback === 'fallback' && (
          <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-3 px-4 py-2.5 rounded-xl bg-[#0B1117] border border-slate-800 text-xs text-slate-300">
            <span>Share summary copied to clipboard.</span>
            <a
              href={twitterIntentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap"
            >
              <span>Post on Twitter/X</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
