import { useEffect, useState } from 'react';
import { ExternalLink, Heart, X } from 'lucide-react';
import { fetchDealEnrichment } from '../services/dealsApi';
import type {
  CurrencyCode,
  DealEnrichment,
  DealItem,
  ExchangeRates,
} from '../types/deals';
import {
  calculateSavingsAmount,
  formatCountdown,
  formatPrice,
  getDirectStoreUrl,
} from '../utils/dealsLogic';
import { GameCover } from './GameCover';

interface DealModalProps {
  deal: DealItem | null;
  currency: CurrencyCode;
  rates: ExchangeRates;
  nowMs: number;
  isFavorite: boolean;
  onToggleFavorite: (deal: DealItem) => void;
  onClose: () => void;
}

export function DealModal({
  deal,
  currency,
  rates,
  nowMs,
  isFavorite,
  onToggleFavorite,
  onClose,
}: DealModalProps) {
  const [enrichment, setEnrichment] = useState<DealEnrichment | null>(null);
  const [isEnriching, setIsEnriching] = useState(false);

  useEffect(() => {
    if (!deal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deal, onClose]);

  useEffect(() => {
    if (!deal) {
      setEnrichment(null);
      setIsEnriching(false);
      return;
    }

    const controller = new AbortController();
    setEnrichment(null);
    setIsEnriching(true);

    void fetchDealEnrichment(deal, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setEnrichment(res);
          setIsEnriching(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setIsEnriching(false);
        }
      });

    return () => controller.abort();
  }, [deal]);

  if (!deal) return null;

  const metacriticScore = enrichment?.metacriticScore || deal.metacriticScore;
  const steamRatingPercent =
    enrichment?.steamRatingPercent || deal.steamRatingPercent;
  const steamRatingLabelRu =
    enrichment?.steamRatingLabelRu || deal.steamRatingLabelRu;
  const effectiveSteamAppId = enrichment?.steamAppID || deal.steamAppID;
  const effectiveCoverUrl = enrichment?.coverUrl || deal.coverUrl;

  const offers =
    enrichment && enrichment.offers.length > 0
      ? enrichment.offers
      : [
          {
            storeID: deal.storeID,
            storeName: deal.storeName,
            dealID: deal.dealID,
            salePrice: deal.salePrice,
            normalPrice: deal.normalPrice,
            savingsPercent: deal.savingsPercent,
            dealUrl: getDirectStoreUrl({
              storeID: deal.storeID,
              title: deal.title,
              steamAppID: effectiveSteamAppId,
            }),
          },
        ];

  const isEpicOrGog = deal.storeID === '25' || deal.storeID === '7';
  const directSteamAppUrl = effectiveSteamAppId
    ? getDirectStoreUrl({
        storeID: '1',
        title: deal.title,
        steamAppID: effectiveSteamAppId,
      })
    : null;
  const hasSteamOffer = offers.some((offer) => offer.storeID === '1');
  const shouldRenderStandaloneSteamButton =
    isEpicOrGog && Boolean(directSteamAppUrl) && !hasSteamOffer;

  const countdown = formatCountdown(deal.endsAtMs, nowMs);
  const savingsUsd = calculateSavingsAmount(deal.normalPrice, deal.salePrice);
  const salePriceFormatted = formatPrice(deal.salePrice, currency, rates);
  const normalPriceFormatted = formatPrice(deal.normalPrice, currency, rates, {
    zeroAsFreeLabel: false,
  });
  const savingsFormatted = formatPrice(savingsUsd, currency, rates, {
    zeroAsFreeLabel: false,
  });

  const showMetacritic = metacriticScore > 0;
  const showSteamRating = steamRatingPercent > 0;
  const metricColsClass =
    showMetacritic && showSteamRating
      ? 'sm:grid-cols-4'
      : showMetacritic || showSteamRating
        ? 'sm:grid-cols-3'
        : 'sm:grid-cols-2';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="deal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Закрыть окно"
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-md transition-opacity"
      />

      {/* Modal Panel */}
      <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-black/[0.08] bg-white shadow-2xl dark:border-white/[0.1] dark:bg-[#111113]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть подробности игры"
          className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96A]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Cover */}
        <div className="aspect-[460/215] w-full overflow-hidden">
          <GameCover
            title={deal.title}
            storeName={deal.storeName}
            steamAppID={effectiveSteamAppId}
            coverUrl={effectiveCoverUrl}
            thumbUrl={deal.thumbUrl}
            releaseYear={deal.releaseYear}
            priority
            className="h-full w-full"
          />
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6E73] dark:text-[#86868B]">
            <span className="font-medium text-[#C8A96A]">{deal.storeName}</span>
            {deal.releaseYear ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{deal.releaseYear}</span>
              </>
            ) : null}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">До конца: {countdown.formatted}</span>
            {isEnriching ? (
              <>
                <span aria-hidden="true">·</span>
                <span>Уточнение рейтингов...</span>
              </>
            ) : null}
          </div>

          <h2
            id="deal-modal-title"
            className="mt-2 text-2xl font-semibold tracking-tight text-[#1D1D1F] sm:text-[26px] dark:text-[#F5F5F7]"
          >
            {deal.title}
          </h2>

          {deal.summaryRu ? (
            <p className="mt-2.5 text-sm leading-relaxed text-[#6E6E73] dark:text-[#86868B]">
              {deal.summaryRu}
            </p>
          ) : null}

          {/* Adaptive Metrics Row (no bulky empty placeholders) */}
          <div
            className={`mt-6 grid grid-cols-2 gap-4 border-y border-black/[0.06] py-5 dark:border-white/[0.08] ${metricColsClass}`}
          >
            <div>
              <div className="text-[11px] font-medium text-[#6E6E73] uppercase dark:text-[#86868B]">
                Новая цена
              </div>
              <div
                className={`mt-1 text-lg font-semibold tabular-nums ${
                  deal.isFree ? 'text-[#10B981]' : 'text-[#1D1D1F] dark:text-[#F5F5F7]'
                }`}
              >
                {salePriceFormatted}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-[#6E6E73] uppercase dark:text-[#86868B]">
                Экономия
              </div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-[#C8A96A]">
                {savingsUsd > 0 ? savingsFormatted : '—'}
                {deal.savingsPercent > 0 ? (
                  <span className="ml-1.5 text-xs font-medium text-[#86868B]">
                    (−{deal.savingsPercent}%)
                  </span>
                ) : null}
              </div>
              {deal.normalPrice > deal.salePrice ? (
                <div className="text-xs tabular-nums text-[#86868B] line-through">
                  {normalPriceFormatted}
                </div>
              ) : null}
            </div>

            {showMetacritic ? (
              <div>
                <div className="text-[11px] font-medium text-[#6E6E73] uppercase dark:text-[#86868B]">
                  Metacritic
                </div>
                <div className="mt-1 text-lg font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {metacriticScore} / 100
                </div>
              </div>
            ) : null}

            {showSteamRating ? (
              <div>
                <div className="text-[11px] font-medium text-[#6E6E73] uppercase dark:text-[#86868B]">
                  Отзывы Steam
                </div>
                <div className="mt-1 text-lg font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {steamRatingPercent}%
                </div>
                <div className="text-xs text-[#6E6E73] dark:text-[#86868B]">
                  {steamRatingLabelRu}
                </div>
              </div>
            ) : null}
          </div>

          {/* Available Stores Section */}
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[11px] font-medium tracking-[0.08em] text-[#6E6E73] uppercase dark:text-[#86868B]">
                {offers.length > 1 || shouldRenderStandaloneSteamButton
                  ? 'Предложения в магазинах'
                  : 'Перейти к предложению'}
              </span>
              {!isEnriching && !showMetacritic && !showSteamRating ? (
                <span className="text-[11px] text-[#86868B]">
                  Рейтинг не опубликован в базе
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onToggleFavorite(deal)}
                className={`inline-flex items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96A] ${
                  isFavorite
                    ? 'border-[#C8A96A] bg-[#C8A96A]/15 text-[#8F6F30] dark:text-[#C8A96A]'
                    : 'border-black/[0.1] bg-transparent text-[#1D1D1F] hover:border-black/30 dark:border-white/[0.12] dark:text-[#F5F5F7] dark:hover:border-white/30'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isFavorite ? 'fill-[#C8A96A] text-[#C8A96A]' : ''}`}
                  aria-hidden="true"
                />
                <span>{isFavorite ? 'В отслеживаемом' : 'В избранное'}</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {offers.map((offer, idx) => {
                  const offerPrice = formatPrice(offer.salePrice, currency, rates);
                  const isPrimary = idx === 0;
                  const isSteamFromExternal =
                    isEpicOrGog && offer.storeID === '1' && Boolean(directSteamAppUrl);
                  const label = isSteamFromExternal
                    ? `Открыть в Steam · ${offerPrice}`
                    : `${offer.storeName} · ${offerPrice}`;
                  const href =
                    isSteamFromExternal && directSteamAppUrl
                      ? directSteamAppUrl
                      : getDirectStoreUrl({
                          storeID: offer.storeID,
                          title: deal.title,
                          steamAppID: effectiveSteamAppId,
                        });

                  return (
                    <a
                      key={`${offer.storeID}-${offer.dealID}`}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96A] ${
                        isPrimary
                          ? 'bg-[#1D1D1F] text-white hover:bg-[#333336] dark:bg-[#F5F5F7] dark:text-[#09090B] dark:hover:bg-white'
                          : 'border border-black/[0.1] bg-transparent text-[#1D1D1F] hover:border-[#C8A96A] dark:border-white/[0.12] dark:text-[#F5F5F7] dark:hover:border-[#C8A96A]'
                      }`}
                    >
                      <span>{label}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  );
                })}
                {shouldRenderStandaloneSteamButton && directSteamAppUrl ? (
                  <a
                    href={directSteamAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-black/[0.1] bg-transparent px-5 py-2.5 text-sm font-medium text-[#1D1D1F] transition-colors hover:border-[#C8A96A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96A] dark:border-white/[0.12] dark:text-[#F5F5F7] dark:hover:border-[#C8A96A]"
                  >
                    <span>Открыть в Steam</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
