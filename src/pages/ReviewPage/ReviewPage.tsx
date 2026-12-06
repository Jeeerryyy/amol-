import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  MessageSquare,
  RotateCw,
  Sparkles,
  Star,
} from 'lucide-react';
import { REVIEW_CONFIG, ReviewOption } from '../../../review.config.js';
import { buildLocalDraft } from '../../../reviewTemplates.js';
import { apiUrl } from '../../utils/api';
import { Button, ButtonLink } from '../../components/ui/Button';
import { PureVegBadge } from '../../components/ui/Display';
import {
  CoffeeCupDoodle,
  DosaDoodle,
  FriesDoodle,
  HandiDoodle,
  VegBurgerDoodle,
} from '../../components/ui/Doodles';
import { cx } from '../../lib/hooks';
import { usePublicSite } from '../../lib/publicSite';
import { readPublicCache, writePublicCache } from '../../lib/swrCache';
import { fetchWithTimeout } from '../../utils/network';

const REVIEW_CONFIG_CACHE_KEY = 'review_config';

export const ReviewPage: React.FC = () => {
  usePublicSite('review', REVIEW_CONFIG.UI.pageTitle, undefined, true);
  const [stars, setStars] = useState<number>(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [reviewText, setReviewText] = useState<string>('');
  const [userEdited, setUserEdited] = useState<boolean>(false);
  const [isPolishing, setIsPolishing] = useState<boolean>(false);
  const [seed, setSeed] = useState<number>(() => Math.floor(Math.random() * 100000));
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [copiedToast, setCopiedToast] = useState<boolean>(false);

  const [reviewConfigData, setReviewConfigData] = useState<{
    googleReviewUrl: string;
    options: ReviewOption[];
  }>(() => {
    const cached = readPublicCache<{ googleReviewUrl: string; options: ReviewOption[] }>(REVIEW_CONFIG_CACHE_KEY);
    return cached?.options?.length
      ? cached
      : {
          googleReviewUrl: REVIEW_CONFIG.GOOGLE_REVIEW_URL,
          options: REVIEW_CONFIG.OPTIONS,
        };
  });

  const hasStartedRef = useRef<boolean>(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    const controller = new AbortController();
    fetchWithTimeout(apiUrl('/api/public/review-config'), { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.options?.length) {
          const next = {
            googleReviewUrl: data.googleReviewUrl || REVIEW_CONFIG.GOOGLE_REVIEW_URL,
            options: data.options,
          };
          setReviewConfigData(next);
          writePublicCache(REVIEW_CONFIG_CACHE_KEY, next);
        }
      })
      .catch(() => {
        // Fallback to cached / bundled REVIEW_CONFIG silently
      });
    return () => controller.abort();
  }, []);

  const abortControllerRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstTokenTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hardTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userEditedRef = useRef<boolean>(false);
  const previousReviewRef = useRef<string>('');

  useEffect(() => {
    userEditedRef.current = userEdited;
  }, [userEdited]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (firstTokenTimeoutRef.current) clearTimeout(firstTokenTimeoutRef.current);
      if (hardTimeoutRef.current) clearTimeout(hardTimeoutRef.current);
    };
  }, []);

  const requestAIPolish = useCallback(
    (currentStars: number, currentIds: string[], currentSeed: number) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      if (firstTokenTimeoutRef.current) clearTimeout(firstTokenTimeoutRef.current);
      if (hardTimeoutRef.current) clearTimeout(hardTimeoutRef.current);

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsPolishing(true);

      let hasReceivedFirstToken = false;
      let accumulatedText = '';

      firstTokenTimeoutRef.current = setTimeout(() => {
        if (!hasReceivedFirstToken) {
          controller.abort();
          setIsPolishing(false);
        }
      }, REVIEW_CONFIG.FIRST_TOKEN_TIMEOUT_MS);

      hardTimeoutRef.current = setTimeout(() => {
        controller.abort();
        setIsPolishing(false);
      }, REVIEW_CONFIG.HARD_TIMEOUT_MS);

      fetch(apiUrl(REVIEW_CONFIG.API_ENDPOINT), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stars: currentStars,
          selectedIds: currentIds,
          seed: currentSeed,
          previousReview: previousReviewRef.current || undefined,
        }),
        signal: controller.signal,
      })
        .then(async (res) => {
          if (!res.ok) {
            setIsPolishing(false);
            return;
          }
          const reader = res.body?.getReader();
          if (!reader) {
            setIsPolishing(false);
            return;
          }
          const decoder = new TextDecoder('utf-8');
          let buffer = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith('data: ')) continue;
              const dataStr = trimmed.slice(6).trim();
              if (dataStr === '[DONE]') {
                setIsPolishing(false);
                return;
              }
              try {
                const parsed = JSON.parse(dataStr);
                if (parsed.fullText && !userEditedRef.current) {
                  setReviewText(parsed.fullText);
                } else if (parsed.text || parsed.delta) {
                  if (!hasReceivedFirstToken) {
                    hasReceivedFirstToken = true;
                    if (firstTokenTimeoutRef.current) {
                      clearTimeout(firstTokenTimeoutRef.current);
                      firstTokenTimeoutRef.current = null;
                    }
                  }
                  accumulatedText += parsed.text || parsed.delta;
                  if (!userEditedRef.current) setReviewText(accumulatedText);
                }
              } catch {
                // Ignore partial JSON lines
              }
            }
          }
          setIsPolishing(false);
        })
        .catch(() => {
          setIsPolishing(false);
        })
        .finally(() => {
          if (firstTokenTimeoutRef.current) {
            clearTimeout(firstTokenTimeoutRef.current);
            firstTokenTimeoutRef.current = null;
          }
          if (hardTimeoutRef.current) {
            clearTimeout(hardTimeoutRef.current);
            hardTimeoutRef.current = null;
          }
          if (abortControllerRef.current === controller) {
            abortControllerRef.current = null;
          }
        });
    },
    []
  );

  const handleStarSelect = (rating: number) => {
    setStars(rating);

    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      fetch(apiUrl('/api/public/review-events'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'started', stars: rating }),
      }).catch(() => {});
    }

    let updatedIds = selectedIds;
    if (rating <= 3) {
      const allowed = new Set(
        reviewConfigData.options
          .filter((o: ReviewOption) => !o.positiveOnly)
          .map((o: ReviewOption) => o.id)
      );
      updatedIds = selectedIds.filter((id) => allowed.has(id));
      setSelectedIds(updatedIds);
    }

    if (!userEdited) {
      setReviewText(buildLocalDraft(rating, updatedIds, seed, reviewConfigData.options));
    }

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      requestAIPolish(rating, updatedIds, seed);
    }, REVIEW_CONFIG.DEBOUNCE_MS);
  };

  const handleOptionToggle = (optionId: string) => {
    const isSelected = selectedIds.includes(optionId);
    const updated = isSelected
      ? selectedIds.filter((id) => id !== optionId)
      : [...selectedIds, optionId];
    setSelectedIds(updated);

    if (!userEdited) {
      setReviewText(buildLocalDraft(stars, updated, seed, reviewConfigData.options));
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        requestAIPolish(stars, updated, seed);
      }, REVIEW_CONFIG.DEBOUNCE_MS);
    }
  };

  const handleRegenerate = () => {
    const newSeed = Math.floor(Math.random() * 100000);
    setSeed(newSeed);
    previousReviewRef.current = reviewText;
    setUserEdited(false);
    userEditedRef.current = false;
    setReviewText(buildLocalDraft(stars, selectedIds, newSeed, reviewConfigData.options));
    requestAIPolish(stars, selectedIds, newSeed);
  };

  const copyToClipboard = async (text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2500);
    } catch {
      // Ignore clipboard failures cleanly
    }
  };

  const handleSubmit = async () => {
    const textToSubmit =
      reviewText.trim() ||
      buildLocalDraft(stars, selectedIds, seed, reviewConfigData.options);

    // Open Google Review synchronously on direct user click before async work so popup blockers never intercept it
    window.open(reviewConfigData.googleReviewUrl, '_blank', 'noopener,noreferrer');

    const params = new URLSearchParams({
      type: 'submitted',
      stars: String(stars),
      optionIds: selectedIds.join(','),
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(apiUrl('/api/public/review-events'), params);
    } else {
      fetch(apiUrl('/api/public/review-events'), {
        method: 'POST',
        body: params,
        keepalive: true,
      }).catch(() => {});
    }

    await copyToClipboard(textToSubmit);
    setIsSubmitted(true);
  };

  const availableOptions: ReviewOption[] =
    stars <= 3
      ? reviewConfigData.options.filter((opt: ReviewOption) => !opt.positiveOnly)
      : reviewConfigData.options;

  return (
    <div id="review-page" className="min-h-screen bg-cream text-roast">
      {/* Standalone Top Brand Bar + Compact Scallop Header (no global Navbar/Footer) */}
      <header
        className="on-ink scallop doodles-dark relative overflow-hidden bg-roast pt-5 pb-12 text-cream sm:pt-6 sm:pb-14"
        style={{ '--scallop': 'var(--color-cream)' } as React.CSSProperties}
      >
        <div className="container-page relative z-10">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <a href="/" className="inline-flex shrink-0 items-center gap-2 sm:gap-2.5" aria-label="Amol Veg Resto Home">
              <img
                src="/logo.webp"
                alt="Amol Veg Resto Logo"
                width={44}
                height={44}
                className="round size-9 shrink-0 rounded-full border border-cream/25 object-contain sm:size-11"
              />
              <span className="font-display text-[16px] leading-none font-bold tracking-[-0.02em] whitespace-nowrap text-cream lowercase sm:text-[22px]">
                amol veg resto
              </span>
            </a>

            <ButtonLink
              to="/"
              variant="cream"
              size="sm"
              className="h-9 px-3 text-[11.5px] sm:h-10 sm:px-4 sm:text-[15px]"
              icon={<ArrowLeft aria-hidden />}
            >
              <span className="sm:hidden">Website</span>
              <span className="hidden sm:inline">Back to Website</span>
            </ButtonLink>
          </div>

          <div className="mt-8 text-center sm:mt-10">
            <h1 className="display hero-poster-on-dark mx-auto max-w-[820px] text-[clamp(38px,5.6vw,64px)]">
              Share Your Review
            </h1>
            <p className="mx-auto mt-3.5 max-w-[580px] text-[15px] leading-relaxed font-medium text-on-ink-muted sm:text-[17px]">
              Tap your rating and what stood out today — we&apos;ll help draft a quick, genuine Google review in one click.
            </p>
          </div>
        </div>

        <DosaDoodle className="pointer-events-none absolute top-24 left-[5%] hidden size-14 -rotate-12 text-cream/15 lg:block" />
        <VegBurgerDoodle className="pointer-events-none absolute right-[6%] bottom-12 hidden size-14 rotate-12 text-cream/15 lg:block" />
        <FriesDoodle className="pointer-events-none absolute bottom-10 left-[9%] hidden size-12 rotate-6 text-cream/12 xl:block" />
        <HandiDoodle className="pointer-events-none absolute top-24 right-[10%] hidden size-12 -rotate-6 text-cream/12 xl:block" />
        <CoffeeCupDoodle className="pointer-events-none absolute top-40 left-[14%] hidden size-10 rotate-12 text-cream/10 xl:block" />
      </header>

      <main className="container-page py-8 sm:py-14">
        <div className="mx-auto max-w-[680px] rounded-[var(--radius-xl)] border-2 border-roast bg-white p-4 shadow-[var(--shadow-hard-lg)] sm:p-10">
          {isSubmitted ? (
            <div className="flex flex-col items-center text-center">
              <div className="round inline-flex size-16 items-center justify-center rounded-full border-2 border-roast bg-orange text-roast shadow-[var(--shadow-hard-sm)]">
                <Check className="size-8" strokeWidth={3} aria-hidden />
              </div>

              <h2 className="display mt-5 text-[36px] text-roast sm:text-[42px]">
                {REVIEW_CONFIG.UI.reviewCopiedState.heading}
              </h2>
              <p className="mt-2.5 max-w-[480px] text-[15px] leading-relaxed font-medium text-muted">
                {REVIEW_CONFIG.UI.reviewCopiedState.instructions}
              </p>

              <div className="mt-6 w-full rounded-[var(--radius-md)] border-2 border-roast bg-sand p-5 text-left">
                <div className="flex items-center justify-between gap-2">
                  <span className="condensed text-[14px] text-orange-text">Your Copied Review</span>
                  <div className="flex items-center gap-1" aria-label={`${stars} stars`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={cx(
                          'size-4',
                          i < stars ? 'fill-[#F5B31B] text-roast' : 'fill-transparent text-muted/40'
                        )}
                        aria-hidden
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-3 text-[15px] leading-relaxed font-semibold text-roast">
                  {reviewText}
                </p>
              </div>

              <div className="mt-6 flex w-full flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
                <Button
                  variant="primary"
                  size="md"
                  iconRight={<ExternalLink aria-hidden />}
                  onClick={() =>
                    window.open(reviewConfigData.googleReviewUrl, '_blank', 'noopener,noreferrer')
                  }
                >
                  {REVIEW_CONFIG.UI.reviewCopiedState.openGoogleAgainText}
                </Button>
                <Button
                  variant="cream"
                  size="md"
                  icon={copiedToast ? <Check aria-hidden /> : <Copy aria-hidden />}
                  onClick={() => copyToClipboard(reviewText)}
                >
                  {copiedToast
                    ? REVIEW_CONFIG.UI.reviewCopiedState.copiedSuccessToast
                    : REVIEW_CONFIG.UI.reviewCopiedState.copyAgainText}
                </Button>
              </div>

              <button
                type="button"
                onClick={() => setIsSubmitted(false)}
                className="mt-5 text-[14px] font-bold text-orange-text underline hover:text-roast"
              >
                Edit review or try again
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-7">
              {/* Step 1: Stars (keeps star-btn class hook for smoke test) */}
              <div className="text-center">
                <div className="mb-3 flex justify-center">
                  <PureVegBadge label="Amol Veg Resto · Solapur" />
                </div>
                <h2 className="display text-[32px] text-roast sm:text-[38px]">
                  {REVIEW_CONFIG.UI.ratingHeading}
                </h2>

                <div
                  className="mt-5 flex items-center justify-center gap-1.5 sm:gap-3"
                  role="radiogroup"
                  aria-label="Star rating out of 5"
                >
                  {[1, 2, 3, 4, 5].map((val) => {
                    const isSelected = stars >= val;
                    return (
                      <button
                        key={val}
                        type="button"
                        role="radio"
                        aria-checked={stars === val}
                        aria-label={`${val} star${val > 1 ? 's' : ''}`}
                        title={`${val} star${val > 1 ? 's' : ''}`}
                        onClick={() => handleStarSelect(val)}
                        className={cx(
                          'star-btn round inline-flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-roast transition-transform duration-150 hov:scale-110 prs:scale-95 sm:size-13',
                          isSelected
                            ? 'bg-orange text-roast shadow-[var(--shadow-hard-sm)]'
                            : 'bg-sand text-muted hov:border-orange'
                        )}
                      >
                        <Star
                          className={cx(
                            'size-5 transition-colors sm:size-7',
                            isSelected ? 'fill-[#FFF8F0] text-roast' : 'fill-transparent'
                          )}
                          strokeWidth={2.2}
                          aria-hidden
                        />
                      </button>
                    );
                  })}
                </div>

                <p aria-live="polite" className="condensed mt-3 min-h-[24px] text-[16px] text-orange-text">
                  {stars > 0
                    ? REVIEW_CONFIG.STAR_LABELS[stars - 1]
                    : 'Tap a star rating above to start'}
                </p>
              </div>

              {/* Step 2: Fixed Uniform Options Grid (.option-chip preserved; zero reflow on toggle) */}
              {stars > 0 && (
                <div className="border-t-2 border-latte pt-6">
                  <h3 className="condensed min-h-[24px] text-[18px] text-roast sm:text-[20px]">
                    {stars >= 4
                      ? REVIEW_CONFIG.UI.positiveAspectsHeading
                      : REVIEW_CONFIG.UI.improveAspectsHeading}
                  </h3>

                  <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {availableOptions.map((opt) => {
                      const pressed = selectedIds.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={pressed}
                          onClick={() => handleOptionToggle(opt.id)}
                          className={cx(
                            'option-chip flex min-h-[46px] w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] border-2 px-3 py-2 text-left text-[13px] font-bold transition-colors duration-150 sm:text-[13.5px]',
                            pressed
                              ? 'on-ink border-roast bg-roast text-cream shadow-[var(--shadow-hard-xs)]'
                              : 'border-roast/25 bg-sand text-roast hov:border-roast'
                          )}
                        >
                          <span className="min-w-0 flex-1 leading-tight">{opt.label}</span>
                          <span
                            className={cx(
                              'inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors',
                              pressed
                                ? 'border-orange bg-orange text-roast'
                                : 'border-roast/25 bg-white/80 text-transparent'
                            )}
                            aria-hidden
                          >
                            <Check className="size-3" strokeWidth={3} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 3: Textarea (.review-textarea preserved) */}
              {stars > 0 && (
                <div className="border-t-2 border-latte pt-6">
                  <div className="flex items-start justify-between gap-2 sm:items-center">
                    <label
                      htmlFor="review-textarea"
                      className="condensed inline-flex min-w-0 items-center gap-1.5 text-[14px] leading-tight text-roast sm:gap-2 sm:text-[18px]"
                    >
                      <MessageSquare className="size-4 shrink-0 text-orange-text" aria-hidden />
                      <span className="leading-tight">{REVIEW_CONFIG.UI.reviewBoxLabel}</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleRegenerate}
                      className="condensed inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-xs)] border-2 border-roast bg-sand px-3 py-1 text-[12.5px] text-roast transition-colors hov:bg-orange sm:text-[13px]"
                    >
                      <RotateCw className={cx('size-3.5', isPolishing && 'animate-spin')} aria-hidden />
                      <span>{REVIEW_CONFIG.UI.regenerateButtonText}</span>
                    </button>
                  </div>

                  {/* Reserved status line prevents AI polishing indicator from shifting layout */}
                  <div className="mt-1.5 flex min-h-[20px] items-center text-[12px] font-semibold">
                    {isPolishing ? (
                      <span aria-live="polite" className="inline-flex items-center gap-1.5 font-bold text-orange-text">
                        <Sparkles className="size-3.5 animate-spin" aria-hidden />
                        <span>{REVIEW_CONFIG.UI.polishingIndicator}</span>
                      </span>
                    ) : userEdited ? (
                      <span className="text-muted">
                        Custom edit mode enabled (automatic AI rewrites paused).
                      </span>
                    ) : (
                      <span className="text-muted">
                        Tap options above to tailor your draft, or edit directly.
                      </span>
                    )}
                  </div>

                  <textarea
                    id="review-textarea"
                    rows={4}
                    value={reviewText}
                    onChange={(e) => {
                      setReviewText(e.target.value);
                      setUserEdited(true);
                      userEditedRef.current = true;
                    }}
                    placeholder={REVIEW_CONFIG.UI.reviewPlaceholder}
                    className="review-textarea mt-2 w-full rounded-[var(--radius-md)] border-2 border-roast/30 bg-cream px-3.5 py-3 text-[15px] leading-relaxed font-medium text-roast focus:border-roast focus:shadow-[var(--shadow-hard-sm)] focus:outline-none sm:px-4 sm:text-[16px]"
                  />

                  <div className="mt-6 flex flex-col items-stretch gap-2.5">
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={handleSubmit}
                      iconRight={<ExternalLink aria-hidden />}
                      className="w-full"
                    >
                      {REVIEW_CONFIG.UI.submitButtonText}
                    </Button>
                    <p className="text-center text-[13px] font-medium text-muted">
                      {REVIEW_CONFIG.UI.submitDisclaimer}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default ReviewPage;
