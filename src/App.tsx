import { useCallback, useEffect, useMemo, useState } from 'react';
import { DealCard } from './components/DealCard';
import { DealModal } from './components/DealModal';
import { FilterBar } from './components/FilterBar';
import { GiveawaysSection } from './components/GiveawaysSection';
import { Header } from './components/Header';
import { HeroShowcase } from './components/HeroShowcase';
import {
  fetchAllDeals,
  fetchExchangeRates,
  fetchMoreDealsPage,
  fetchStoreDeals,
  searchDealsLive,
} from './services/dealsApi';
import type {
  CurrencyCode,
  DataSourceMode,
  DealItem,
  ExchangeRates,
  MinDiscountFilter,
  RatingFilter,
  SortOption,
  StoreFilter,
  TabId,
  ThemeMode,
} from './types/deals';
import {
  deduplicateDeals,
  DEFAULT_EXCHANGE_RATES,
  filterAndSortDeals,
  getDirectStoreUrl,
  isTopQualityDeal,
} from './utils/dealsLogic';

const LS_FAVORITES = 'archive_deals_favorites_v1';
const LS_THEME = 'archive_deals_theme_v1';
const LS_CURRENCY = 'archive_deals_currency_v1';
const PAGE_STEP = 24;

function readStoredFavorites(): DealItem[] {
  try {
    const raw = window.localStorage.getItem(LS_FAVORITES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item: DealItem) => ({
      ...item,
      dealUrl: getDirectStoreUrl(item),
    }));
  } catch {
    return [];
  }
}

function readStoredTheme(): ThemeMode {
  try {
    const raw = window.localStorage.getItem(LS_THEME);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function readStoredCurrency(): CurrencyCode {
  try {
    const raw = window.localStorage.getItem(LS_CURRENCY);
    if (raw === 'RUB' || raw === 'KZT' || raw === 'USD') {
      return raw;
    }
    return 'USD';
  } catch {
    return 'USD';
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [theme, setTheme] = useState<ThemeMode>(readStoredTheme);
  const [currency, setCurrency] = useState<CurrencyCode>(readStoredCurrency);
  const [rates, setRates] = useState<ExchangeRates>(DEFAULT_EXCHANGE_RATES);
  const [favorites, setFavorites] = useState<DealItem[]>(readStoredFavorites);

  const [topDeals, setTopDeals] = useState<DealItem[]>([]);
  const [maxSavingsDeals, setMaxSavingsDeals] = useState<DealItem[]>([]);
  const [freeDeals, setFreeDeals] = useState<DealItem[]>([]);
  const [allDeals, setAllDeals] = useState<DealItem[]>([]);
  const [dataSource, setDataSource] = useState<DataSourceMode>('live');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_STEP);
  const [nextApiPage, setNextApiPage] = useState<number>(2);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [hasMoreApiPages, setHasMoreApiPages] = useState<boolean>(true);

  // Store-specific direct API results
  const [storeDeals, setStoreDeals] = useState<DealItem[] | null>(null);
  const [isLoadingStore, setIsLoadingStore] = useState<boolean>(false);
  const [storeNextPage, setStoreNextPage] = useState<number>(1);
  const [storeHasMore, setStoreHasMore] = useState<boolean>(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [liveSearchResults, setLiveSearchResults] = useState<DealItem[] | null>(null);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  const [storeFilter, setStoreFilter] = useState<StoreFilter>('all');
  const [minDiscount, setMinDiscount] = useState<MinDiscountFilter>(0);
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('dealRating');

  const [selectedDeal, setSelectedDeal] = useState<DealItem | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Sync theme class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(LS_THEME, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Persist selected currency
  useEffect(() => {
    try {
      window.localStorage.setItem(LS_CURRENCY, currency);
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  // Persist favorites
  useEffect(() => {
    try {
      window.localStorage.setItem(LS_FAVORITES, JSON.stringify(favorites));
    } catch {
      // ignore storage errors
    }
  }, [favorites]);

  // Fetch live exchange rates once on mount
  useEffect(() => {
    let cancelled = false;
    void fetchExchangeRates().then((fetched) => {
      if (!cancelled) {
        setRates(fetched);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Live countdown tick
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const loadData = useCallback(async (manual = false) => {
    if (manual) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    try {
      const result = await fetchAllDeals();
      setTopDeals(result.topDeals);
      setMaxSavingsDeals(result.maxSavingsDeals);
      setFreeDeals(result.freeDeals);
      setAllDeals(result.allDeals);
      setDataSource(result.source);
      setNextApiPage(2);
      setHasMoreApiPages(result.source === 'live');
      setVisibleLimit(PAGE_STEP);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  // Direct CheapShark query when a specific store (Steam / Epic Games / GOG) is selected
  useEffect(() => {
    if (
      storeFilter === 'all' ||
      activeTab === 'favorites' ||
      activeTab === 'giveaways' ||
      searchQuery.trim().length >= 2
    ) {
      setStoreDeals(null);
      setIsLoadingStore(false);
      return;
    }

    if (dataSource === 'cache') {
      setStoreDeals(null);
      setIsLoadingStore(false);
      return;
    }

    const controller = new AbortController();
    setIsLoadingStore(true);
    setStoreNextPage(1);
    setStoreHasMore(true);

    void fetchStoreDeals(storeFilter, {
      tab: activeTab,
      pageNumber: 0,
      signal: controller.signal,
    }).then((results) => {
      if (!controller.signal.aborted) {
        setStoreDeals(results);
        setStoreHasMore(results !== null && results.length >= 20);
        setIsLoadingStore(false);
      }
    });

    return () => controller.abort();
  }, [storeFilter, activeTab, dataSource, searchQuery]);

  // Debounced live global search across CheapShark API (400ms)
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setLiveSearchResults(null);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);

    const timer = window.setTimeout(async () => {
      const results = await searchDealsLive(trimmed, controller.signal);
      if (!controller.signal.aborted) {
        setLiveSearchResults(results);
        setIsSearching(false);
      }
    }, 400);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  // Reset pagination when filters or tab change
  useEffect(() => {
    setVisibleLimit(PAGE_STEP);
  }, [activeTab, storeFilter, minDiscount, ratingFilter, sortBy, searchQuery]);

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    if (tab === 'discounts') {
      setSortBy('savings');
    } else if (tab === 'top') {
      setSortBy('dealRating');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleFavorite = (deal: DealItem) => {
    setFavorites((prev) => {
      const exists = prev.some((item) => item.dealID === deal.dealID);
      if (exists) {
        return prev.filter((item) => item.dealID !== deal.dealID);
      }
      return [{ ...deal, dealUrl: getDirectStoreUrl(deal) }, ...prev];
    });
  };

  const favoriteIds = useMemo(
    () => new Set(favorites.map((item) => item.dealID)),
    [favorites],
  );

  // Hero deal: prefer top free giveaway if available, else highest-rated hit
  const heroDeal = useMemo(() => {
    if (freeDeals.length > 0) {
      return freeDeals[0];
    }
    return topDeals[0] ?? maxSavingsDeals[0] ?? null;
  }, [freeDeals, topDeals, maxSavingsDeals]);

  // Base pool depending on active tab, store selection, and live global search
  const catalogPool = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length >= 2 && liveSearchResults !== null && activeTab !== 'favorites') {
      const localMatches = deduplicateDeals([...freeDeals, ...topDeals, ...allDeals]).filter(
        (d) => d.title.toLowerCase().includes(trimmed.toLowerCase()),
      );
      return deduplicateDeals([...liveSearchResults, ...localMatches]);
    }

    if (activeTab === 'favorites') {
      return favorites;
    }
    if (activeTab === 'giveaways') {
      return freeDeals;
    }

    // Store-specific live pool when Steam / Epic Games / GOG is selected
    if (storeFilter !== 'all' && storeDeals !== null) {
      const localForStore = (
        activeTab === 'top'
          ? topDeals
          : activeTab === 'discounts'
            ? maxSavingsDeals
            : [...topDeals, ...maxSavingsDeals, ...allDeals]
      ).filter((d) => d.storeID === storeFilter);

      const merged = deduplicateDeals([...storeDeals, ...localForStore]);
      if (activeTab === 'top') {
        const qualityOnly = merged.filter(isTopQualityDeal);
        return qualityOnly.length > 0 ? qualityOnly : merged;
      }
      return merged;
    }

    if (activeTab === 'top') {
      return topDeals;
    }
    if (activeTab === 'discounts') {
      return maxSavingsDeals;
    }

    const combined = deduplicateDeals([...topDeals, ...maxSavingsDeals, ...allDeals]);
    return trimmed ? combined : combined.filter((d) => !d.isFree);
  }, [
    activeTab,
    storeFilter,
    storeDeals,
    topDeals,
    maxSavingsDeals,
    allDeals,
    freeDeals,
    favorites,
    searchQuery,
    liveSearchResults,
  ]);

  const filteredCatalog = useMemo(() => {
    const isUsingLiveSearch =
      searchQuery.trim().length >= 2 && liveSearchResults !== null && activeTab !== 'favorites';
    return filterAndSortDeals(catalogPool, {
      searchQuery: isUsingLiveSearch ? '' : searchQuery,
      store: storeFilter,
      minDiscount,
      rating: ratingFilter,
      sortBy,
    });
  }, [
    catalogPool,
    searchQuery,
    liveSearchResults,
    activeTab,
    storeFilter,
    minDiscount,
    ratingFilter,
    sortBy,
  ]);

  const visibleCatalog = useMemo(
    () => filteredCatalog.slice(0, visibleLimit),
    [filteredCatalog, visibleLimit],
  );

  const handleLoadMore = async () => {
    if (visibleLimit < filteredCatalog.length) {
      setVisibleLimit((prev) => prev + PAGE_STEP);
      return;
    }

    if (
      dataSource === 'live' &&
      !searchQuery.trim() &&
      activeTab !== 'favorites' &&
      activeTab !== 'giveaways'
    ) {
      if (storeFilter !== 'all' && storeHasMore) {
        setIsLoadingMore(true);
        try {
          const moreStore = await fetchStoreDeals(storeFilter, {
            tab: activeTab,
            pageNumber: storeNextPage,
          });
          if (!moreStore || moreStore.length === 0) {
            setStoreHasMore(false);
          } else {
            setStoreDeals((prev) => deduplicateDeals([...(prev ?? []), ...moreStore]));
            setStoreNextPage((p) => p + 1);
            setVisibleLimit((prev) => prev + PAGE_STEP);
          }
        } finally {
          setIsLoadingMore(false);
        }
        return;
      }

      if (storeFilter === 'all' && hasMoreApiPages) {
        setIsLoadingMore(true);
        try {
          const more = await fetchMoreDealsPage(nextApiPage);
          if (more.length === 0) {
            setHasMoreApiPages(false);
          } else {
            setAllDeals((prev) => deduplicateDeals([...prev, ...more]));
            setMaxSavingsDeals((prev) =>
              deduplicateDeals([...prev, ...more]).sort(
                (a, b) => b.savingsPercent - a.savingsPercent,
              ),
            );
            const qualityMore = more.filter(isTopQualityDeal);
            if (qualityMore.length > 0) {
              setTopDeals((prev) =>
                deduplicateDeals([...prev, ...qualityMore]).sort(
                  (a, b) => b.dealRating - a.dealRating,
                ),
              );
            }
            setNextApiPage((p) => p + 1);
            setVisibleLimit((prev) => prev + PAGE_STEP);
          }
        } finally {
          setIsLoadingMore(false);
        }
      }
    }
  };

  const canShowMore =
    visibleLimit < filteredCatalog.length ||
    (dataSource === 'live' &&
      !searchQuery.trim() &&
      activeTab !== 'favorites' &&
      activeTab !== 'giveaways' &&
      (storeFilter !== 'all' ? storeHasMore : hasMoreApiPages));

  const filteredGiveaways = useMemo(() => {
    if (!searchQuery.trim()) return freeDeals;
    const q = searchQuery.trim().toLowerCase();
    return freeDeals.filter((d) => d.title.toLowerCase().includes(q));
  }, [freeDeals, searchQuery]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    storeFilter !== 'all' ||
    minDiscount !== 0 ||
    ratingFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setLiveSearchResults(null);
    setStoreFilter('all');
    setStoreDeals(null);
    setMinDiscount(0);
    setRatingFilter('all');
  };

  const catalogHeading =
    searchQuery.trim().length >= 2 && activeTab !== 'favorites'
      ? `Результаты поиска: «${searchQuery.trim()}»`
      : activeTab === 'top'
        ? 'Топ-игры (рейтинг 75+)'
        : activeTab === 'discounts'
          ? 'Максимальные скидки'
          : activeTab === 'favorites'
            ? 'Избранные предложения'
            : 'Топ-игры и Максимальные скидки';

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F5F5F7] text-[#1D1D1F] transition-colors duration-300 dark:bg-[#09090B] dark:text-[#F5F5F7]">
      <Header
        activeTab={activeTab}
        onTabChange={handleTabChange}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        currency={currency}
        onCurrencyChange={setCurrency}
        rates={rates}
        onRatesChange={setRates}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        dataSource={dataSource}
        isRefreshing={isRefreshing}
        onRefresh={() => void loadData(true)}
        favoritesCount={favorites.length}
      />

      <main className="overflow-x-hidden">
        {/* Loading Skeleton */}
        {isLoading ? (
          <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div className="h-4 w-32 animate-pulse rounded bg-black/[0.06] dark:bg-white/[0.06]" />
                <div className="h-12 w-3/4 animate-pulse rounded bg-black/[0.06] dark:bg-white/[0.06]" />
                <div className="h-20 w-full animate-pulse rounded bg-black/[0.06] dark:bg-white/[0.06]" />
              </div>
              <div className="aspect-[460/215] animate-pulse rounded-2xl bg-black/[0.06] lg:col-span-7 dark:bg-white/[0.06]" />
            </div>
            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-64 animate-pulse rounded-2xl bg-black/[0.06] dark:bg-white/[0.06]"
                />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Hero on Overview when no search is active */}
            {activeTab === 'overview' && !searchQuery.trim() && heroDeal ? (
              <HeroShowcase
                deal={heroDeal}
                currency={currency}
                rates={rates}
                nowMs={nowMs}
                onSelectDeal={setSelectedDeal}
              />
            ) : null}

            {/* Giveaways Section on Overview or Giveaways Tab */}
            {(activeTab === 'overview' || activeTab === 'giveaways') && (
              <GiveawaysSection
                deals={filteredGiveaways}
                currency={currency}
                rates={rates}
                nowMs={nowMs}
                onSelectDeal={setSelectedDeal}
                showFullEmptyState={activeTab === 'giveaways'}
              />
            )}

            {/* Catalog / Top / Discounts / Favorites Grid */}
            {activeTab !== 'giveaways' && (
              <section
                aria-labelledby="catalog-heading"
                className="py-12 sm:py-16"
              >
                <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
                  <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                    <div>
                      <p className="text-xs font-medium tracking-[0.12em] text-[#C8A96A] uppercase">
                        {isSearching
                          ? 'Поиск по базе CheapShark'
                          : isLoadingStore
                            ? 'Загрузка каталога магазина...'
                            : 'Кураторская подборка'}
                      </p>
                      <h2
                        id="catalog-heading"
                        className="mt-1.5 text-2xl font-semibold tracking-tight text-[#1D1D1F] sm:text-[28px] dark:text-[#F5F5F7]"
                      >
                        {catalogHeading}
                      </h2>
                    </div>

                    {activeTab === 'favorites' && favorites.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setFavorites([])}
                        className="self-start text-xs font-medium text-[#6E6E73] transition-colors hover:text-[#1D1D1F] sm:self-auto dark:text-[#86868B] dark:hover:text-[#F5F5F7]"
                      >
                        Очистить избранное
                      </button>
                    ) : null}
                  </div>

                  {activeTab !== 'favorites' || favorites.length > 0 ? (
                    <FilterBar
                      searchQuery={searchQuery}
                      onSearchChange={setSearchQuery}
                      store={storeFilter}
                      onStoreChange={setStoreFilter}
                      minDiscount={minDiscount}
                      onMinDiscountChange={setMinDiscount}
                      rating={ratingFilter}
                      onRatingChange={setRatingFilter}
                      sortBy={sortBy}
                      onSortByChange={setSortBy}
                      totalCount={filteredCatalog.length}
                      hasActiveFilters={hasActiveFilters}
                      onResetFilters={resetFilters}
                    />
                  ) : null}

                  {/* Loading State when no local matches exist yet */}
                  {(isSearching || isLoadingStore) && filteredCatalog.length === 0 ? (
                    <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {Array.from({ length: 6 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-64 animate-pulse rounded-2xl bg-black/[0.06] dark:bg-white/[0.06]"
                        />
                      ))}
                    </div>
                  ) : filteredCatalog.length === 0 ? (
                    <div className="mt-8 rounded-2xl border border-black/[0.06] bg-white p-12 text-center dark:border-white/[0.08] dark:bg-[#111113]">
                      <p className="text-base font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                        {activeTab === 'favorites' && favorites.length === 0
                          ? 'Список избранного пока пуст'
                          : 'По выбранным параметрам предложения не найдены'}
                      </p>
                      <p className="mx-auto mt-2 max-w-md text-sm text-[#6E6E73] dark:text-[#86868B]">
                        {activeTab === 'favorites' && favorites.length === 0
                          ? 'Откройте карточку любой игры и нажмите «В избранное», чтобы отслеживать цену.'
                          : 'Попробуйте ослабить фильтры скидки или изменить поисковый запрос.'}
                      </p>
                      <div className="mt-6">
                        {activeTab === 'favorites' && favorites.length === 0 ? (
                          <button
                            type="button"
                            onClick={() => handleTabChange('overview')}
                            className="rounded-full bg-[#1D1D1F] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#333336] dark:bg-[#F5F5F7] dark:text-[#09090B] dark:hover:bg-white"
                          >
                            Перейти к обзору
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="rounded-full bg-[#1D1D1F] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#333336] dark:bg-[#F5F5F7] dark:text-[#09090B] dark:hover:bg-white"
                          >
                            Сбросить фильтры
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {visibleCatalog.map((deal) => (
                          <DealCard
                            key={deal.dealID}
                            deal={deal}
                            currency={currency}
                            rates={rates}
                            isFavorite={favoriteIds.has(deal.dealID)}
                            onSelect={setSelectedDeal}
                          />
                        ))}
                      </div>

                      {canShowMore ? (
                        <div className="mt-10 flex justify-center">
                          <button
                            type="button"
                            onClick={() => void handleLoadMore()}
                            disabled={isLoadingMore}
                            className="inline-flex items-center gap-2 rounded-full border border-black/[0.1] bg-white px-7 py-3 text-sm font-medium text-[#1D1D1F] transition-all duration-200 hover:border-[#C8A96A] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A96A] dark:border-white/[0.12] dark:bg-[#111113] dark:text-[#F5F5F7] dark:hover:border-[#C8A96A]"
                          >
                            <span>
                              {isLoadingMore
                                ? 'Загрузка предложений...'
                                : visibleLimit < filteredCatalog.length
                                  ? `Показать ещё (${Math.min(PAGE_STEP, filteredCatalog.length - visibleLimit)} из ${filteredCatalog.length - visibleLimit})`
                                  : 'Показать ещё'}
                            </span>
                          </button>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-black/[0.06] py-10 dark:border-white/[0.08]">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-4 px-4 text-xs text-[#6E6E73] sm:flex-row sm:items-center sm:px-6 lg:px-10 dark:text-[#86868B]">
          <div>
            <span className="font-semibold tracking-[0.14em] text-[#1D1D1F] dark:text-[#F5F5F7]">
              ARCHIVE.DEALS
            </span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>Мониторинг скидок и раздач Steam, Epic Games Store и GOG</span>
          </div>
          <div className="tabular-nums">
            Курс: 1 $ = {Number(rates.RUB.toFixed(2))} ₽ · {Math.round(rates.KZT)} ₸
          </div>
        </div>
      </footer>

      <DealModal
        deal={selectedDeal}
        currency={currency}
        rates={rates}
        nowMs={nowMs}
        isFavorite={selectedDeal ? favoriteIds.has(selectedDeal.dealID) : false}
        onToggleFavorite={toggleFavorite}
        onClose={() => setSelectedDeal(null)}
      />
    </div>
  );
}
