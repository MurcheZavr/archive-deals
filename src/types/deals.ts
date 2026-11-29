export type StoreId = '1' | '25' | '7';

export type StoreFilter = 'all' | StoreId;

export type TabId = 'overview' | 'top' | 'discounts' | 'giveaways' | 'favorites';

export type CurrencyCode = 'USD' | 'RUB' | 'KZT';

export interface ExchangeRates {
  RUB: number;
  KZT: number;
}

export type SortOption = 'dealRating' | 'savings' | 'rating' | 'priceAsc';

export type MinDiscountFilter = 0 | 50 | 75 | 90;

export type RatingFilter = 'all' | 'metacritic80' | 'steam85';

export type DataSourceMode = 'live' | 'cache';

export type ThemeMode = 'dark' | 'light';

export interface CheapSharkRawDeal {
  dealID: string;
  title: string;
  storeID: string;
  gameID: string;
  salePrice: string;
  normalPrice: string;
  isOnSale: string;
  savings: string;
  metacriticScore: string;
  steamRatingText?: string | null;
  steamRatingPercent?: string | null;
  steamRatingCount?: string | null;
  steamAppID?: string | null;
  releaseDate?: number;
  lastChange?: number;
  dealRating: string;
  thumb: string;
}

export interface CheapSharkGameDetailResponse {
  info?: {
    title?: string;
    steamAppID?: string | null;
    thumb?: string;
  };
  deals?: Array<{
    storeID: string;
    dealID: string;
    price: string;
    retailPrice: string;
    savings: string;
  }>;
}

export interface StoreOffer {
  storeID: string;
  storeName: string;
  dealID: string;
  salePrice: number;
  normalPrice: number;
  savingsPercent: number;
  dealUrl: string;
}

export interface DealEnrichment {
  metacriticScore: number;
  steamRatingPercent: number;
  steamRatingLabelRu: string;
  steamAppID: string | null;
  coverUrl: string | null;
  offers: StoreOffer[];
}

export interface DealItem {
  dealID: string;
  gameID: string;
  title: string;
  storeID: string;
  storeName: string;
  salePrice: number;
  normalPrice: number;
  savingsPercent: number;
  dealRating: number;
  metacriticScore: number;
  steamRatingPercent: number;
  steamRatingCount: number;
  steamRatingLabelRu: string;
  steamAppID: string | null;
  coverUrl: string;
  thumbUrl: string;
  dealUrl: string;
  releaseYear: number | null;
  endsAtMs: number;
  isFree: boolean;
  summaryRu?: string;
}

export interface FilterCriteria {
  searchQuery: string;
  store: StoreFilter;
  minDiscount: MinDiscountFilter;
  rating: RatingFilter;
  sortBy: SortOption;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
  formatted: string;
}
