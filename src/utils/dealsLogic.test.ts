import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSteamHeaderUrl,
  calculateSavingsAmount,
  deduplicateDeals,
  filterAndSortDeals,
  formatCountdown,
  formatPrice,
  getDirectStoreUrl,
  isTopQualityDeal,
  normalizeBaseTitle,
  normalizeCheapSharkDeal,
} from './dealsLogic';
import type { CheapSharkRawDeal, DealItem } from '../types/deals';

const sampleRaw: CheapSharkRawDeal = {
  dealID: 'deal-101',
  title: 'Cyberpunk 2077',
  storeID: '1',
  gameID: '198431',
  salePrice: '23.99',
  normalPrice: '59.99',
  isOnSale: '1',
  savings: '60.01',
  metacriticScore: '86',
  steamRatingText: 'Very Positive',
  steamRatingPercent: '84',
  steamRatingCount: '650000',
  steamAppID: '1091500',
  releaseDate: 1607558400,
  lastChange: 1700000000,
  dealRating: '9.3',
  thumb: 'https://example.com/thumb.jpg',
};

test('buildSteamHeaderUrl generates HD Steam URL or null', () => {
  assert.equal(
    buildSteamHeaderUrl('1091500'),
    'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/header.jpg',
  );
  assert.equal(buildSteamHeaderUrl(null), null);
  assert.equal(buildSteamHeaderUrl('0'), null);
});

test('normalizeCheapSharkDeal maps Steam HD cover, store name, and Russian rating', () => {
  const deal = normalizeCheapSharkDeal(sampleRaw, 1_700_000_000_000);
  assert.equal(deal.storeID, '1');
  assert.equal(deal.storeName, 'Steam');
  assert.equal(deal.savingsPercent, 60);
  assert.equal(deal.steamRatingLabelRu, 'Очень положительные');
  assert.equal(
    deal.coverUrl,
    'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/header.jpg',
  );
  assert.equal(deal.thumbUrl, 'https://example.com/thumb.jpg');
  assert.equal(deal.isFree, false);
});

test('formatPrice handles USD, RUB, KZT, and free deals cleanly', () => {
  assert.equal(formatPrice(0, 'USD'), 'Бесплатно');
  assert.equal(formatPrice(0, 'RUB'), 'Бесплатно');
  assert.equal(formatPrice(0, 'KZT'), 'Бесплатно');
  assert.equal(formatPrice(19.99, 'USD'), '$19.99');
  assert.equal(formatPrice(10, 'RUB', { RUB: 78.5, KZT: 515 }), '785 ₽');
  assert.equal(formatPrice(10, 'KZT', { RUB: 78.5, KZT: 515 }), '5\u00a0150 ₸');
  assert.equal(formatPrice(0, 'USD', { RUB: 78.5, KZT: 515 }, { zeroAsFreeLabel: false }), '$0.00');
});

test('calculateSavingsAmount computes non-negative difference', () => {
  assert.equal(calculateSavingsAmount(59.99, 23.99), 36);
  assert.equal(calculateSavingsAmount(10, 15), 0);
});

test('filterAndSortDeals filters by query, store, minDiscount, and rating', () => {
  const base = normalizeCheapSharkDeal(sampleRaw, 1_700_000_000_000);
  const deals: DealItem[] = [
    base,
    {
      ...base,
      dealID: 'deal-2',
      gameID: '2',
      title: 'Alan Wake 2',
      storeID: '25',
      storeName: 'Epic Games',
      salePrice: 14.99,
      normalPrice: 59.99,
      savingsPercent: 75,
      metacriticScore: 89,
      steamRatingPercent: 90,
      dealRating: 9.7,
    },
    {
      ...base,
      dealID: 'deal-3',
      gameID: '3',
      title: 'The Witcher 3',
      storeID: '7',
      storeName: 'GOG',
      salePrice: 3.99,
      normalPrice: 39.99,
      savingsPercent: 90,
      metacriticScore: 93,
      steamRatingPercent: 96,
      dealRating: 9.9,
    },
  ];

  const filteredEpic = filterAndSortDeals(deals, {
    searchQuery: '',
    store: '25',
    minDiscount: 75,
    rating: 'metacritic80',
    sortBy: 'dealRating',
  });
  assert.equal(filteredEpic.length, 1);
  assert.equal(filteredEpic[0].title, 'Alan Wake 2');

  const sortedByPrice = filterAndSortDeals(deals, {
    searchQuery: '',
    store: 'all',
    minDiscount: 0,
    rating: 'all',
    sortBy: 'priceAsc',
  });
  assert.equal(sortedByPrice[0].title, 'The Witcher 3');
});

test('formatCountdown calculates days, hours, minutes, seconds accurately', () => {
  const now = 1_000_000;
  const target = now + (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000;
  const res = formatCountdown(target, now);
  assert.equal(res.expired, false);
  assert.equal(res.days, 2);
  assert.equal(res.hours, 3);
  assert.equal(res.minutes, 4);
  assert.equal(res.seconds, 5);
  assert.equal(res.formatted, '2д 03:04:05');

  const expired = formatCountdown(now - 5000, now);
  assert.equal(expired.expired, true);
  assert.equal(expired.formatted, '00:00:00');
});

test('normalizeBaseTitle strips edition suffixes while keeping sequels distinct', () => {
  assert.equal(
    normalizeBaseTitle('Battlefield 2042 Elite Edition'),
    'battlefield 2042',
  );
  assert.equal(
    normalizeBaseTitle('Suicide Squad: Kill the Justice League - Digital Deluxe Edition'),
    normalizeBaseTitle('Suicide Squad: Kill the Justice League'),
  );
  assert.equal(
    normalizeBaseTitle('The Witcher 3: Wild Hunt — Complete Edition'),
    normalizeBaseTitle('The Witcher 3: Wild Hunt — GOTY Edition'),
  );
  assert.notEqual(
    normalizeBaseTitle('Divinity: Original Sin 2 — Definitive Edition'),
    normalizeBaseTitle('Divinity: Original Sin — Enhanced Edition'),
  );
});

test('deduplicateDeals collapses edition duplicates and preserves the stronger deal', () => {
  const base = normalizeCheapSharkDeal(sampleRaw, 1000);
  const standard: DealItem = {
    ...base,
    dealID: 'd-std',
    gameID: '10',
    title: 'Suicide Squad: Kill the Justice League',
    salePrice: 3.49,
    dealRating: 9.2,
  };
  const deluxe: DealItem = {
    ...base,
    dealID: 'd-dlx',
    gameID: '11',
    title: 'Suicide Squad: Kill the Justice League - Digital Deluxe Edition',
    salePrice: 4.99,
    dealRating: 8.8,
  };
  const result = deduplicateDeals([deluxe, standard]);
  assert.equal(result.length, 1);
  assert.equal(result[0].dealID, 'd-std');
});

test('isTopQualityDeal enforces >= 75 Metacritic or Steam rating', () => {
  const base = normalizeCheapSharkDeal(sampleRaw, 1000);
  assert.equal(isTopQualityDeal({ ...base, metacriticScore: 63, steamRatingPercent: 68 }), false);
  assert.equal(isTopQualityDeal({ ...base, metacriticScore: 76, steamRatingPercent: 0 }), true);
  assert.equal(isTopQualityDeal({ ...base, metacriticScore: 0, steamRatingPercent: 85 }), true);
});

test('getDirectStoreUrl builds direct official store links without cheapshark redirect', () => {
  assert.equal(
    getDirectStoreUrl({ storeID: '1', title: 'Cyberpunk 2077', steamAppID: '1091500' }),
    'https://store.steampowered.com/app/1091500/',
  );
  assert.equal(
    getDirectStoreUrl({ storeID: '1', title: 'Cyberpunk 2077 Ultimate Edition', steamAppID: null }),
    'https://store.steampowered.com/search/?term=Cyberpunk%202077',
  );
  assert.equal(
    getDirectStoreUrl({ storeID: '25', title: 'Battlefield 2042 Elite Edition', steamAppID: '1517290' }),
    'https://store.epicgames.com/browse?q=Battlefield%202042',
  );
  assert.equal(
    getDirectStoreUrl({ storeID: '7', title: 'The Witcher 3: Wild Hunt — Complete Edition', steamAppID: '292030' }),
    'https://www.gog.com/en/games?query=The%20Witcher%203%3A%20Wild%20Hunt',
  );
  assert.equal(
    getDirectStoreUrl({ storeID: '15', title: 'Hades', steamAppID: '1145360' }),
    'https://store.steampowered.com/app/1145360/',
  );
  assert.equal(
    getDirectStoreUrl({ storeID: '15', title: 'Hades Deluxe Edition', steamAppID: null }),
    'https://store.steampowered.com/search/?term=Hades',
  );

  const normalized = normalizeCheapSharkDeal(sampleRaw, 1000);
  assert.equal(normalized.dealUrl, 'https://store.steampowered.com/app/1091500/');
});

