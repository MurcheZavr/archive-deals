import { useEffect, useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import { resolveSteamAppIdQueued } from '../services/dealsApi';
import { buildSteamHeaderUrl } from '../utils/dealsLogic';

interface GameCoverProps {
  title: string;
  storeName: string;
  steamAppID?: string | null;
  coverUrl: string;
  thumbUrl: string;
  releaseYear?: number | null;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

export function GameCover({
  title,
  storeName,
  steamAppID = null,
  coverUrl,
  thumbUrl,
  releaseYear,
  className = '',
  imgClassName = '',
  priority = false,
}: GameCoverProps) {
  const [resolvedSteamUrl, setResolvedSteamUrl] = useState<string | null>(null);
  const [stage, setStage] = useState<'primary' | 'thumb' | 'fallback'>(() =>
    coverUrl ? 'primary' : thumbUrl ? 'thumb' : 'fallback',
  );

  // Reset stage when props change
  useEffect(() => {
    setResolvedSteamUrl(null);
    const hasSteamHd = Boolean(steamAppID) || coverUrl.includes('steamstatic.com');
    setStage(hasSteamHd ? 'primary' : thumbUrl ? 'thumb' : 'fallback');
  }, [coverUrl, thumbUrl, steamAppID]);

  // Background lookup for Steam AppID if missing (e.g., Epic / GOG deals)
  useEffect(() => {
    const alreadyHasSteamHd =
      Boolean(steamAppID) || coverUrl.includes('steamstatic.com');
    if (alreadyHasSteamHd || !title) {
      return;
    }

    let cancelled = false;
    void resolveSteamAppIdQueued(title).then((foundAppId) => {
      if (cancelled || !foundAppId) return;
      const hdUrl = buildSteamHeaderUrl(foundAppId);
      if (hdUrl) {
        setResolvedSteamUrl(hdUrl);
        setStage('primary');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [title, steamAppID, coverUrl]);

  const effectivePrimary = resolvedSteamUrl ?? coverUrl;
  const isThumbMode =
    stage === 'thumb' ||
    (stage === 'primary' && !resolvedSteamUrl && !steamAppID && !coverUrl.includes('steamstatic.com'));

  const activeSrc =
    stage === 'primary' ? effectivePrimary : stage === 'thumb' ? thumbUrl : '';

  const handleError = () => {
    if (stage === 'primary' && thumbUrl && thumbUrl !== activeSrc) {
      setStage('thumb');
    } else {
      setStage('fallback');
    }
  };

  return (
    <div
      className={`relative overflow-hidden bg-[#141417] select-none ${className}`}
    >
      {stage !== 'fallback' && activeSrc ? (
        isThumbMode ? (
          // Non-Steam thumbnail: blurred backdrop + crisp centered object-contain
          <>
            <img
              src={activeSrc}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              loading={priority ? 'eager' : 'lazy'}
              className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-45 blur-xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-black/35"
            />
            <img
              src={activeSrc}
              alt={title}
              referrerPolicy="no-referrer"
              loading={priority ? 'eager' : 'lazy'}
              onError={handleError}
              className={`relative z-10 h-full w-full object-contain p-1.5 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${imgClassName}`}
            />
          </>
        ) : (
          // Exact Steam 460x215 HD cover
          <img
            src={activeSrc}
            alt={title}
            referrerPolicy="no-referrer"
            loading={priority ? 'eager' : 'lazy'}
            onError={handleError}
            className={`h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${imgClassName}`}
          />
        )
      ) : (
        <div className="relative flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#18181C] via-[#101014] to-[#09090B] p-5 text-[#F5F5F7]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 80% 20%, rgba(200,169,106,0.28), transparent 55%)',
            }}
          />
          <div className="relative flex items-center justify-between text-[11px] tracking-[0.14em] text-[#C8A96A]">
            <span className="uppercase">{storeName}</span>
            {releaseYear ? (
              <span className="tabular-nums text-[#86868B]">{releaseYear}</span>
            ) : null}
          </div>
          <div className="relative flex items-end justify-between gap-3">
            <p className="line-clamp-2 text-base font-medium tracking-tight text-[#F5F5F7]">
              {title}
            </p>
            <Gamepad2 className="h-5 w-5 shrink-0 text-[#86868B]" aria-hidden="true" />
          </div>
        </div>
      )}
    </div>
  );
}
