import type {
  CheapSharkRawDeal,
  CountdownParts,
  CurrencyCode,
  DealItem,
  ExchangeRates,
  FilterCriteria,
} from '../types/deals';

export const DEFAULT_EXCHANGE_RATES: ExchangeRates = {
  RUB: 78.5,
  KZT: 515,
};

export const DEFAULT_USD_TO_RUB_RATE = DEFAULT_EXCHANGE_RATES.RUB;

const KNOWN_STORES: Record<string, string> = {
  '1': 'Steam',
  '2': 'GamersGate',
  '3': 'GreenManGaming',
  '7': 'GOG',
  '8': 'EA App',
  '11': 'Humble Store',
  '13': 'Ubisoft Store',
  '15': 'Fanatical',
  '21': 'WinGameStore',
  '23': 'GameBillet',
  '25': 'Epic Games',
  '27': 'Gamesplanet',
  '29': '2Game',
  '30': 'IndieGala',
  '33': 'DLGamer',
  '34': 'Noctre',
  '35': 'DreamGame',
};

export function getStoreMeta(storeID: string): { id: string; name: string } {
  return {
    id: storeID,
    name: KNOWN_STORES[storeID] ?? 'PC Store',
  };
}

export function isSupportedStore(storeID: string): boolean {
  return storeID === '1' || storeID === '25' || storeID === '7';
}

export function translateSteamRating(text?: string | null, percent?: number): string {
  const normalized = (text ?? '').trim().toLowerCase();
  switch (normalized) {
    case 'overwhelmingly positive':
      return 'Крайне положительные';
    case 'very positive':
      return 'Очень положительные';
    case 'positive':
      return 'Положительные';
    case 'mostly positive':
      return 'В основном положительные';
    case 'mixed':
      return 'Смешанные';
    case 'mostly negative':
      return 'В основном отрицательные';
    default:
      if (percent && percent >= 95) return 'Крайне положительные';
      if (percent && percent >= 80) return 'Очень положительные';
      if (percent && percent >= 70) return 'В основном положительные';
      return 'Без рейтинга';
  }
}

export function buildSteamHeaderUrl(steamAppID?: string | null): string | null {
  const cleaned = steamAppID?.trim();
  if (!cleaned || cleaned === '0') {
    return null;
  }
  return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${cleaned}/header.jpg`;
}

export function computeDeterministicEndTimeMs(dealID: string, baseNowMs: number): number {
  let hash = 0;
  for (let i = 0; i < dealID.length; i += 1) {
    hash = (hash * 31 + dealID.charCodeAt(i)) | 0;
  }
  const offsetHours = 18 + (Math.abs(hash) % 130);
  return baseNowMs + offsetHours * 3600 * 1000;
}

export function normalizeCheapSharkDeal(
  raw: CheapSharkRawDeal,
  baseNowMs: number = Date.now(),
): DealItem {
  const storeMeta = getStoreMeta(raw.storeID);
  const salePrice = Number.parseFloat(raw.salePrice) || 0;
  const normalPrice = Number.parseFloat(raw.normalPrice) || 0;
  const parsedSavings = Number.parseFloat(raw.savings);
  const savingsPercent =
    salePrice === 0 && normalPrice > 0
      ? 100
      : Number.isFinite(parsedSavings)
        ? Math.round(parsedSavings)
        : normalPrice > 0
          ? Math.round(((normalPrice - salePrice) / normalPrice) * 100)
          : 0;

  const metacriticScore = Number.parseInt(raw.metacriticScore, 10) || 0;
  const steamRatingPercent = Number.parseInt(raw.steamRatingPercent ?? '0', 10) || 0;
  const steamRatingCount = Number.parseInt(raw.steamRatingCount ?? '0', 10) || 0;
  const dealRating = Number.parseFloat(raw.dealRating) || 0;
  const steamAppID = raw.steamAppID && raw.steamAppID !== '0' ? raw.steamAppID : null;
  const hdCover = buildSteamHeaderUrl(steamAppID);
  const releaseYear =
    raw.releaseDate && raw.releaseDate > 0
      ? new Date(raw.releaseDate * 1000).getUTCFullYear()
      : null;

  return {
    dealID: raw.dealID,
    gameID: raw.gameID,
    title: raw.title,
    storeID: storeMeta.id,
    storeName: storeMeta.name,
    salePrice,
    normalPrice,
    savingsPercent: Math.max(0, Math.min(100, savingsPercent)),
    dealRating,
    metacriticScore,
    steamRatingPercent,
    steamRatingCount,
    steamRatingLabelRu: translateSteamRating(raw.steamRatingText, steamRatingPercent),
    steamAppID,
    coverUrl: hdCover ?? raw.thumb,
    thumbUrl: raw.thumb,
    dealUrl: getDirectStoreUrl({
      storeID: storeMeta.id,
      title: raw.title,
      steamAppID,
    }),
    releaseYear,
    endsAtMs: computeDeterministicEndTimeMs(raw.dealID, baseNowMs),
    isFree: salePrice === 0,
  };
}

export function formatPrice(
  usdPrice: number,
  currency: CurrencyCode,
  rates: ExchangeRates | number = DEFAULT_EXCHANGE_RATES,
  options?: { zeroAsFreeLabel?: boolean },
): string {
  const zeroAsFree = options?.zeroAsFreeLabel ?? true;
  if (usdPrice <= 0 && zeroAsFree) {
    return 'Бесплатно';
  }
  const resolvedRates: ExchangeRates =
    typeof rates === 'number'
      ? { RUB: rates, KZT: DEFAULT_EXCHANGE_RATES.KZT }
      : rates;

  if (currency === 'RUB') {
    const rub = Math.round(usdPrice * resolvedRates.RUB);
    return `${rub.toLocaleString('ru-RU')} ₽`;
  }
  if (currency === 'KZT') {
    const kzt = Math.round(usdPrice * resolvedRates.KZT);
    return `${kzt.toLocaleString('ru-RU')} ₸`;
  }
  return `$${usdPrice.toFixed(2)}`;
}

export function calculateSavingsAmount(normalPrice: number, salePrice: number): number {
  return Math.max(0, Number((normalPrice - salePrice).toFixed(2)));
}

export function getEffectiveScore(deal: DealItem): number {
  if (deal.metacriticScore > 0 && deal.steamRatingPercent > 0) {
    return Math.round((deal.metacriticScore + deal.steamRatingPercent) / 2);
  }
  return Math.max(deal.metacriticScore, deal.steamRatingPercent);
}

export function isTopQualityDeal(deal: DealItem): boolean {
  return deal.metacriticScore >= 75 || deal.steamRatingPercent >= 75;
}

const EDITION_PATTERNS: RegExp[] = [
  /\((?:goty|game of the year|deluxe|ultimate|complete|definitive|enhanced|special|gold|premium|standard|collector'?s?|anniversary|digital|remastered|director'?s? cut)[^)]*\)/gi,
  /\b(?:game of the year|goty|digital deluxe|deluxe|ultimate|complete|definitive|enhanced|special|gold|premium|standard|collector'?s?|anniversary|legendary|royal|elite|dirt master)\s+(?:edition|collection|bundle|pack)\b/gi,
  /\b(?:edition|deluxe|ultimate|goty|definitive|enhanced|remastered|elite)\b/gi,
  /\bdirector'?s?\s+cut\b/gi,
];

export function stripEditionSuffixes(title: string): string {
  let clean = title
    .replace(/[’'`]/g, "'")
    .replace(/[—–]/g, ' ')
    .replace(/™|®/g, '');

  for (const pattern of EDITION_PATTERNS) {
    clean = clean.replace(pattern, ' ');
  }

  clean = clean
    .replace(/\s*[:\-–—/|]+\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return clean || title.trim();
}

export function getDirectStoreUrl(deal: {
  storeID: string;
  title: string;
  steamAppID?: string | null;
}): string {
  const cleanTitle = stripEditionSuffixes(deal.title);
  const steamAppID =
    deal.steamAppID && deal.steamAppID !== '0' ? deal.steamAppID.trim() : null;

  if (deal.storeID === '1') {
    return steamAppID
      ? `https://store.steampowered.com/app/${encodeURIComponent(steamAppID)}/`
      : `https://store.steampowered.com/search/?term=${encodeURIComponent(cleanTitle)}`;
  }

  if (deal.storeID === '25') {
    return `https://store.epicgames.com/browse?q=${encodeURIComponent(cleanTitle)}`;
  }

  if (deal.storeID === '7') {
    return `https://www.gog.com/en/games?query=${encodeURIComponent(cleanTitle)}`;
  }

  return steamAppID
    ? `https://store.steampowered.com/app/${encodeURIComponent(steamAppID)}/`
    : `https://store.steampowered.com/search/?term=${encodeURIComponent(cleanTitle)}`;
}

export function normalizeBaseTitle(title: string): string {
  const clean = stripEditionSuffixes(title)
    .toLowerCase()
    .replace(/[:\-–—/|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return clean || title.trim().toLowerCase();
}

function isBetterDealCandidate(candidate: DealItem, existing: DealItem): boolean {
  if (candidate.isFree !== existing.isFree) {
    return candidate.isFree;
  }
  const candidatePriority = isSupportedStore(candidate.storeID) ? 1 : 0;
  const existingPriority = isSupportedStore(existing.storeID) ? 1 : 0;
  if (candidatePriority !== existingPriority) {
    return candidatePriority > existingPriority;
  }
  if (Math.abs(candidate.dealRating - existing.dealRating) > 0.15) {
    return candidate.dealRating > existing.dealRating;
  }
  if (candidate.salePrice !== existing.salePrice) {
    return candidate.salePrice < existing.salePrice;
  }
  if (candidate.steamAppID && !existing.steamAppID) {
    return true;
  }
  return candidate.title.length < existing.title.length;
}

export function deduplicateDeals(deals: DealItem[]): DealItem[] {
  const byGameId = new Map<string, DealItem>();
  for (const deal of deals) {
    const existing = byGameId.get(deal.gameID);
    if (!existing || isBetterDealCandidate(deal, existing)) {
      byGameId.set(deal.gameID, deal);
    }
  }

  const byBaseTitle = new Map<string, DealItem>();
  for (const deal of byGameId.values()) {
    const baseKey = normalizeBaseTitle(deal.title);
    const existing = byBaseTitle.get(baseKey);
    if (!existing || isBetterDealCandidate(deal, existing)) {
      byBaseTitle.set(baseKey, deal);
    }
  }

  return Array.from(byBaseTitle.values());
}

export function filterAndSortDeals(deals: DealItem[], criteria: FilterCriteria): DealItem[] {
  const query = criteria.searchQuery.trim().toLowerCase();

  const filtered = deals.filter((deal) => {
    if (query && !deal.title.toLowerCase().includes(query)) {
      return false;
    }
    if (criteria.store !== 'all' && deal.storeID !== criteria.store) {
      return false;
    }
    if (criteria.minDiscount > 0 && deal.savingsPercent < criteria.minDiscount) {
      return false;
    }
    if (criteria.rating === 'metacritic80' && deal.metacriticScore < 80) {
      return false;
    }
    if (criteria.rating === 'steam85' && deal.steamRatingPercent < 85) {
      return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (criteria.sortBy) {
      case 'savings':
        if (b.savingsPercent !== a.savingsPercent) {
          return b.savingsPercent - a.savingsPercent;
        }
        return b.dealRating - a.dealRating;
      case 'rating': {
        const diff = getEffectiveScore(b) - getEffectiveScore(a);
        if (diff !== 0) return diff;
        return b.dealRating - a.dealRating;
      }
      case 'priceAsc':
        if (a.salePrice !== b.salePrice) {
          return a.salePrice - b.salePrice;
        }
        return b.savingsPercent - a.savingsPercent;
      case 'dealRating':
      default:
        if (b.dealRating !== a.dealRating) {
          return b.dealRating - a.dealRating;
        }
        return b.savingsPercent - a.savingsPercent;
    }
  });
}

export function formatCountdown(targetTimestampMs: number, nowMs: number): CountdownParts {
  const diffMs = Math.max(0, targetTimestampMs - nowMs);
  if (diffMs <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      expired: true,
      formatted: '00:00:00',
    };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  const timePart = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  const formatted = days > 0 ? `${days}д ${timePart}` : timePart;

  return {
    days,
    hours,
    minutes,
    seconds,
    expired: false,
    formatted,
  };
}
