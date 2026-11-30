import { ArrowUpRight, ExternalLink } from 'lucide-react';
import type { CurrencyCode, DealItem, ExchangeRates } from '../types/deals';
import { formatCountdown, formatPrice, getDirectStoreUrl } from '../utils/dealsLogic';
import { GameCover } from './GameCover';

interface HeroShowcaseProps {
  deal: DealItem;
  currency: CurrencyCode;
  rates: ExchangeRates;
  nowMs: number;
  onSelectDeal: (deal: DealItem) => void;
}

export function HeroShowcase({
  deal,
  currency,
  rates,
  nowMs,
  onSelectDeal,
}: HeroShowcaseProps) {
  const countdown = formatCountdown(deal.endsAtMs, nowMs);
  const priceLabel = formatPrice(deal.salePrice, currency, rates);
  const normalLabel = formatPrice(deal.normalPrice, currency, rates, {
    zeroAsFreeLabel: false,
  });

  const descriptionText =
    deal.summaryRu ??
    (deal.isFree
      ? `Временная бесплатная раздача в магазине ${deal.storeName}. Полная версия доступна для добавления в библиотеку без ограничений.`
      : `Максимально выгодное предложение недели в ${deal.storeName} с рейтингом сделки ${deal.dealRating.toFixed(1)} из 10.`);

  return (
    <section
      aria-labelledby="hero-deal-title"
      className="border-b border-black/[0.06] py-10 sm:py-14 lg:py-20 dark:border-white/[0.08]"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left editorial column */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-[0.12em] text-[#C8A96A] uppercase">
                <span>Главный лот дня</span>
                <span aria-hidden="true" className="text-[#86868B]">
                  ·
                </span>
                <span className="text-[#6E6E73] dark:text-[#86868B]">
                  {deal.storeName}
                </span>
              </div>

              <h1
                id="hero-deal-title"
                className="mt-4 text-balance text-3xl font-semibold tracking-tight text-[#1D1D1F] sm:text-4xl lg:text-[44px] lg:leading-[1.12] dark:text-[#F5F5F7]"
              >
                {deal.title}
              </h1>

              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[#6E6E73] dark:text-[#86868B]">
                {descriptionText}
              </p>

              {/* Unboxed Rating Metadata */}
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#6E6E73] dark:text-[#86868B]">
                {deal.metacriticScore > 0 ? (
                  <span className="whitespace-nowrap">
                    Metacritic{' '}
                    <strong className="font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {deal.metacriticScore}
                    </strong>
                  </span>
                ) : null}
                {deal.steamRatingPercent > 0 ? (
                  <span className="whitespace-nowrap">
                    Отзывы{' '}
                    <strong className="font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {deal.steamRatingPercent}%
                    </strong>{' '}
                    ({deal.steamRatingLabelRu})
                  </span>
                ) : null}
                {deal.releaseYear ? (
                  <span className="whitespace-nowrap tabular-nums">
                    {deal.releaseYear}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Pricing + Countdown + Primary CTA */}
            <div className="mt-8 border-t border-black/[0.06] pt-6 dark:border-white/[0.08]">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div>
                  <div className="text-[11px] font-medium tracking-[0.08em] text-[#6E6E73] uppercase dark:text-[#86868B]">
                    {deal.isFree ? 'Текущий статус' : `Скидка −${deal.savingsPercent}%`}
                  </div>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span
                      className={`text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${
                        deal.isFree
                          ? 'text-[#10B981]'
                          : 'text-[#1D1D1F] dark:text-[#F5F5F7]'
                      }`}
                    >
                      {priceLabel}
                    </span>
                    {deal.normalPrice > deal.salePrice ? (
                      <span className="text-sm tabular-nums text-[#86868B] line-through">
                        {normalLabel}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-[11px] font-medium tracking-[0.08em] text-[#6E6E73] uppercase dark:text-[#86868B]">
                    До окончания
                  </div>
                  <div className="mt-1 text-lg font-medium tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {countdown.formatted}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectDeal(deal)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#1D1D1F] px-6 py-3 text-sm font-medium text-white transition-all duration-200 hover:bg-[#333336] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A96A] dark:bg-[#F5F5F7] dark:text-[#09090B] dark:hover:bg-white"
                >
                  <span>Открыть предложение</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href={getDirectStoreUrl(deal)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-black/[0.1] bg-transparent px-5 py-3 text-sm font-medium text-[#1D1D1F] transition-colors hover:border-[#C8A96A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A96A] dark:border-white/[0.12] dark:text-[#F5F5F7] dark:hover:border-[#C8A96A]"
                >
                  <span>Перейти в {deal.storeName}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Right asymmetric visual column */}
          <div className="lg:col-span-7">
            <button
              type="button"
              onClick={() => onSelectDeal(deal)}
              aria-label={`Открыть предложение: ${deal.title}`}
              className="group relative block w-full overflow-hidden rounded-2xl border border-black/[0.06] bg-white text-left shadow-[0_24px_60px_-24px_rgba(0,0,0,0.14)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A96A] dark:border-white/[0.08] dark:bg-[#111113] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.75)]"
            >
              <div className="aspect-[460/215] w-full overflow-hidden">
                <GameCover
                  title={deal.title}
                  storeName={deal.storeName}
                  steamAppID={deal.steamAppID}
                  coverUrl={deal.coverUrl}
                  thumbUrl={deal.thumbUrl}
                  releaseYear={deal.releaseYear}
                  priority
                  className="h-full w-full"
                  imgClassName="group-hover:scale-[1.03]"
                />
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
