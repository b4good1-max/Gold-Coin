import { CoinConfig } from '../types/game';

export async function computeMintReceiptHash(
  config: CoinConfig,
  totalTaps: number,
  elapsedSeconds: number,
  completedAtIso: string
): Promise<string> {
  const payload = `${config.name}|${config.symbol}|${config.alloy}|taps:${totalTaps}|sec:${elapsedSeconds}|${completedAtIso}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(payload);
    const buffer = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let fallback = 0;
  for (let i = 0; i < payload.length; i += 1) {
    fallback = (fallback * 31 + payload.charCodeAt(i)) >>> 0;
  }
  return fallback.toString(16).padStart(64, '0');
}

function sanitizeSolidityString(value: string, fallback: string): string {
  const cleaned = value.replace(/["\\]/g, '').trim();
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeContractIdentifier(symbol: string): string {
  const alphaOnly = symbol.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (!alphaOnly || /^[0-9]/.test(alphaOnly)) {
    return 'GenesisCoin';
  }
  return `${alphaOnly}GenesisCoin`;
}

export function generateSolidityContract(config: CoinConfig, mintHash?: string): string {
  const safeName = sanitizeSolidityString(config.name, 'ClickBank Genesis Coin');
  const safeSymbol = sanitizeSolidityString(config.symbol.toUpperCase(), 'CBK1');
  const contractName = sanitizeContractIdentifier(safeSymbol);
  const receiptComment = mintHash ? `// In-Game Forge Receipt SHA-256: ${mintHash}` : '// Forge 1.000000 Coin in the arena to stamp your receipt hash';

  return `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

${receiptComment}
// Indivisible 1-of-1 ERC-20 Token (decimals = 0, fixed supply = 1)
contract ${contractName} {
    string public constant name = "${safeName}";
    string public constant symbol = "${safeSymbol}";
    uint8 public constant decimals = 0;
    uint256 public constant totalSupply = 1;

    address public immutable minter;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    constructor() {
        minter = msg.sender;
        balanceOf[msg.sender] = totalSupply;
        emit Transfer(address(0), msg.sender, totalSupply);
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        require(to != address(0), "Invalid recipient");
        require(balanceOf[msg.sender] >= amount, "Insufficient balance");
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        emit Transfer(msg.sender, to, amount);
        return true;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        require(to != address(0), "Invalid recipient");
        require(balanceOf[from] >= amount, "Insufficient balance");
        require(allowance[from][msg.sender] >= amount, "Allowance exceeded");
        allowance[from][msg.sender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        emit Transfer(from, to, amount);
        return true;
    }
}
`;
}
