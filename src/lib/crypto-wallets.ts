/** Supported stablecoin networks, as listed in Flutterwave's stablecoin docs. */
export const WALLET_NETWORKS: Record<string, string[]> = {
    Solana: ["USDT", "USDC"],
    Ethereum: ["USDT", "USDC", "RLUSD"],
    Base: ["USDC"],
    Polygon: ["USDT", "USDC"],
  };
  
  export const MANUAL_METHODS = ["Bank transfer", "USDC", "USDT", "RLUSD", "Other"] as const;
  
  export type Wallet = { currency: string; network: string; address: string };
  
  const EVM = new Set(["Ethereum", "Base", "Polygon"]);
  const EVM_RE = /^0x[a-fA-F0-9]{40}$/;
  const SOL_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  
  /** One wallet per line: CURRENCY | Network | address */
  export function parseWallets(text: string | null | undefined) {
    const wallets: Wallet[] = [];
    const errors: string[] = [];
    const lines = (text ?? "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  
    lines.forEach((line, i) => {
      const n = i + 1;
      const parts = line.split("|").map((p) => p.trim());
      if (parts.length !== 3) {
        errors.push(`Line ${n}: use the format CURRENCY | Network | address.`);
        return;
      }
      const currency = parts[0].toUpperCase();
      const network = Object.keys(WALLET_NETWORKS).find((k) => k.toLowerCase() === parts[1].toLowerCase());
      const address = parts[2];
  
      if (!network) {
        errors.push(`Line ${n}: network must be one of ${Object.keys(WALLET_NETWORKS).join(", ")}.`);
        return;
      }
      if (!WALLET_NETWORKS[network].includes(currency)) {
        errors.push(`Line ${n}: ${network} supports ${WALLET_NETWORKS[network].join(", ")}.`);
        return;
      }
      const valid = EVM.has(network) ? EVM_RE.test(address) : SOL_RE.test(address);
      if (!valid) {
        errors.push(`Line ${n}: the ${network} address doesn't look valid. Check it character by character.`);
        return;
      }
      wallets.push({ currency, network, address });
    });
  
    if (wallets.length > 8) errors.push("Add at most 8 wallets.");
    return { wallets, errors };
  }