import type { CurrencyCode, DealItem, ExchangeRates } from '../types/deals';
import { formatPrice } from '../utils/dealsLogic';
import { GameCover } from './GameCover';

interface DealCardProps {
  deal: DealItem;
  currency: CurrencyCode;
  rates: ExchangeRates;
  isFavorite: boolean;
  onSelect: (deal: DealItem) => void;
}

export function DealCard({
  deal,
  currency,
  rates,
  isFavorite,
  onSelect,
}: DealCardProps) {
  const newPriceLabel = formatPrice(deal.salePrice, currency, rates);
  const oldPriceLabel = formatPrice(deal.normalPrice, currency, rates, {
    zeroAsFreeLabel: false,
  });

  const ratingParts: string[] = [deal.storeName];
  if (deal.metacriticScore > 0) {
    ratingParts.push(`Metacritic ${deal.metacriticScore}`);
  } else if (deal.steamRatingPercent > 0) {
    ratingParts.push(`Steam ${deal.steamRatingPercent}%`);
  }
  if (isFavorite) {
    ratingParts.push('В избранном');
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(deal)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-black/[0.06] bg-white text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-18px_rgba(0,0,0,0.18)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A96A] dark:border-white/[0.08] dark:bg-[#111113] dark:hover:border-white/[0.14] dark:hover:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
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
          <p className="truncate text-xs text-[#6E6E73] dark:text-[#86868B]">
            {ratingParts.join(' · ')}
          </p>

          <h3 className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug text-[#1D1D1F] dark:text-[#F5F5F7]">
            {deal.title}
          </h3>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/[0.05] pt-3.5 dark:border-white/[0.06]">
          <div className="flex items-baseline gap-2.5">
            <span
              className={`text-[15px] font-semibold tabular-nums ${
                deal.isFree
                  ? 'text-[#10B981]'
                  : 'text-[#1D1D1F] dark:text-[#F5F5F7]'
              }`}
            >
              {newPriceLabel}
            </span>
            {deal.normalPrice > deal.salePrice ? (
              <span className="text-xs tabular-nums text-[#86868B] line-through">
                {oldPriceLabel}
              </span>
            ) : null}
          </div>

          {deal.savingsPercent > 0 ? (
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums ${
                deal.isFree
                  ? 'bg-[#10B981]/12 text-[#10B981]'
                  : 'bg-[#C8A96A]/14 text-[#8F6F30] dark:bg-[#C8A96A]/15 dark:text-[#C8A96A]'
              }`}
            >
              {deal.isFree ? '−100%' : `−${deal.savingsPercent}%`}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
}
