import { Search, X } from 'lucide-react';
import type {
  MinDiscountFilter,
  RatingFilter,
  SortOption,
  StoreFilter,
} from '../types/deals';

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  store: StoreFilter;
  onStoreChange: (store: StoreFilter) => void;
  minDiscount: MinDiscountFilter;
  onMinDiscountChange: (min: MinDiscountFilter) => void;
  rating: RatingFilter;
  onRatingChange: (rating: RatingFilter) => void;
  sortBy: SortOption;
  onSortByChange: (sort: SortOption) => void;
  totalCount: number;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

const STORES: { value: StoreFilter; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: '1', label: 'Steam' },
  { value: '25', label: 'Epic Games' },
  { value: '7', label: 'GOG' },
];

const DISCOUNTS: { value: MinDiscountFilter; label: string }[] = [
  { value: 0, label: 'Любая скидка' },
  { value: 50, label: 'от 50%' },
  { value: 75, label: 'от 75%' },
  { value: 90, label: 'от 90%' },
];

export function FilterBar({
  searchQuery,
  onSearchChange,
  store,
  onStoreChange,
  minDiscount,
  onMinDiscountChange,
  rating,
  onRatingChange,
  sortBy,
  onSortByChange,
  totalCount,
  hasActiveFilters,
  onResetFilters,
}: FilterBarProps) {
  return (
    <div className="space-y-4">
      {/* Mobile Search Field */}
      <div className="relative md:hidden">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#86868B]"
          aria-hidden="true"
        />
        <label htmlFor="mobile-search" className="sr-only">
          Поиск игры по названию
        </label>
        <input
          id="mobile-search"
          type="text"
          role="searchbox"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Поиск игры по названию..."
          className="h-11 w-full rounded-xl border border-black/[0.08] bg-white pr-9 pl-10 text-sm text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#C8A96A] focus:outline-none dark:border-white/[0.08] dark:bg-[#111113] dark:text-[#F5F5F7]"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Очистить поиск"
            className="absolute top-1/2 right-3 -translate-y-1/2 text-[#86868B]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Main Filter Row */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          {/* Store Segmented Control */}
          <div
            role="group"
            aria-label="Фильтр по магазину"
            className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-black/[0.06] bg-white p-1 dark:border-white/[0.08] dark:bg-[#111113]"
          >
            {STORES.map((item) => {
              const active = store === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => onStoreChange(item.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1D1D1F] text-white dark:bg-[#F5F5F7] dark:text-[#09090B]'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#86868B] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Min Discount Segmented Control */}
          <div
            role="group"
            aria-label="Минимальная скидка"
            className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-black/[0.06] bg-white p-1 dark:border-white/[0.08] dark:bg-[#111113]"
          >
            {DISCOUNTS.map((item) => {
              const active = minDiscount === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => onMinDiscountChange(item.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#C8A96A]/20 text-[#8F6F30] dark:bg-[#C8A96A]/20 dark:text-[#C8A96A]'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#86868B] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Controls: Rating + Sort + Count */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="rating-filter" className="sr-only">
              Фильтр по рейтингу
            </label>
            <select
              id="rating-filter"
              value={rating}
              onChange={(e) => onRatingChange(e.target.value as RatingFilter)}
              className="h-9 rounded-xl border border-black/[0.08] bg-white px-3 text-xs font-medium text-[#1D1D1F] focus:border-[#C8A96A] focus:outline-none dark:border-white/[0.08] dark:bg-[#111113] dark:text-[#F5F5F7]"
            >
              <option value="all">Любой рейтинг</option>
              <option value="metacritic80">Metacritic 80+</option>
              <option value="steam85">Высокий рейтинг Steam (85%+)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="sr-only">
              Сортировка
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => onSortByChange(e.target.value as SortOption)}
              className="h-9 rounded-xl border border-black/[0.08] bg-white px-3 text-xs font-medium text-[#1D1D1F] focus:border-[#C8A96A] focus:outline-none dark:border-white/[0.08] dark:bg-[#111113] dark:text-[#F5F5F7]"
            >
              <option value="dealRating">Сначала выгодные</option>
              <option value="savings">По размеру скидки</option>
              <option value="rating">По рейтингу</option>
              <option value="priceAsc">Сначала дешевле</option>
            </select>
          </div>

          <span className="text-xs tabular-nums text-[#6E6E73] dark:text-[#86868B] whitespace-nowrap">
            Найдено: {totalCount}
          </span>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs font-medium text-[#C8A96A] hover:underline whitespace-nowrap"
            >
              Сбросить
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
