import Constants from "expo-constants";

export type MetalSymbol = "gold" | "silver" | "platinum" | "palladium";

export type MetalPrice = {
  symbol: MetalSymbol;
  currency: string;
  pricePerOunce: number;
  karat24PricePerGram?: number;
  timestampIso: string;
  previousOpen?: number;
  previousClose?: number;
  marketOpenIso?: string;
  marketCloseIso?: string;
};

type ApiResponse = {
  meta?: unknown;
  data: Record<
    string,
    {
      currency: string;
      price: number;
      previous_open?: number;
      previous_close?: number;
      market_open_iso?: string;
      market_close_iso?: string;
      timestamp: string | number;
    }
  >;
};

const OZ_TO_GRAM = 31.1034768;

function toKarat24PerGram(pricePerOunce: number): number {
  return pricePerOunce / OZ_TO_GRAM;
}

function getApiKey(): string | undefined {
  // Prefer public env for web/native, fallback to app.json extra
  const envKey =
    process.env.EXPO_PUBLIC_GOLD_API_KEY ||
    process.env.GOLD_API_KEY ||
    process.env.REACT_APP_GOLD_API_KEY;
  if (envKey) return envKey;
  const extra =
    (Constants?.expoConfig as any)?.extra ??
    (Constants?.manifest as any)?.extra;
  return extra?.GOLD_API_KEY;
}

export function isLivePricingEnabled(): boolean {
  return Boolean(getApiKey());
}

function nowIso(): string {
  return new Date().toISOString();
}

const MOCK_BASE: Record<MetalSymbol, number> = {
  gold: 2450,
  silver: 29.4,
  platinum: 1040,
  palladium: 980,
};

function buildMock(symbols: MetalSymbol[]): MetalPrice[] {
  return symbols.map((s) => {
    const base = MOCK_BASE[s];
    const jitter = 1 + Math.sin(Date.now() / 3.6e6 + base) * 0.01;
    const p = +(base * jitter).toFixed(2);
    const prevOpen = +(p * 0.995).toFixed(2);
    const prevClose = +(p * 1.002).toFixed(2);
    return {
      symbol: s,
      currency: "USD",
      pricePerOunce: p,
      karat24PricePerGram: +toKarat24PerGram(p).toFixed(2),
      timestampIso: nowIso(),
      previousOpen: prevOpen,
      previousClose: prevClose,
      marketOpenIso: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
      marketCloseIso: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    };
  });
}

export async function fetchMetalPrices(
  symbols: MetalSymbol[],
  currency: string = "USD"
): Promise<MetalPrice[]> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return buildMock(symbols);
  }

  try {
    // Always fetch USD from GoldAPI for reliability, then convert if needed
    const targetCurrency = (currency || "USD").toUpperCase();
    const needFx = targetCurrency !== "USD";
    let usdToTarget = 1;
    if (needFx) {
      try {
        const fxRes = await fetch("https://open.er-api.com/v6/latest/USD");
        if (fxRes.ok) {
          const fxJson: any = await fxRes.json();
          const rate = fxJson?.rates?.[targetCurrency];
          if (typeof rate === "number" && rate > 0) {
            usdToTarget = rate;
          }
        }
      } catch {}
    }

    // We'll call one-by-one to keep interface simple; provider free tiers often rate-limit anyway
    const results: MetalPrice[] = [];
    for (const symbol of symbols) {
      // Common metal codes used by providers
      const code =
        symbol === "gold"
          ? "XAU"
          : symbol === "silver"
          ? "XAG"
          : symbol === "platinum"
          ? "XPT"
          : "XPD";
      const url = `https://www.goldapi.io/api/${code}/USD`;
      const res = await fetch(url, {
        headers: {
          "x-access-token": apiKey,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: any = await res.json();
      const rawPricePerOunce: number =
        json?.price ?? json?.ask ?? json?.rate ?? json?.result ?? 0;
      const rawPreviousOpen: number | undefined =
        json?.open_price ?? json?.open ?? undefined;
      const rawPreviousClose: number | undefined =
        json?.prev_close_price ?? json?.previous_close ?? undefined;
      const ts: string = json?.timestamp
        ? new Date(json.timestamp * 1000).toISOString()
        : nowIso();
      const pricePerOunce = +(rawPricePerOunce * usdToTarget).toFixed(2);
      const previousOpen =
        rawPreviousOpen != null
          ? +(rawPreviousOpen * usdToTarget).toFixed(2)
          : undefined;
      const previousClose =
        rawPreviousClose != null
          ? +(rawPreviousClose * usdToTarget).toFixed(2)
          : undefined;
      results.push({
        symbol,
        currency: needFx ? targetCurrency : json?.currency ?? "USD",
        pricePerOunce,
        karat24PricePerGram: +toKarat24PerGram(pricePerOunce).toFixed(2),
        timestampIso: ts,
        previousOpen,
        previousClose,
        marketOpenIso: json?.market_open ?? undefined,
        marketCloseIso: json?.market_close ?? undefined,
      });
    }
    return results;
  } catch (error) {
    console.warn("Falling back to mock prices due to error:", error);
    return buildMock(symbols);
  }
}

export async function fetchMetalDetail(
  symbol: MetalSymbol,
  currency: string = "USD"
): Promise<MetalPrice> {
  const [price] = await fetchMetalPrices([symbol], currency);
  return price;
}
