import { Check, Copy, Download } from 'lucide-react';
import { useState } from 'react';
import { CoinConfig, MintReceipt } from '../types/game';
import { generateSolidityContract } from '../utils/cryptoBlueprint';

interface ContractKitViewProps {
  coinConfig: CoinConfig;
  receipt: MintReceipt | null;
  onBackToArena: () => void;
}

export function ContractKitView({
  coinConfig,
  receipt,
  onBackToArena,
}: ContractKitViewProps) {
  const [copied, setCopied] = useState(false);

  const soliditySource = generateSolidityContract(coinConfig, receipt?.hash);
  const symbolFile = (coinConfig.symbol || 'CBK1').toUpperCase();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(soliditySource);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([soliditySource], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${symbolFile}GenesisCoin.sol`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-8 py-8 lg:py-12 space-y-6">
      <div className="bg-[#131C26] border border-slate-800/90 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100">
              1-of-1 ERC-20 Smart Contract Kit
            </h1>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl leading-relaxed">
              ClickBank is a digital commerce and affiliate platform, not a cryptocurrency network,
              and tapping a browser screen cannot mint on-chain coins by itself. To create an actual
              blockchain token with a fixed supply of 1, deploy the Solidity contract below to an
              EVM network such as Ethereum Sepolia, Base, or Polygon.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToArena}
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-700 text-sm font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Back to Forge
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-[#0B1117]/80 border border-slate-800 text-sm">
          <div>
            <span className="block text-xs text-slate-400">Token Name & Symbol</span>
            <span className="mt-1 block font-semibold text-slate-100">
              {coinConfig.name.trim() || 'ClickBank Genesis'} ({symbolFile})
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Fixed Supply & Decimals</span>
            <span className="mt-1 block font-mono tabular-nums text-slate-100">
              1 Coin · 0 Decimals
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Game Forge Status</span>
            <span className="mt-1 block font-semibold text-amber-400">
              {receipt ? 'Minted & Hash Stamped' : 'Preview Mode (Mint in Arena to Stamp)'}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-mono text-slate-400">
            {symbolFile}GenesisCoin.sol · Solidity ^0.8.20
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#0B1117] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-300" />}
              <span>{copied ? 'Copied' : 'Copy Solidity'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Download .sol</span>
            </button>
          </div>
        </div>

        <pre className="mt-3 p-4 rounded-xl bg-[#0B1117] border border-slate-800 overflow-x-auto text-xs font-mono text-slate-200 leading-relaxed">
          <code>{soliditySource}</code>
        </pre>

        <div className="mt-6 pt-6 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-300">
          <div>
            <h2 className="font-display font-semibold text-slate-100 mb-2">
              01. Deploy on a Free Testnet First
            </h2>
            <p className="leading-relaxed text-slate-400">
              Open Remix IDE (remix.ethereum.org), create a file named{' '}
              <span className="font-mono text-slate-200">{symbolFile}GenesisCoin.sol</span>, paste
              this code, and compile with Solidity 0.8.20+. Connect MetaMask on Sepolia testnet
              using free test ETH before ever spending real gas.
            </p>
          </div>
          <div>
            <h2 className="font-display font-semibold text-slate-100 mb-2">
              02. Exact 1-Coin Supply Guarantee
            </h2>
            <p className="leading-relaxed text-slate-400">
              The contract sets <span className="font-mono text-slate-200">decimals = 0</span> and{' '}
              <span className="font-mono text-slate-200">totalSupply = 1</span>, assigning the
              sole coin to your deploying wallet address in the constructor with no further mint
              function.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
