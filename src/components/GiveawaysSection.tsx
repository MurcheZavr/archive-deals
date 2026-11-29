import type { CurrencyCode, DealItem, ExchangeRates } from '../types/deals';
import { formatCountdown, formatPrice } from '../utils/dealsLogic';
import { GameCover } from './GameCover';

interface GiveawaysSectionProps {
  deals: DealItem[];
  currency: CurrencyCode;
  rates: ExchangeRates;
  nowMs: number;
  onSelectDeal: (deal: DealItem) => void;
  showFullEmptyState?: boolean;
}

export function GiveawaysSection({
  deals,
  currency,
  rates,
  nowMs,
  onSelectDeal,
  showFullEmptyState = false,
}: GiveawaysSectionProps) {
  if (deals.length === 0 && !showFullEmptyState) {
    return null;
  }

  return (
    <section
      aria-labelledby="giveaways-heading"
      className="border-b border-black/[0.06] py-12 sm:py-16 dark:border-white/[0.08]"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.12em] text-[#10B981] uppercase">
              Без оплаты
            </p>
            <h2
              id="giveaways-heading"
              className="mt-1.5 text-2xl font-semibold tracking-tight text-[#1D1D1F] sm:text-[28px] dark:text-[#F5F5F7]"
            >
              Раздачи (0 ₽ / 0 ₸ / $0)
            </h2>
          </div>
          <p className="text-xs text-[#6E6E73] dark:text-[#86868B]">
            Временные акции со 100% скидкой в Steam, Epic Games и GOG
          </p>
        </div>

        {deals.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-black/[0.06] bg-white p-10 text-center dark:border-white/[0.08] dark:bg-[#111113]">
            <p className="text-base font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              Активных раздач за 0 ₽ сейчас нет
            </p>
            <p className="mt-1.5 text-sm text-[#6E6E73] dark:text-[#86868B]">
              Как только в Steam, Epic Games или GOG появятся бесплатные акции, они сразу отобразятся здесь.
            </p>
          </div>
        ) : (
          <div
            className={`mt-8 grid grid-cols-1 gap-6 ${
              deals.length === 1
                ? 'max-w-md'
                : deals.length === 2
                  ? 'sm:grid-cols-2'
                  : deals.length === 3
                    ? 'sm:grid-cols-2 lg:grid-cols-3'
                    : 'sm:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {deals.map((deal) => {
              const countdown = formatCountdown(deal.endsAtMs, nowMs);
              const normalFormatted = formatPrice(deal.normalPrice, currency, rates, {
                zeroAsFreeLabel: false,
              });

              return (
                <button
                  key={deal.dealID}
                  type="button"
                  onClick={() => onSelectDeal(deal)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-black/[0.06] bg-white text-left transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A96A] dark:border-white/[0.08] dark:bg-[#111113]"
                >
                  <div className="aspect-[460/215] w-full overflow-hidden">
                    <GameCover
                      title={deal.title}
                      storeName={deal.storeName}
                      steamAppID={deal.steamAppID}
                      coverUrl={deal.coverUrl}
                      thumbUrl={deal.thumbUrl}
                      releaseYear={deal.releaseYear}
                      className="h-full w-full"
                      imgClassName="group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6E6E73] dark:text-[#86868B]">
                        <span>{deal.storeName}</span>
                        <span className="tabular-nums">{countdown.formatted}</span>
                      </div>

                      <h3 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-snug text-[#1D1D1F] dark:text-[#F5F5F7]">
                        {deal.title}
                      </h3>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-black/[0.05] pt-3.5 dark:border-white/[0.06]">
                      <span className="text-xs font-medium text-[#10B981]">
                        Забрать бесплатно
                      </span>
                      {deal.normalPrice > 0 ? (
                        <span className="text-xs tabular-nums text-[#86868B] line-through">
                          {normalFormatted}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
