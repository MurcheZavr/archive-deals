import { useState } from 'react';
import { Heart, Moon, RefreshCw, Search, Sun, X } from 'lucide-react';
import type {
  CurrencyCode,
  DataSourceMode,
  ExchangeRates,
  TabId,
  ThemeMode,
} from '../types/deals';

interface HeaderProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  currency: CurrencyCode;
  onCurrencyChange: (c: CurrencyCode) => void;
  rates: ExchangeRates;
  onRatesChange: (rates: ExchangeRates) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  dataSource: DataSourceMode;
  isRefreshing: boolean;
  onRefresh: () => void;
  favoritesCount: number;
}

const NAV_TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Обзор' },
  { id: 'top', label: 'Топ-игры' },
  { id: 'discounts', label: 'Макс. скидки' },
  { id: 'giveaways', label: 'Раздачи' },
  { id: 'favorites', label: 'Избранное' },
];

const CURRENCIES: { code: CurrencyCode; full: string; compact: string }[] = [
  { code: 'USD', full: 'USD ($)', compact: '$' },
  { code: 'RUB', full: 'RUB (₽)', compact: '₽' },
  { code: 'KZT', full: 'KZT (₸)', compact: '₸' },
];

export function Header({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  currency,
  onCurrencyChange,
  rates,
  onRatesChange,
  theme,
  onToggleTheme,
  dataSource,
  isRefreshing,
  onRefresh,
  favoritesCount,
}: HeaderProps) {
  const [rateOpen, setRateOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-[#F5F5F7]/85 backdrop-blur-xl transition-colors duration-300 dark:border-white/[0.08] dark:bg-[#09090B]/85">
      <div className="mx-auto max-w-[1360px] px-3 sm:px-6 lg:px-10">
        {/* Main desktop row / top mobile bar */}
        <div className="flex h-14 items-center justify-between gap-2 sm:gap-4 lg:h-16 lg:gap-8">
          {/* Brand wordmark */}
          <button
            type="button"
            onClick={() => onTabChange('overview')}
            className="shrink-0 whitespace-nowrap text-left text-xs sm:text-sm font-semibold tracking-[0.12em] sm:tracking-[0.18em] text-[#1D1D1F] transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A96A] dark:text-[#F5F5F7]"
          >
            ARCHIVE.DEALS
          </button>

          {/* Desktop Navigation Tabs */}
          <nav aria-label="Разделы каталога" className="hidden items-center gap-6 lg:flex">
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap py-1 text-[13px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A96A] ${
                    isActive
                      ? 'text-[#1D1D1F] dark:text-[#F5F5F7]'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#86868B] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  {tab.id === 'favorites' && (
                    <Heart
                      className={`h-3.5 w-3.5 ${
                        favoritesCount > 0 ? 'fill-[#C8A96A] text-[#C8A96A]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span>{tab.label}</span>
                  {tab.id === 'favorites' && favoritesCount > 0 ? (
                    <span className="tabular-nums text-[11px] text-[#C8A96A]">
                      {favoritesCount}
                    </span>
                  ) : null}
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute right-0 -bottom-[19px] left-0 h-[1.5px] bg-[#C8A96A]"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Desktop Search */}
            <div className="relative hidden md:block">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6E73] dark:text-[#86868B]"
                aria-hidden="true"
              />
              <label htmlFor="desktop-search" className="sr-only">
                Поиск игры по названию
              </label>
              <input
                id="desktop-search"
                type="text"
                role="searchbox"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Поиск игры..."
                className="h-9 w-44 rounded-full border border-black/[0.08] bg-white/80 pr-8 pl-8 text-xs text-[#1D1D1F] placeholder:text-[#86868B] transition-all duration-200 focus:w-56 focus:border-[#C8A96A] focus:outline-none dark:border-white/[0.08] dark:bg-[#111113] dark:text-[#F5F5F7] dark:placeholder:text-[#86868B]"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Очистить поиск"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            {/* 3-position Apple-style Currency Switcher */}
            <div className="relative">
              <div
                role="group"
                aria-label="Выбор валюты"
                className="flex h-8 sm:h-9 items-center rounded-full border border-black/[0.08] bg-white/80 p-0.5 dark:border-white/[0.08] dark:bg-[#111113]"
              >
                {CURRENCIES.map((item) => {
                  const active = currency === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        if (active && item.code !== 'USD') {
                          setRateOpen((prev) => !prev);
                        } else {
                          onCurrencyChange(item.code);
                          setRateOpen(false);
                        }
                      }}
                      title={
                        item.code === 'USD'
                          ? 'Показать цены в долларах'
                          : `Переключить на ${item.full} или настроить курс`
                      }
                      className={`h-7 sm:h-8 rounded-full px-2 sm:px-2.5 text-[11px] sm:text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#1D1D1F] text-white dark:bg-[#F5F5F7] dark:text-[#09090B]'
                          : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#86868B] dark:hover:text-[#F5F5F7]'
                      }`}
                    >
                      <span className="sm:hidden">{item.compact}</span>
                      <span className="hidden sm:inline">{item.full}</span>
                    </button>
                  );
                })}
              </div>

              {rateOpen && (
                <div className="absolute top-11 right-0 z-50 w-60 rounded-2xl border border-black/[0.08] bg-white p-3.5 shadow-xl dark:border-white/[0.1] dark:bg-[#141417]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                      Курс к USD
                    </span>
                    <button
                      type="button"
                      onClick={() => setRateOpen(false)}
                      aria-label="Закрыть настройку курса"
                      className="text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs tabular-nums text-[#86868B]">1 $ =</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={20}
                          max={300}
                          step={0.1}
                          value={Number(rates.RUB.toFixed(2))}
                          onChange={(e) => {
                            const val = Number.parseFloat(e.target.value);
                            if (Number.isFinite(val) && val > 0) {
                              onRatesChange({ ...rates, RUB: val });
                            }
                          }}
                          aria-label="Курс рубля к доллару"
                          className="h-8 w-24 rounded-lg border border-black/[0.1] bg-[#F5F5F7] px-2 text-xs tabular-nums text-[#1D1D1F] focus:border-[#C8A96A] focus:outline-none dark:border-white/[0.1] dark:bg-[#09090B] dark:text-[#F5F5F7]"
                        />
                        <span className="w-4 text-xs text-[#86868B]">₽</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs tabular-nums text-[#86868B]">1 $ =</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={100}
                          max={2000}
                          step={1}
                          value={Number(rates.KZT.toFixed(1))}
                          onChange={(e) => {
                            const val = Number.parseFloat(e.target.value);
                            if (Number.isFinite(val) && val > 0) {
                              onRatesChange({ ...rates, KZT: val });
                            }
                          }}
                          aria-label="Курс тенге к доллару"
                          className="h-8 w-24 rounded-lg border border-black/[0.1] bg-[#F5F5F7] px-2 text-xs tabular-nums text-[#1D1D1F] focus:border-[#C8A96A] focus:outline-none dark:border-white/[0.1] dark:bg-[#09090B] dark:text-[#F5F5F7]"
                        />
                        <span className="w-4 text-xs text-[#86868B]">₸</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Theme Switch */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'
              }
              title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
              className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-white/80 text-[#1D1D1F] transition-colors hover:border-[#C8A96A]/60 dark:border-white/[0.08] dark:bg-[#111113] dark:text-[#F5F5F7]"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#C8A96A]" />
              ) : (
                <Moon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#1D1D1F]" />
              )}
            </button>

            {/* Discreet Data Source Status + Refresh */}
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Обновить данные каталога"
              aria-label={`Источник данных: ${
                dataSource === 'live' ? 'Live API' : 'Локальный кэш'
              }. Нажмите для обновления`}
              className="flex h-8 sm:h-9 items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/80 px-2 sm:px-3 text-[11px] font-medium text-[#6E6E73] transition-colors hover:text-[#1D1D1F] disabled:opacity-60 whitespace-nowrap shrink-0 dark:border-white/[0.08] dark:bg-[#111113] dark:text-[#86868B] dark:hover:text-[#F5F5F7]"
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  dataSource === 'live' ? 'bg-[#10B981]' : 'bg-[#C8A96A]'
                }`}
              />
              <span className="hidden xl:inline">
                {dataSource === 'live' ? 'Live API' : 'Локальный кэш'}
              </span>
              <RefreshCw
                className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Mobile Tab Strip */}
        <nav
          aria-label="Мобильная навигация"
          className="no-scrollbar -mx-3 flex items-center gap-4 overflow-x-auto border-t border-black/[0.05] px-3 py-2.5 lg:hidden dark:border-white/[0.06]"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`shrink-0 whitespace-nowrap text-xs font-medium transition-colors ${
                  isActive
                    ? 'text-[#C8A96A]'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#86868B] dark:hover:text-[#F5F5F7]'
                }`}
              >
                {tab.label}
                {tab.id === 'favorites' && favoritesCount > 0 ? ` (${favoritesCount})` : ''}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
