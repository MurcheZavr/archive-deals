import { FALLBACK_DEALS } from '../data/fallbackDeals';
import type {
  CheapSharkGameDetailResponse,
  CheapSharkRawDeal,
  DataSourceMode,
  DealEnrichment,
  DealItem,
  ExchangeRates,
  StoreFilter,
  StoreOffer,
  TabId,
} from '../types/deals';
import {
  buildSteamHeaderUrl,
  deduplicateDeals,
  DEFAULT_EXCHANGE_RATES,
  getDirectStoreUrl,
  getStoreMeta,
  isSupportedStore,
  isTopQualityDeal,
  normalizeBaseTitle,
  normalizeCheapSharkDeal,
  translateSteamRating,
} from '../utils/dealsLogic';

const CHEAPSHARK_BASE = 'https://www.cheapshark.com/api/1.0/deals';
const CHEAPSHARK_GAMES_BASE = 'https://www.cheapshark.com/api/1.0/games';
const EXCHANGE_RATES_URL = 'https://open.er-api.com/v6/latest/USD';
const STORE_IDS = '1,25,7';

export interface DealsFetchResult {
  topDeals: DealItem[];
  maxSavingsDeals: DealItem[];
  freeDeals: DealItem[];
  allDeals: DealItem[];
  source: DataSourceMode;
  updatedAtMs: number;
}

// In-memory index of known deals by base title for instant zero-network enrichment & cover matching
const knownDealsPool = new Map<string, DealItem[]>();
const storeCache = new Map<string, { items: DealItem[]; ts: number }>();
const enrichmentCache = new Map<string, DealEnrichment>();
const steamAppIdCache = new Map<string, string | null>();
let rateLimitedUntilMs = 0;

function registerKnownDeals(deals: DealItem[]): void {
  for (const deal of deals) {
    const base = normalizeBaseTitle(deal.title);
    if (deal.steamAppID && base && !steamAppIdCache.has(base)) {
      steamAppIdCache.set(base, deal.steamAppID);
    }
    const list = knownDealsPool.get(base) ?? [];
    if (!list.some((d) => d.dealID === deal.dealID)) {
      list.push(deal);
      knownDealsPool.set(base, list);
    }
  }
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = 7000,
  externalSignal?: AbortSignal,
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });
    if (response.status === 429) {
      rateLimitedUntilMs = Date.now() + 20_000;
      throw new Error('HTTP 429');
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } catch (err) {
    // Network/CORS error on CheapShark 429 often surfaces as TypeError in browser fetch
    if (
      url.startsWith('https://www.cheapshark.com/') &&
      err instanceof TypeError
    ) {
      rateLimitedUntilMs = Date.now() + 15_000;
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function fetchExchangeRates(): Promise<ExchangeRates> {
  try {
    const data = await fetchJsonWithTimeout<{
      result?: string;
      rates?: Record<string, number>;
    }>(EXCHANGE_RATES_URL, 5000);

    const rub = data?.rates?.RUB;
    const kzt = data?.rates?.KZT;

    return {
      RUB:
        typeof rub === 'number' && Number.isFinite(rub) && rub > 0
          ? rub
          : DEFAULT_EXCHANGE_RATES.RUB,
      KZT:
        typeof kzt === 'number' && Number.isFinite(kzt) && kzt > 0
          ? kzt
          : DEFAULT_EXCHANGE_RATES.KZT,
    };
  } catch {
    return { ...DEFAULT_EXCHANGE_RATES };
  }
}

function normalizeSupportedList(
  rawList: CheapSharkRawDeal[] | undefined,
  nowMs: number,
): DealItem[] {
  if (!Array.isArray(rawList)) return [];
  const items = rawList
    .filter((item) => item && isSupportedStore(item.storeID))
    .map((item) => normalizeCheapSharkDeal(item, nowMs));
  registerKnownDeals(items);
  return items;
}

export async function fetchAllDeals(): Promise<DealsFetchResult> {
  const nowMs = Date.now();

  try {
    // Lean 4-request startup batch to stay well under CheapShark rate limits while loading rich data
    const urls = [
      // 0: Top quality games (Metacritic >= 75) sorted by Deal Rating
      `${CHEAPSHARK_BASE}?storeID=${STORE_IDS}&metacritic=75&sortBy=Deal%20Rating&pageSize=60&pageNumber=0&onSale=1`,
      // 1: Max savings across Steam, Epic, GOG
      `${CHEAPSHARK_BASE}?storeID=${STORE_IDS}&sortBy=Savings&pageSize=60&pageNumber=0&onSale=1`,
      // 2: Popular Steam + Epic deals (page 0)
      `${CHEAPSHARK_BASE}?storeID=${STORE_IDS}&sortBy=Deal%20Rating&pageSize=60&pageNumber=0&onSale=1`,
      // 3: Free games ($0)
      `${CHEAPSHARK_BASE}?storeID=${STORE_IDS}&upperPrice=0&pageSize=24`,
    ];

    const results = await Promise.allSettled(
      urls.map((url) => fetchJsonWithTimeout<CheapSharkRawDeal[]>(url)),
    );

    const getList = (idx: number): DealItem[] => {
      const res = results[idx];
      return res && res.status === 'fulfilled'
        ? normalizeSupportedList(res.value, nowMs)
        : [];
    };

    const rawTopQuality = getList(0);
    const rawSavings = getList(1);
    const rawGeneral = getList(2);
    const rawFree = getList(3).filter((d) => d.salePrice === 0);

    const combinedAll = deduplicateDeals([
      ...rawTopQuality,
      ...rawGeneral,
      ...rawSavings,
    ]);

    if (combinedAll.length === 0 && rawFree.length === 0) {
      throw new Error('Empty API response');
    }

    const topDeals = deduplicateDeals([
      ...rawTopQuality,
      ...combinedAll.filter(isTopQualityDeal),
    ]).sort((a, b) => {
      if (b.dealRating !== a.dealRating) return b.dealRating - a.dealRating;
      return b.metacriticScore - a.metacriticScore;
    });

    const maxSavingsDeals = deduplicateDeals([
      ...rawSavings,
      ...combinedAll,
    ]).sort((a, b) => {
      if (b.savingsPercent !== a.savingsPercent) return b.savingsPercent - a.savingsPercent;
      return b.dealRating - a.dealRating;
    });

    const freeDeals = deduplicateDeals(rawFree);

    return {
      topDeals,
      maxSavingsDeals,
      freeDeals,
      allDeals: combinedAll,
      source: 'live',
      updatedAtMs: nowMs,
    };
  } catch {
    const fallbackFree = FALLBACK_DEALS.filter((d) => d.isFree);
    const fallbackPaid = FALLBACK_DEALS.filter((d) => !d.isFree);
    registerKnownDeals(FALLBACK_DEALS);
    const fallbackTop = [...fallbackPaid]
      .filter(isTopQualityDeal)
      .sort((a, b) => b.dealRating - a.dealRating);
    const fallbackSavings = [...fallbackPaid].sort(
      (a, b) => b.savingsPercent - a.savingsPercent,
    );

    return {
      topDeals: fallbackTop,
      maxSavingsDeals: fallbackSavings,
      freeDeals: fallbackFree,
      allDeals: fallbackPaid,
      source: 'cache',
      updatedAtMs: nowMs,
    };
  }
}

export async function fetchStoreDeals(
  store: StoreFilter,
  options: { tab: TabId; pageNumber?: number; signal?: AbortSignal },
): Promise<DealItem[] | null> {
  if (store === 'all') return [];
  const page = options.pageNumber ?? 0;
  const cacheKey = `${store}:${options.tab}:${page}`;
  const cached = storeCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < 5 * 60 * 1000) {
    return cached.items;
  }

  const nowMs = Date.now();
  try {
    // 1 single targeted CheapShark request per store filter click
    let url = `${CHEAPSHARK_BASE}?storeID=${store}&sortBy=Deal%20Rating&pageSize=60&pageNumber=${page}&onSale=1`;
    if (options.tab === 'top') {
      // Steam has rich metacritic metadata; Epic/GOG often omit metacritic on API filter so use Deal Rating & filter client-side
      url =
        store === '1'
          ? `${CHEAPSHARK_BASE}?storeID=1&metacritic=75&sortBy=Deal%20Rating&pageSize=60&pageNumber=${page}&onSale=1`
          : `${CHEAPSHARK_BASE}?storeID=${store}&sortBy=Deal%20Rating&pageSize=60&pageNumber=${page}&onSale=1`;
    } else if (options.tab === 'discounts') {
      url = `${CHEAPSHARK_BASE}?storeID=${store}&sortBy=Savings&pageSize=60&pageNumber=${page}&onSale=1`;
    }

    const raw = await fetchJsonWithTimeout<CheapSharkRawDeal[]>(
      url,
      6500,
      options.signal,
    );
    if (options.signal?.aborted) return null;

    const items = deduplicateDeals(
      Array.isArray(raw)
        ? raw
            .filter((item) => item && item.storeID === store)
            .map((item) => normalizeCheapSharkDeal(item, nowMs))
        : [],
    );
    registerKnownDeals(items);
    storeCache.set(cacheKey, { items, ts: Date.now() });
    return items;
  } catch {
    return null;
  }
}

export async function fetchMoreDealsPage(pageNumber: number): Promise<DealItem[]> {
  const nowMs = Date.now();
  try {
    const [topRes, savingsRes] = await Promise.allSettled([
      fetchJsonWithTimeout<CheapSharkRawDeal[]>(
        `${CHEAPSHARK_BASE}?storeID=${STORE_IDS}&sortBy=Deal%20Rating&pageSize=60&pageNumber=${pageNumber}&onSale=1`,
      ),
      fetchJsonWithTimeout<CheapSharkRawDeal[]>(
        `${CHEAPSHARK_BASE}?storeID=${STORE_IDS}&sortBy=Savings&pageSize=60&pageNumber=${pageNumber}&onSale=1`,
      ),
    ]);

    const collect = (res: PromiseSettledResult<CheapSharkRawDeal[]>) =>
      res.status === 'fulfilled' ? normalizeSupportedList(res.value, nowMs) : [];

    return deduplicateDeals([...collect(topRes), ...collect(savingsRes)]);
  } catch {
    return [];
  }
}

export async function searchDealsLive(
  query: string,
  signal?: AbortSignal,
): Promise<DealItem[] | null> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const nowMs = Date.now();
  try {
    const raw = await fetchJsonWithTimeout<CheapSharkRawDeal[]>(
      `${CHEAPSHARK_BASE}?title=${encodeURIComponent(trimmed)}&pageSize=40`,
      6000,
      signal,
    );

    if (!Array.isArray(raw)) return [];
    const normalized = raw.map((item) => normalizeCheapSharkDeal(item, nowMs));
    registerKnownDeals(normalized);

    const supportedOnly = normalized.filter((item) => isSupportedStore(item.storeID));
    const pool = supportedOnly.length > 0 ? supportedOnly : normalized;
    return deduplicateDeals(pool);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return null;
    }
    return null;
  }
}

export async function fetchDealEnrichment(
  deal: DealItem,
  signal?: AbortSignal,
): Promise<DealEnrichment> {
  const cached = enrichmentCache.get(deal.dealID);
  if (cached) {
    return cached;
  }

  const cleanTitle = normalizeBaseTitle(deal.title);
  let metacriticScore = deal.metacriticScore;
  let steamRatingPercent = deal.steamRatingPercent;
  let steamRatingLabelRu = deal.steamRatingLabelRu;
  let steamAppID = deal.steamAppID;

  const offersByStore = new Map<string, StoreOffer>();
  offersByStore.set(deal.storeID, {
    storeID: deal.storeID,
    storeName: deal.storeName,
    dealID: deal.dealID,
    salePrice: deal.salePrice,
    normalPrice: deal.normalPrice,
    savingsPercent: deal.savingsPercent,
    dealUrl: getDirectStoreUrl({
      storeID: deal.storeID,
      title: deal.title,
      steamAppID,
    }),
  });

  // First seed from any matching titles already in memory
  const inMemoryMatches = knownDealsPool.get(cleanTitle) ?? [];
  for (const match of inMemoryMatches) {
    if (metacriticScore === 0 && match.metacriticScore > 0) {
      metacriticScore = match.metacriticScore;
    }
    if (steamRatingPercent === 0 && match.steamRatingPercent > 0) {
      steamRatingPercent = match.steamRatingPercent;
      steamRatingLabelRu = match.steamRatingLabelRu;
    }
    if (!steamAppID && match.steamAppID) {
      steamAppID = match.steamAppID;
    }
    if (!offersByStore.has(match.storeID)) {
      offersByStore.set(match.storeID, {
        storeID: match.storeID,
        storeName: match.storeName,
        dealID: match.dealID,
        salePrice: match.salePrice,
        normalPrice: match.normalPrice,
        savingsPercent: match.savingsPercent,
        dealUrl: getDirectStoreUrl({
          storeID: match.storeID,
          title: deal.title,
          steamAppID: match.steamAppID ?? steamAppID,
        }),
      });
    }
  }

  const needsSteamLookup =
    metacriticScore === 0 || steamRatingPercent === 0 || !offersByStore.has('1');

  const requests: Promise<unknown>[] = [
    fetchJsonWithTimeout<CheapSharkGameDetailResponse>(
      `${CHEAPSHARK_GAMES_BASE}?id=${encodeURIComponent(deal.gameID)}`,
      5500,
      signal,
    ),
  ];

  if (needsSteamLookup) {
    requests.push(
      fetchJsonWithTimeout<CheapSharkRawDeal[]>(
        `${CHEAPSHARK_BASE}?title=${encodeURIComponent(cleanTitle || deal.title)}&storeID=1&pageSize=5`,
        5500,
        signal,
      ),
    );
  }

  const [gameDetailRes, steamDealsRes] = await Promise.allSettled(requests);

  if (
    gameDetailRes.status === 'fulfilled' &&
    gameDetailRes.value &&
    typeof gameDetailRes.value === 'object'
  ) {
    const detail = gameDetailRes.value as CheapSharkGameDetailResponse;
    if (!steamAppID && detail.info?.steamAppID && detail.info.steamAppID !== '0') {
      steamAppID = detail.info.steamAppID;
    }

    const rawOffers = detail.deals ?? [];
    for (const offer of rawOffers) {
      const storeMeta = getStoreMeta(offer.storeID);
      const salePrice = Number.parseFloat(offer.price) || 0;
      const normalPrice = Number.parseFloat(offer.retailPrice) || 0;
      const savingsPercent = Math.round(Number.parseFloat(offer.savings) || 0);
      const existing = offersByStore.get(offer.storeID);

      if (!existing || salePrice < existing.salePrice) {
        offersByStore.set(offer.storeID, {
          storeID: offer.storeID,
          storeName: storeMeta.name,
          dealID: offer.dealID,
          salePrice,
          normalPrice,
          savingsPercent: Math.max(0, Math.min(100, savingsPercent)),
          dealUrl: getDirectStoreUrl({
            storeID: offer.storeID,
            title: deal.title,
            steamAppID,
          }),
        });
      }
    }
  }

  if (
    steamDealsRes &&
    steamDealsRes.status === 'fulfilled' &&
    Array.isArray(steamDealsRes.value)
  ) {
    const steamMatches = steamDealsRes.value as CheapSharkRawDeal[];
    const sortedMatches = [...steamMatches].sort((a, b) => {
      const aExact = normalizeBaseTitle(a.title) === cleanTitle ? 1 : 0;
      const bExact = normalizeBaseTitle(b.title) === cleanTitle ? 1 : 0;
      if (aExact !== bExact) return bExact - aExact;
      const aMeta = Number.parseInt(a.metacriticScore, 10) || 0;
      const bMeta = Number.parseInt(b.metacriticScore, 10) || 0;
      return bMeta - aMeta;
    });

    for (const match of sortedMatches) {
      const meta = Number.parseInt(match.metacriticScore, 10) || 0;
      const steamPct = Number.parseInt(match.steamRatingPercent ?? '0', 10) || 0;
      if (metacriticScore === 0 && meta > 0) {
        metacriticScore = meta;
      }
      if (steamRatingPercent === 0 && steamPct > 0) {
        steamRatingPercent = steamPct;
        steamRatingLabelRu = translateSteamRating(match.steamRatingText, steamPct);
      }
      if (!steamAppID && match.steamAppID && match.steamAppID !== '0') {
        steamAppID = match.steamAppID;
      }
    }

    const bestSteamOffer = sortedMatches[0];
    if (bestSteamOffer && !offersByStore.has('1')) {
      const salePrice = Number.parseFloat(bestSteamOffer.salePrice) || 0;
      const normalPrice = Number.parseFloat(bestSteamOffer.normalPrice) || 0;
      const savingsPercent = Math.round(Number.parseFloat(bestSteamOffer.savings) || 0);
      const resolvedSteamAppId =
        bestSteamOffer.steamAppID && bestSteamOffer.steamAppID !== '0'
          ? bestSteamOffer.steamAppID
          : steamAppID;
      offersByStore.set('1', {
        storeID: '1',
        storeName: 'Steam',
        dealID: bestSteamOffer.dealID,
        salePrice,
        normalPrice,
        savingsPercent: Math.max(0, Math.min(100, savingsPercent)),
        dealUrl: getDirectStoreUrl({
          storeID: '1',
          title: deal.title,
          steamAppID: resolvedSteamAppId,
        }),
      });
    }
  }

  const sortedOffers = Array.from(offersByStore.values())
    .map((offer) => ({
      ...offer,
      dealUrl: getDirectStoreUrl({
        storeID: offer.storeID,
        title: deal.title,
        steamAppID,
      }),
    }))
    .sort((a, b) => {
      const aSup = isSupportedStore(a.storeID) ? 1 : 0;
      const bSup = isSupportedStore(b.storeID) ? 1 : 0;
      if (aSup !== bSup) return bSup - aSup;
      if (a.salePrice !== b.salePrice) return a.salePrice - b.salePrice;
      return a.storeName.localeCompare(b.storeName);
    });

  const enrichment: DealEnrichment = {
    metacriticScore,
    steamRatingPercent,
    steamRatingLabelRu,
    steamAppID,
    coverUrl: buildSteamHeaderUrl(steamAppID),
    offers: sortedOffers,
  };

  if (
    gameDetailRes.status === 'fulfilled' ||
    (steamDealsRes && steamDealsRes.status === 'fulfilled')
  ) {
    enrichmentCache.set(deal.dealID, enrichment);
  }
  return enrichment;
}

// Gentle 1-at-a-time paced Steam AppID enrichment queue so background covers never trigger CheapShark 429
const inflightLookups = new Map<string, Promise<string | null>>();
let activeLookups = 0;
const MAX_CONCURRENT_LOOKUPS = 1;
const lookupQueue: Array<() => void> = [];

function runWithConcurrency<T>(task: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const execute = () => {
      activeLookups += 1;
      task()
        .then(resolve, reject)
        .finally(() => {
          window.setTimeout(() => {
            activeLookups -= 1;
            const next = lookupQueue.shift();
            if (next) next();
          }, 600);
        });
    };

    if (activeLookups < MAX_CONCURRENT_LOOKUPS) {
      execute();
    } else {
      lookupQueue.push(execute);
    }
  });
}

export function resolveSteamAppIdQueued(title: string): Promise<string | null> {
  const cacheKey = normalizeBaseTitle(title);
  if (!cacheKey) return Promise.resolve(null);

  if (steamAppIdCache.has(cacheKey)) {
    return Promise.resolve(steamAppIdCache.get(cacheKey) ?? null);
  }

  if (Date.now() < rateLimitedUntilMs) {
    return Promise.resolve(null);
  }

  const existing = inflightLookups.get(cacheKey);
  if (existing) return existing;

  const promise = runWithConcurrency(async () => {
    if (Date.now() < rateLimitedUntilMs) {
      return null;
    }
    try {
      const searchTitle = cacheKey.length >= 3 ? cacheKey : title;
      const raw = await fetchJsonWithTimeout<CheapSharkRawDeal[]>(
        `${CHEAPSHARK_BASE}?title=${encodeURIComponent(searchTitle)}&storeID=1&pageSize=1`,
        4500,
      );
      const foundId =
        Array.isArray(raw) && raw[0]?.steamAppID && raw[0].steamAppID !== '0'
          ? raw[0].steamAppID
          : null;
      steamAppIdCache.set(cacheKey, foundId);
      return foundId;
    } catch {
      return null;
    } finally {
      inflightLookups.delete(cacheKey);
    }
  });

  inflightLookups.set(cacheKey, promise);
  return promise;
}
