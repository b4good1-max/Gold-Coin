import { Volume2, VolumeX } from 'lucide-react';
import { ActiveView } from '../types/game';

interface TopBarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  muted: boolean;
  onToggleMute: () => void;
}

export function TopBar({
  activeView,
  onSelectView,
  muted,
  onToggleMute,
}: TopBarProps) {
  return (
    <header className="border-b border-slate-800/80 bg-[#0B1117]/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectView('ARENA')}
          className="font-display text-lg font-bold tracking-tight text-slate-100 hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-sm"
        >
          ClickBank Mint
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
          <button
            type="button"
            onClick={() => onSelectView('ARENA')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors pb-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-sm ${
              activeView === 'ARENA'
                ? 'text-slate-100 border-b border-amber-400'
                : 'hover:text-slate-200'
            }`}
          >
            Forge Arena
          </button>
          <button
            type="button"
            onClick={() => onSelectView('ACHIEVEMENTS')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors pb-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-sm ${
              activeView === 'ACHIEVEMENTS'
                ? 'text-slate-100 border-b border-amber-400'
                : 'hover:text-slate-200'
            }`}
          >
            Achievements
          </button>
          <button
            type="button"
            onClick={() => onSelectView('LEADERBOARD')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors pb-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-sm ${
              activeView === 'LEADERBOARD'
                ? 'text-slate-100 border-b border-amber-400'
                : 'hover:text-slate-200'
            }`}
          >
            Global Leaderboard
          </button>
          <button
            type="button"
            onClick={() => onSelectView('WALLET')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors pb-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-sm ${
              activeView === 'WALLET'
                ? 'text-slate-100 border-b border-amber-400'
                : 'hover:text-slate-200'
            }`}
          >
            Wallet
          </button>
          <button
            type="button"
            onClick={() => onSelectView('CONTRACT')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors pb-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-sm ${
              activeView === 'CONTRACT'
                ? 'text-slate-100 border-b border-amber-400'
                : 'hover:text-slate-200'
            }`}
          >
            Contract Kit
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-100 bg-[#131C26] border border-slate-700/80 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
            <span>{muted ? 'Sound Off' : 'Sound On'}</span>
          </button>
        </div>
      </div>

      <div className="md:hidden border-t border-slate-800/70 px-4 py-2 flex items-center gap-5 overflow-x-auto text-xs font-medium text-slate-400">
        <button
          type="button"
          onClick={() => onSelectView('ARENA')}
          className={`whitespace-nowrap shrink-0 py-1 ${activeView === 'ARENA' ? 'text-amber-400' : ''}`}
        >
          Forge Arena
        </button>
        <button
          type="button"
          onClick={() => onSelectView('ACHIEVEMENTS')}
          className={`whitespace-nowrap shrink-0 py-1 ${activeView === 'ACHIEVEMENTS' ? 'text-amber-400' : ''}`}
        >
          Achievements
        </button>
        <button
          type="button"
          onClick={() => onSelectView('LEADERBOARD')}
          className={`whitespace-nowrap shrink-0 py-1 ${activeView === 'LEADERBOARD' ? 'text-amber-400' : ''}`}
        >
          Global Leaderboard
        </button>
        <button
          type="button"
          onClick={() => onSelectView('WALLET')}
          className={`whitespace-nowrap shrink-0 py-1 ${activeView === 'WALLET' ? 'text-amber-400' : ''}`}
        >
          Wallet
        </button>
        <button
          type="button"
          onClick={() => onSelectView('CONTRACT')}
          className={`whitespace-nowrap shrink-0 py-1 ${activeView === 'CONTRACT' ? 'text-amber-400' : ''}`}
        >
          Contract Kit
        </button>
        <button
          type="button"
          onClick={() => onSelectView('RULES')}
          className={`whitespace-nowrap shrink-0 py-1 ${activeView === 'RULES' ? 'text-amber-400' : ''}`}
        >
          How It Works
        </button>
      </div>
    </header>
  );
}
