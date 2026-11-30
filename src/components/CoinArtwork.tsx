import { useState } from 'react';
import { Coins } from 'lucide-react';
import { ALLOY_DETAILS, CoinAlloy } from '../types/game';

interface CoinArtworkProps {
  alloy: CoinAlloy;
  symbol: string;
  sizeClass?: string;
  className?: string;
}

const COIN_IMAGE_SRC = `${import.meta.env.BASE_URL}src/assets/images/genesis_gold_coin_1795808269553.jpg`;

export function CoinArtwork({
  alloy,
  symbol,
  sizeClass = 'w-44 h-44',
  className = '',
}: CoinArtworkProps) {
  const [imgError, setImgError] = useState(false);
  const alloyInfo = ALLOY_DETAILS[alloy];

  return (
    <div
      className={`relative rounded-full overflow-hidden border border-amber-500/30 bg-[#131C26] select-none ${sizeClass} ${className}`}
    >
      {!imgError ? (
        <img
          src={COIN_IMAGE_SRC}
          alt={`${symbol || 'Genesis'} forged coin medallion`}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover transition-transform duration-150 ${alloyInfo.filterClass}`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-500/20 via-slate-900 to-slate-950 p-4 text-center">
          <Coins className="w-10 h-10 text-amber-400 mb-2" />
          <span className="font-display font-bold text-lg text-amber-200 tracking-wide">
            {symbol || 'CBK1'}
          </span>
        </div>
      )}
      <div
        className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/15"
        aria-hidden="true"
      />
    </div>
  );
}
