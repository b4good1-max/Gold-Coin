import {
  ArrowRightLeft,
  Check,
  Copy,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ALLOY_DETAILS, MintReceipt, TARGET_FORGE_ENERGY } from '../types/game';
import { CoinArtwork } from './CoinArtwork';

const CASHTAG_STORAGE_KEY = 'clickbank_mint_cashtag_v1';
const MIN_BUY_USD = 5;

function sanitizeCashtag(raw: string): string {
  return raw.replace(/^\$+/, '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20);
}

function sanitizeUsdAmount(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned.slice(0, 6);
  return `${parts[0].slice(0, 6)}.${parts[1].slice(0, 2)}`;
}

function loadSavedCashtag(): string {
  try {
    const raw = window.localStorage.getItem(CASHTAG_STORAGE_KEY);
    return raw ? sanitizeCashtag(raw) : '';
  } catch {
    return '';
  }
}

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
}

interface WalletViewProps {
  spendableEnergy: number;
  forgeEnergy: number;
  lifetimeEnergy: number;
  lifetimeTaps: number;
  mintedCoins: MintReceipt[];
  onInspectContract: (receipt: MintReceipt) => void;
  onBackToArena: () => void;
}

const CHAIN_NAMES: Record<string, { name: string; symbol: string }> = {
  '0x1': { name: 'Ethereum Mainnet', symbol: 'ETH' },
  '0xaa36a7': { name: 'Sepolia Testnet', symbol: 'ETH' },
  '0x2105': { name: 'Base Mainnet', symbol: 'ETH' },
  '0x14a34': { name: 'Base Sepolia', symbol: 'ETH' },
  '0x89': { name: 'Polygon PoS', symbol: 'POL' },
  '0xa4b1': { name: 'Arbitrum One', symbol: 'ETH' },
  '0xa': { name: 'OP Mainnet', symbol: 'ETH' },
};

function formatWeiToEther(hexWei: string): string {
  try {
    const wei = BigInt(hexWei);
    const divisor = BigInt(10 ** 18);
    const whole = wei / divisor;
    const remainder = wei % divisor;
    const frac = remainder.toString().padStart(18, '0').slice(0, 4);
    return `${whole.toString()}.${frac}`;
  } catch {
    return '0.0000';
  }
}

function getEthereumProvider(): EthereumProvider | null {
  if (typeof window === 'undefined') return null;
  const eth = (window as unknown as { ethereum?: EthereumProvider }).ethereum;
  return eth && typeof eth.request === 'function' ? eth : null;
}

export function WalletView({
  spendableEnergy,
  forgeEnergy,
  lifetimeEnergy,
  lifetimeTaps,
  mintedCoins,
  onInspectContract,
  onBackToArena,
}: WalletViewProps) {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [chainIdHex, setChainIdHex] = useState<string | null>(null);
  const [balanceFormatted, setBalanceFormatted] = useState<string | null>(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [cashtag, setCashtag] = useState<string>(() => loadSavedCashtag());
  const [swapAmount, setSwapAmount] = useState<string>('5');
  const [copiedCashLink, setCopiedCashLink] = useState(false);

  const hasProvider = Boolean(getEthereumProvider());

  const fetchAccountDetails = useCallback(async (address: string) => {
    const provider = getEthereumProvider();
    if (!provider) return;
    try {
      const [chainRes, balanceRes] = await Promise.all([
        provider.request({ method: 'eth_chainId' }),
        provider.request({ method: 'eth_getBalance', params: [address, 'latest'] }),
      ]);
      if (typeof chainRes === 'string') {
        setChainIdHex(chainRes.toLowerCase());
      }
      if (typeof balanceRes === 'string') {
        setBalanceFormatted(formatWeiToEther(balanceRes));
      }
    } catch (err) {
      setWalletError(
        err instanceof Error ? err.message : 'Unable to read wallet network state.'
      );
    }
  }, []);

  useEffect(() => {
    const provider = getEthereumProvider();
    if (!provider) return;

    let mounted = true;
    provider
      .request({ method: 'eth_accounts' })
      .then((res) => {
        if (!mounted) return;
        const accounts = Array.isArray(res) ? (res as string[]) : [];
        if (accounts[0]) {
          setWalletAddress(accounts[0]);
          void fetchAccountDetails(accounts[0]);
        }
      })
      .catch(() => {});

    const handleAccountsChanged = (args: unknown) => {
      const accounts = Array.isArray(args) ? (args as string[]) : [];
      if (accounts[0]) {
        setWalletAddress(accounts[0]);
        void fetchAccountDetails(accounts[0]);
      } else {
        setWalletAddress(null);
        setBalanceFormatted(null);
      }
    };

    const handleChainChanged = (nextChain: unknown) => {
      if (typeof nextChain === 'string') {
        setChainIdHex(nextChain.toLowerCase());
      }
      if (walletAddress) {
        void fetchAccountDetails(walletAddress);
      }
    };

    provider.on?.('accountsChanged', handleAccountsChanged);
    provider.on?.('chainChanged', handleChainChanged);

    return () => {
      mounted = false;
      provider.removeListener?.('accountsChanged', handleAccountsChanged);
      provider.removeListener?.('chainChanged', handleChainChanged);
    };
  }, [fetchAccountDetails, walletAddress]);

  const handleConnectWallet = async () => {
    const provider = getEthereumProvider();
    if (!provider) {
      setWalletError(
        'No browser Web3 wallet detected. Install MetaMask or open this app in a wallet-enabled browser.'
      );
      return;
    }

    setWalletLoading(true);
    setWalletError(null);
    try {
      const res = await provider.request({ method: 'eth_requestAccounts' });
      const accounts = Array.isArray(res) ? (res as string[]) : [];
      if (accounts[0]) {
        setWalletAddress(accounts[0]);
        await fetchAccountDetails(accounts[0]);
      }
    } catch (err) {
      setWalletError(
        err instanceof Error ? err.message : 'Wallet connection was rejected.'
      );
    } finally {
      setWalletLoading(false);
    }
  };

  const handleDisconnectWallet = () => {
    setWalletAddress(null);
    setChainIdHex(null);
    setBalanceFormatted(null);
    setWalletError(null);
  };

  const handleCopyAddress = async () => {
    if (!walletAddress) return;
    try {
      await navigator.clipboard.writeText(walletAddress);
      setCopiedAddress(true);
      window.setTimeout(() => setCopiedAddress(false), 2000);
    } catch {
      setCopiedAddress(false);
    }
  };

  const handleCopyHash = async (hash: string) => {
    try {
      await navigator.clipboard.writeText(hash);
      setCopiedHash(hash);
      window.setTimeout(() => setCopiedHash(null), 2000);
    } catch {
      setCopiedHash(null);
    }
  };

  const handleCashtagChange = (value: string) => {
    const clean = sanitizeCashtag(value);
    setCashtag(clean);
    try {
      if (clean) {
        window.localStorage.setItem(CASHTAG_STORAGE_KEY, clean);
      } else {
        window.localStorage.removeItem(CASHTAG_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const parsedAmount = Number(swapAmount);
  const meetsMinimum = Number.isFinite(parsedAmount) && parsedAmount >= MIN_BUY_USD;
  const formattedAmount = meetsMinimum
    ? Number.isInteger(parsedAmount)
      ? String(parsedAmount)
      : parsedAmount.toFixed(2)
    : '';
  const cashAppUrl =
    cashtag && meetsMinimum
      ? `https://cash.app/$${cashtag}/${formattedAmount}`
      : 'https://cash.app';

  const handleCopyCashAppLink = async () => {
    if (!cashtag || !meetsMinimum) return;
    try {
      await navigator.clipboard.writeText(cashAppUrl);
      setCopiedCashLink(true);
      window.setTimeout(() => setCopiedCashLink(false), 2000);
    } catch {
      setCopiedCashLink(false);
    }
  };

  const chainInfo = chainIdHex
    ? CHAIN_NAMES[chainIdHex] ?? { name: `Chain ${parseInt(chainIdHex, 16)}`, symbol: 'ETH' }
    : null;
  const activeChargePct = Math.min(100, (forgeEnergy / TARGET_FORGE_ENERGY) * 100).toFixed(2);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 py-8 lg:py-10 space-y-6">
      <div className="bg-[#131C26] border border-slate-800/90 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <Wallet className="w-5 h-5 text-amber-400 shrink-0" />
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100">
                Coin Vault & Web3 Wallet
              </h1>
            </div>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl leading-relaxed">
              Inspect your in-game ClickBank Energy balance, every 1-of-1 Genesis Coin forged in
              this browser, and optionally connect an EVM browser wallet for on-chain deployments.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToArena}
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-700 text-sm font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Back to Forge
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-[#0B1117]/80 border border-slate-800">
          <div>
            <span className="block text-xs text-slate-400">Spendable Energy</span>
            <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-amber-400">
              {Math.floor(spendableEnergy).toLocaleString()} CBE
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Current Forge Charge</span>
            <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-slate-100">
              {activeChargePct}%
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Forged Coins in Vault</span>
            <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-emerald-400">
              {mintedCoins.length.toLocaleString()} Coins
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Lifetime Taps · Energy</span>
            <span className="mt-1 block font-mono tabular-nums text-lg font-semibold text-slate-100">
              {lifetimeTaps.toLocaleString()} · {Math.floor(lifetimeEnergy).toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-[#131C26] border border-slate-800/90 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <h2 className="font-display text-lg font-bold text-slate-100">
              EVM Browser Wallet (MetaMask / EIP-1193)
            </h2>
          </div>

          {!walletAddress ? (
            <button
              type="button"
              disabled={walletLoading}
              onClick={handleConnectWallet}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              {walletLoading ? 'Connecting...' : 'Connect Browser Wallet'}
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void fetchAccountDetails(walletAddress)}
                className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={handleDisconnectWallet}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Disconnect
              </button>
            </div>
          )}
        </div>

        {walletError && (
          <div className="p-4 rounded-xl bg-red-950/30 border border-red-500/40 text-xs sm:text-sm text-red-200">
            {walletError}
          </div>
        )}

        {walletAddress ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-[#0B1117]/85 border border-slate-800">
            <div>
              <span className="block text-xs text-slate-400">Connected Address</span>
              <div className="mt-1 flex items-center gap-2">
                <code className="font-mono text-sm text-slate-100">
                  {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
                </code>
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  aria-label="Copy wallet address"
                  className="p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
                >
                  {copiedAddress ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs text-slate-400">Active Network</span>
              <span className="mt-1 block text-sm font-semibold text-slate-100">
                {chainInfo ? chainInfo.name : 'Detecting network...'}
              </span>
            </div>

            <div>
              <span className="block text-xs text-slate-400">Native Gas Balance</span>
              <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-emerald-400">
                {balanceFormatted !== null
                  ? `${balanceFormatted} ${chainInfo?.symbol ?? 'ETH'}`
                  : 'Loading...'}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {hasProvider
              ? 'Click "Connect Browser Wallet" to view your public EVM address, active network, and native gas balance before deploying a 1-of-1 ERC-20 coin from the Contract Kit.'
              : 'No injected browser wallet (such as MetaMask or Coinbase Wallet) was detected in this browser tab. Your in-game Coin Vault below still works normally without a Web3 extension.'}
          </p>
        )}
      </div>

      <div className="bg-[#131C26] border border-slate-800/90 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <ArrowRightLeft className="w-5 h-5 text-emerald-400 shrink-0" />
              <h2 className="font-display text-lg font-bold text-slate-100">
                Buy & Cash App Quick-Swap ($5 Minimum)
              </h2>
            </div>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
              Enter your Cash App <code className="font-mono text-slate-200">$cashtag</code> and a
              minimum <span className="font-mono text-slate-200">$5.00</span> USD amount to launch a
              direct <code className="font-mono text-slate-200">cash.app</code> buy and quick-swap
              transfer link.
            </p>
          </div>

          {cashtag && meetsMinimum ? (
            <a
              href={cashAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              <span>Buy · ${formattedAmount}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-slate-800 text-slate-400 border border-slate-700 text-xs font-semibold cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <span>Buy · ${MIN_BUY_USD}.00 Min</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end p-4 rounded-xl bg-[#0B1117]/85 border border-slate-800">
          <div className="md:col-span-5">
            <label
              htmlFor="cashapp-tag-input"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Cash App $Cashtag
            </label>
            <div className="flex items-center rounded-lg bg-[#131C26] border border-slate-700 focus-within:border-emerald-400">
              <span className="pl-3 text-sm font-mono text-emerald-400 select-none">$</span>
              <input
                id="cashapp-tag-input"
                type="text"
                value={cashtag}
                onChange={(e) => handleCashtagChange(e.target.value)}
                placeholder="YourCashtag"
                maxLength={20}
                className="w-full min-h-[40px] px-2 py-2 bg-transparent text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="cashapp-amount-input"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              USD Amount ($5 Min)
            </label>
            <div
              className={`flex items-center rounded-lg bg-[#131C26] border ${
                !meetsMinimum ? 'border-amber-500/70' : 'border-slate-700 focus-within:border-emerald-400'
              }`}
            >
              <span className="pl-3 text-sm font-mono text-slate-400 select-none">$</span>
              <input
                id="cashapp-amount-input"
                type="text"
                inputMode="decimal"
                value={swapAmount}
                onChange={(e) => setSwapAmount(sanitizeUsdAmount(e.target.value))}
                placeholder="5"
                className="w-full min-h-[40px] px-2 py-2 bg-transparent text-sm font-mono tabular-nums text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-4 flex flex-wrap items-center gap-2">
            {['5', '10', '25', '50'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSwapAmount(preset)}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-mono tabular-nums font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  swapAmount === preset
                    ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
                    : 'bg-[#131C26] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                ${preset}
              </button>
            ))}
          </div>
        </div>

        {!meetsMinimum && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200">
            <span>Minimum buy amount is $5.00 USD.</span>
            <button
              type="button"
              onClick={() => setSwapAmount('5')}
              className="font-mono font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
            >
              Set $5 Minimum
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <code className="font-mono text-xs text-slate-300 break-all">
            {cashtag && meetsMinimum
              ? cashAppUrl
              : 'Enter a $cashtag and at least $5.00 above to enable your Cash App Buy link.'}
          </code>

          {cashtag && meetsMinimum && (
            <button
              type="button"
              onClick={() => void handleCopyCashAppLink()}
              className="inline-flex items-center gap-2 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedCashLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="bg-[#131C26] border border-slate-800/90 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-baseline justify-between gap-4 border-b border-slate-800 pb-4">
          <h2 className="font-display text-lg font-bold text-slate-100">
            Forged Genesis Coin Vault
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {mintedCoins.length} Total Minted
          </span>
        </div>

        {mintedCoins.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-slate-300">
              Your Coin Vault is empty. Reach 100% energy charge in the Forge Arena to mint your
              first 1-of-1 Genesis Coin.
            </p>
            <button
              type="button"
              onClick={onBackToArena}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
            >
              Go to Forge Arena
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {mintedCoins.map((coin) => (
              <div
                key={coin.hash}
                className="p-5 rounded-xl bg-[#0B1117]/85 border border-slate-800 flex flex-col justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <CoinArtwork
                    alloy={coin.alloy}
                    symbol={coin.symbol}
                    sizeClass="w-16 h-16 shrink-0"
                  />
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base text-slate-100 truncate">
                      {coin.coinName} ({coin.symbol})
                    </h3>
                    <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                      1.000000 Coin · {ALLOY_DETAILS[coin.alloy].label}
                    </p>
                    <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                      {coin.totalTaps.toLocaleString()} taps · {coin.elapsedSeconds}s ·{' '}
                      {new Date(coin.completedAtIso).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800/90">
                  <button
                    type="button"
                    onClick={() => handleCopyHash(coin.hash)}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-slate-200 cursor-pointer truncate"
                  >
                    {copiedHash === coin.hash ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">
                      {copiedHash === coin.hash
                        ? 'Copied Hash'
                        : `${coin.hash.slice(0, 12)}...${coin.hash.slice(-8)}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onInspectContract(coin)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#131C26] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Open ERC-20 Kit
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
