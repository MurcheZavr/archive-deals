import type { DealItem } from '../types/deals';
import { buildSteamHeaderUrl, getDirectStoreUrl } from '../utils/dealsLogic';

const NOW = Date.now();
const HOUR = 3600 * 1000;

function makeFallbackDeal(params: {
  dealID: string;
  gameID: string;
  title: string;
  storeID: '1' | '25' | '7';
  salePrice: number;
  normalPrice: number;
  dealRating: number;
  metacriticScore: number;
  steamRatingPercent: number;
  steamRatingCount: number;
  steamRatingLabelRu: string;
  steamAppID: string | null;
  releaseYear: number;
  hoursRemaining: number;
  summaryRu: string;
  dealUrl: string;
}): DealItem {
  const storeName =
    params.storeID === '1'
      ? 'Steam'
      : params.storeID === '25'
        ? 'Epic Games'
        : 'GOG';

  const savingsPercent =
    params.salePrice === 0
      ? 100
      : Math.round(((params.normalPrice - params.salePrice) / params.normalPrice) * 100);

  const steamCover = buildSteamHeaderUrl(params.steamAppID);
  const fallbackThumb = steamCover ?? '';

  return {
    dealID: params.dealID,
    gameID: params.gameID,
    title: params.title,
    storeID: params.storeID,
    storeName,
    salePrice: params.salePrice,
    normalPrice: params.normalPrice,
    savingsPercent,
    dealRating: params.dealRating,
    metacriticScore: params.metacriticScore,
    steamRatingPercent: params.steamRatingPercent,
    steamRatingCount: params.steamRatingCount,
    steamRatingLabelRu: params.steamRatingLabelRu,
    steamAppID: params.steamAppID,
    coverUrl: fallbackThumb,
    thumbUrl: fallbackThumb,
    dealUrl: getDirectStoreUrl({
      storeID: params.storeID,
      title: params.title,
      steamAppID: params.steamAppID,
    }),
    releaseYear: params.releaseYear,
    endsAtMs: NOW + params.hoursRemaining * HOUR,
    isFree: params.salePrice === 0,
    summaryRu: params.summaryRu,
  };
}

export const FALLBACK_DEALS: DealItem[] = [
  // Free giveaways (100% off)
  makeFallbackDeal({
    dealID: 'fb-free-control',
    gameID: '215901',
    title: 'Control Ultimate Edition',
    storeID: '25',
    salePrice: 0,
    normalPrice: 39.99,
    dealRating: 10.0,
    metacriticScore: 85,
    steamRatingPercent: 89,
    steamRatingCount: 41200,
    steamRatingLabelRu: 'Очень положительные',
    steamAppID: '870780',
    releaseYear: 2020,
    hoursRemaining: 46,
    summaryRu:
      'Полное издание сверхъестественного триллера от Remedy Entertainment со всеми сюжетными дополнениями.',
    dealUrl: 'https://store.epicgames.com/',
  }),
  makeFallbackDeal({
    dealID: 'fb-free-metro',
    gameID: '188212',
    title: 'Metro 2033 Redux',
    storeID: '1',
    salePrice: 0,
    normalPrice: 19.99,
    dealRating: 9.9,
    metacriticScore: 90,
    steamRatingPercent: 90,
    steamRatingCount: 78500,
    steamRatingLabelRu: 'Очень положительные',
    steamAppID: '286690',
    releaseYear: 2014,
    hoursRemaining: 31,
    summaryRu:
      'Атмосферное переиздание культового постапокалиптического шутера с переработанной графикой и освещением.',
    dealUrl: 'https://store.steampowered.com/app/286690/',
  }),
  makeFallbackDeal({
    dealID: 'fb-free-ghostrunner',
    gameID: '220144',
    title: 'Ghostrunner',
    storeID: '25',
    salePrice: 0,
    normalPrice: 29.99,
    dealRating: 9.8,
    metacriticScore: 81,
    steamRatingPercent: 92,
    steamRatingCount: 47800,
    steamRatingLabelRu: 'Очень положительные',
    steamAppID: '1139900',
    releaseYear: 2020,
    hoursRemaining: 68,
    summaryRu:
      'Стремительный слэшер от первого лица с бегом по стенам и мгновенными схватками в башне Дхарма.',
    dealUrl: 'https://store.epicgames.com/',
  }),
  makeFallbackDeal({
    dealID: 'fb-free-shadow-tactics',
    gameID: '164411',
    title: 'Shadow Tactics: Blades of the Shogun',
    storeID: '7',
    salePrice: 0,
    normalPrice: 39.99,
    dealRating: 9.7,
    metacriticScore: 85,
    steamRatingPercent: 96,
    steamRatingCount: 31900,
    steamRatingLabelRu: 'Крайне положительные',
    steamAppID: '418240',
    releaseYear: 2016,
    hoursRemaining: 54,
    summaryRu:
      'Образцовая тактическая стелс-стратегия в сеттинге Японии периода Эдо без DRM-защиты.',
    dealUrl: 'https://www.gog.com/',
  }),

  // Top & High-Discount Curated Deals
  makeFallbackDeal({
    dealID: 'fb-witcher-3',
    gameID: '144123',
    title: 'The Witcher 3: Wild Hunt — Complete Edition',
    storeID: '7',
    salePrice: 4.99,
    normalPrice: 49.99,
    dealRating: 9.9,
    metacriticScore: 93,
    steamRatingPercent: 96,
    steamRatingCount: 735000,
    steamRatingLabelRu: 'Крайне положительные',
    steamAppID: '292030',
    releaseYear: 2015,
    hoursRemaining: 74,
    summaryRu:
      'Обновлённое полное издание легендарной ролевой саги с дополнениями «Каменные сердца» и «Кровь и вино».',
    dealUrl: 'https://www.gog.com/en/game/the_witcher_3_wild_hunt_game_of_the_year_edition',
  }),
  makeFallbackDeal({
    dealID: 'fb-rdr2',
    gameID: '207290',
    title: 'Red Dead Redemption 2',
    storeID: '1',
    salePrice: 14.99,
    normalPrice: 59.99,
    dealRating: 9.8,
    metacriticScore: 93,
    steamRatingPercent: 91,
    steamRatingCount: 590000,
    steamRatingLabelRu: 'Очень положительные',
    steamAppID: '1174180',
    releaseYear: 2019,
    hoursRemaining: 92,
    summaryRu:
      'Монументальная драма о закате эпохи Дикого Запада с исключительной детализацией живого мира.',
    dealUrl: 'https://store.steampowered.com/app/1174180/',
  }),
  makeFallbackDeal({
    dealID: 'fb-disco-elysium',
    gameID: '204115',
    title: 'Disco Elysium — The Final Cut',
    storeID: '7',
    salePrice: 3.99,
    normalPrice: 39.99,
    dealRating: 9.7,
    metacriticScore: 97,
    steamRatingPercent: 93,
    steamRatingCount: 92400,
    steamRatingLabelRu: 'Очень положительные',
    steamAppID: '632470',
    releaseYear: 2019,
    hoursRemaining: 61,
    summaryRu:
      'Интеллектуальная детективная RPG с полной озвучкой диалогов и нелинейной системой навыков.',
    dealUrl: 'https://www.gog.com/',
  }),
  makeFallbackDeal({
    dealID: 'fb-cyberpunk',
    gameID: '198431',
    title: 'Cyberpunk 2077',
    storeID: '1',
    salePrice: 23.99,
    normalPrice: 59.99,
    dealRating: 9.4,
    metacriticScore: 86,
    steamRatingPercent: 85,
    steamRatingCount: 685000,
    steamRatingLabelRu: 'Очень положительные',
    steamAppID: '1091500',
    releaseYear: 2020,
    hoursRemaining: 84,
    summaryRu:
      'Масштабное приключение в мегаполисе Найт-Сити с обновлённой боевой системой и трассировкой лучей.',
    dealUrl: 'https://store.steampowered.com/app/1091500/',
  }),
  makeFallbackDeal({
    dealID: 'fb-alan-wake-2',
    gameID: '266451',
    title: 'Alan Wake 2',
    storeID: '25',
    salePrice: 24.99,
    normalPrice: 49.99,
    dealRating: 9.3,
    metacriticScore: 89,
    steamRatingPercent: 91,
    steamRatingCount: 24000,
    steamRatingLabelRu: 'Очень положительные',
    steamAppID: null,
    releaseYear: 2023,
    hoursRemaining: 110,
    summaryRu:
      'Психологический детективный хоррор с двумя переплетающимися сюжетными линиями и авторской режиссурой.',
    dealUrl: 'https://store.epicgames.com/',
  }),
  makeFallbackDeal({
    dealID: 'fb-mass-effect',
    gameID: '227193',
    title: 'Mass Effect Legendary Edition',
    storeID: '1',
    salePrice: 5.99,
    normalPrice: 59.99,
    dealRating: 9.6,
    metacriticScore: 86,
    steamRatingPercent: 92,
    steamRatingCount: 48700,
    steamRatingLabelRu: 'Очень положительные',
    steamAppID: '1328670',
    releaseYear: 2021,
    hoursRemaining: 49,
    summaryRu:
      'Полная трилогия капитана Шепарда в одном ремастере со всеми дополнениями и поддержкой 4K.',
    dealUrl: 'https://store.steampowered.com/app/1328670/',
  }),
  makeFallbackDeal({
    dealID: 'fb-hollow-knight',
    gameID: '165239',
    title: 'Hollow Knight',
    storeID: '7',
    salePrice: 7.49,
    normalPrice: 14.99,
    dealRating: 9.2,
    metacriticScore: 90,
    steamRatingPercent: 97,
    steamRatingCount: 342000,
    steamRatingLabelRu: 'Крайне положительные',
    steamAppID: '367520',
    releaseYear: 2017,
    hoursRemaining: 98,
    summaryRu:
      'Атмосферная метроидвания с ручной 2D-графикой, оркестровым саундтреком и выверенным балансом.',
    dealUrl: 'https://www.gog.com/',
  }),
  makeFallbackDeal({
    dealID: 'fb-hades',
    gameID: '209876',
    title: 'Hades',
    storeID: '1',
    salePrice: 9.99,
    normalPrice: 24.99,
    dealRating: 9.4,
    metacriticScore: 93,
    steamRatingPercent: 98,
    steamRatingCount: 254000,
    steamRatingLabelRu: 'Крайне положительные',
    steamAppID: '1145360',
    releaseYear: 2020,
    hoursRemaining: 64,
    summaryRu:
      'Эталонный экшен-рогалик от Supergiant Games о побеге из подземного мира древнегреческих богов.',
    dealUrl: 'https://store.steampowered.com/app/1145360/',
  }),
  makeFallbackDeal({
    dealID: 'fb-doom-eternal',
    gameID: '201944',
    title: 'DOOM Eternal',
    storeID: '1',
    salePrice: 5.99,
    normalPrice: 39.99,
    dealRating: 9.3,
    metacriticScore: 88,
    steamRatingPercent: 91,
    steamRatingCount: 168000,
    steamRatingLabelRu: 'Очень положительные',
    steamAppID: '782330',
    releaseYear: 2020,
    hoursRemaining: 43,
    summaryRu:
      'Скоростной шутер с отточенной хореографией боя и безупречной оптимизацией на ПК.',
    dealUrl: 'https://store.steampowered.com/app/782330/',
  }),
  makeFallbackDeal({
    dealID: 'fb-divinity-os2',
    gameID: '169812',
    title: 'Divinity: Original Sin 2 — Definitive Edition',
    storeID: '7',
    salePrice: 13.49,
    normalPrice: 44.99,
    dealRating: 9.2,
    metacriticScore: 93,
    steamRatingPercent: 95,
    steamRatingCount: 162000,
    steamRatingLabelRu: 'Крайне положительные',
    steamAppID: '435150',
    releaseYear: 2017,
    hoursRemaining: 77,
    summaryRu:
      'Глубокая партийная RPG от Larian Studios с абсолютной свободой тактических решений.',
    dealUrl: 'https://www.gog.com/',
  }),
  makeFallbackDeal({
    dealID: 'fb-titanfall-2',
    gameID: '158301',
    title: 'Titanfall 2: Ultimate Edition',
    storeID: '1',
    salePrice: 2.99,
    normalPrice: 29.99,
    dealRating: 9.5,
    metacriticScore: 86,
    steamRatingPercent: 95,
    steamRatingCount: 194000,
    steamRatingLabelRu: 'Крайне положительные',
    steamAppID: '1237970',
    releaseYear: 2016,
    hoursRemaining: 39,
    summaryRu:
      'Образцовая одиночная кампания научно-фантастического шутера с изобретательными механиками уровней.',
    dealUrl: 'https://store.steampowered.com/app/1237970/',
  }),
  makeFallbackDeal({
    dealID: 'fb-death-stranding',
    gameID: '234889',
    title: 'DEATH STRANDING DIRECTOR’S CUT',
    storeID: '25',
    salePrice: 15.99,
    normalPrice: 39.99,
    dealRating: 9.0,
    metacriticScore: 85,
    steamRatingPercent: 92,
    steamRatingCount: 28000,
    steamRatingLabelRu: 'Очень положительные',
    steamAppID: '1850570',
    releaseYear: 2022,
    hoursRemaining: 88,
    summaryRu:
      'Режиссёрская версия философской приключенческой игры Хидэо Кодзимы с новыми миссиями и техникой.',
    dealUrl: 'https://store.epicgames.com/',
  }),
  makeFallbackDeal({
    dealID: 'fb-portal-2',
    gameID: '90211',
    title: 'Portal 2',
    storeID: '1',
    salePrice: 0.99,
    normalPrice: 9.99,
    dealRating: 9.6,
    metacriticScore: 95,
    steamRatingPercent: 98,
    steamRatingCount: 356000,
    steamRatingLabelRu: 'Крайне положительные',
    steamAppID: '620',
    releaseYear: 2011,
    hoursRemaining: 52,
    summaryRu:
      'Классическая головоломка Valve с искромётным сценарием, идеальной физикой и кооперативом.',
    dealUrl: 'https://store.steampowered.com/app/620/',
  }),
  makeFallbackDeal({
    dealID: 'fb-batman-arkham',
    gameID: '144920',
    title: 'Batman: Arkham Knight',
    storeID: '25',
    salePrice: 1.99,
    normalPrice: 19.99,
    dealRating: 9.1,
    metacriticScore: 87,
    steamRatingPercent: 91,
    steamRatingCount: 84000,
    steamRatingLabelRu: 'Очень положительные',
    steamAppID: '208650',
    releaseYear: 2015,
    hoursRemaining: 64,
    summaryRu:
      'Финал трилогии о Тёмном рыцаре в открытом Готэме с кинематографичной постановкой.',
    dealUrl: 'https://store.epicgames.com/',
  }),
];
