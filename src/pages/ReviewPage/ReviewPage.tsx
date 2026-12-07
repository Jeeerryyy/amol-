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
import { cx } from '../../lib/hooks';
import { usePublicSite } from '../../lib/publicSite';
import { readPublicCache, writePublicCache } from '../../lib/swrCache';
import { fetchWithTimeout } from '../../utils/network';

const REVIEW_CONFIG_CACHE_KEY = 'review_config';
const CLIPBOARD_ASYNC_TIMEOUT_MS = 800;

/**
 * Copies text synchronously within the active user gesture before focus leaves the page.
 * Configures an off-screen textarea tuned for iOS Safari, Android Chrome, and desktop browsers.
 */
function copyTextSynchronously(text: string): boolean {
  if (typeof document === 'undefined' || !document.body) return false;

  const prevActive =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.readOnly = true;
  textarea.tabIndex = -1;
  textarea.setAttribute('aria-hidden', 'true');
  // Keep inside viewport with >=16px font so iOS Safari never zooms or skips off-screen selection
  textarea.style.cssText =
    'position:fixed;top:0;left:0;width:2em;height:2em;padding:0;border:none;outline:none;box-shadow:none;background:transparent;opacity:0.0001;pointer-events:none;font-size:16px;';

  let copied = false;
  try {
    document.body.appendChild(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    copied = document.execCommand('copy') === true;

    // Fallback Range selection for stricter iOS Safari builds where readOnly blocks execCommand
    if (!copied && typeof document.createRange === 'function') {
      textarea.readOnly = false;
      textarea.contentEditable = 'true';
      const range = document.createRange();
      range.selectNodeContents(textarea);
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
        textarea.setSelectionRange(0, text.length);
        copied = document.execCommand('copy') === true;
        selection.removeAllRanges();
      }
      textarea.readOnly = true;
    }
  } catch {
    copied = false;
  } finally {
    if (textarea.parentNode) {
      textarea.parentNode.removeChild(textarea);
    }
    if (prevActive && prevActive !== textarea && typeof prevActive.focus === 'function') {
      try {
        prevActive.focus({ preventScroll: true });
      } catch {
        // Ignore focus restoration errors
      }
    }
  }

  return copied;
}

/**
 * Starts both a synchronous gesture copy and an Async Clipboard API write immediately
 * before focus leaves the page, reporting whether at least one mechanism succeeded.
 */
function startClipboardCopy(text: string): {
  syncCopied: boolean;
  resultPromise: Promise<boolean>;
} {
  const syncCopied = copyTextSynchronously(text);

  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    return { syncCopied, resultPromise: Promise.resolve(syncCopied) };
  }

  const asyncWritePromise = navigator.clipboard.writeText(text).then(
    () => true,
    () => false
  );
  const boundedAsyncPromise = Promise.race([
    asyncWritePromise,
    new Promise<boolean>((resolve) => {
      setTimeout(() => resolve(false), CLIPBOARD_ASYNC_TIMEOUT_MS);
    }),
  ]);

  return {
    syncCopied,
    resultPromise: boundedAsyncPromise.then((asyncCopied) => syncCopied || asyncCopied),
  };
}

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
  const [copyFailed, setCopyFailed] = useState<boolean>(false);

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
  const copiedToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reviewPreviewRef = useRef<HTMLParagraphElement | null>(null);
  const userEditedRef = useRef<boolean>(false);
  const previousReviewRef = useRef<string>('');

  useEffect(() => {
    userEditedRef.current = userEdited;
  }, [userEdited]);

  const cancelPendingPolish = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (firstTokenTimeoutRef.current) {
      clearTimeout(firstTokenTimeoutRef.current);
      firstTokenTimeoutRef.current = null;
    }
    if (hardTimeoutRef.current) {
      clearTimeout(hardTimeoutRef.current);
      hardTimeoutRef.current = null;
    }
    setIsPolishing(false);
  }, []);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (firstTokenTimeoutRef.current) clearTimeout(firstTokenTimeoutRef.current);
      if (hardTimeoutRef.current) clearTimeout(hardTimeoutRef.current);
      if (copiedToastTimerRef.current) clearTimeout(copiedToastTimerRef.current);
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
    window.AmolHaptics?.star(rating);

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
    window.AmolHaptics?.toggle();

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

  const showCopiedToast = useCallback(() => {
    setCopiedToast(true);
    if (copiedToastTimerRef.current) clearTimeout(copiedToastTimerRef.current);
    copiedToastTimerRef.current = setTimeout(() => {
      setCopiedToast(false);
      copiedToastTimerRef.current = null;
    }, 2500);
  }, []);

  const copyToClipboard = useCallback(
    async (text: string): Promise<boolean> => {
      const { syncCopied, resultPromise } = startClipboardCopy(text);
      const copied = syncCopied ? true : await resultPromise;
      setCopyFailed(!copied);
      if (copied) {
        showCopiedToast();
      }
      return copied;
    },
    [showCopiedToast]
  );

  const handleSubmit = async () => {
    const textToSubmit =
      reviewText.trim() ||
      buildLocalDraft(stars, selectedIds, seed, reviewConfigData.options);

    cancelPendingPolish();
    if (reviewText !== textToSubmit) {
      setReviewText(textToSubmit);
    }

    // Copy synchronously BEFORE window.open() and haptics so focus & activation stay on this page
    const { syncCopied, resultPromise } = startClipboardCopy(textToSubmit);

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

    // Open Google Review synchronously inside the user gesture so popup blockers never intercept it
    window.open(reviewConfigData.googleReviewUrl, '_blank', 'noopener,noreferrer');
    window.AmolHaptics?.success();

    if (syncCopied) {
      setCopyFailed(false);
      showCopiedToast();
      setIsSubmitted(true);
      return;
    }

    const copied = await resultPromise;
    setCopyFailed(!copied);
    if (copied) {
      showCopiedToast();
    }
    setIsSubmitted(true);
  };

  const availableOptions: ReviewOption[] =
    stars <= 3
      ? reviewConfigData.options.filter((opt: ReviewOption) => !opt.positiveOnly)
      : reviewConfigData.options;

  return (
    <div id="review-page" className="min-h-screen bg-cream text-roast">
      {/* Standalone Top Brand Bar + Logo Maroon-Brown Header with Scallop & Food Pattern */}
      <header
        className="on-ink scallop pattern-food-dark relative overflow-hidden bg-maroon pt-6 pb-16 text-on-ink sm:pt-7 sm:pb-20"
        style={{ ['--scallop' as string]: 'var(--ds-bg-canvas)' }}
      >
        <div className="container-page relative z-10">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <a href="/" className="inline-flex shrink-0 items-center gap-2 sm:gap-2.5" aria-label="Amol Veg Resto Home">
              <img
                src="/logo.webp"
                alt="Amol Veg Resto Logo"
                width={42}
                height={42}
                className="round size-9 shrink-0 rounded-full border border-cream/25 object-contain sm:size-10"
              />
              <span className="font-display text-[19px] leading-none font-semibold tracking-[-0.015em] whitespace-nowrap text-cream sm:text-[23px]">
                Amol Veg Resto
              </span>
            </a>

            <ButtonLink
              to="/"
              variant="cream"
              size="sm"
              className="h-9 px-3.5 text-[12.5px] sm:h-10 sm:px-4.5 sm:text-[13.5px]"
              icon={<ArrowLeft aria-hidden />}
            >
              <span className="sm:hidden">Website</span>
              <span className="hidden sm:inline">Back to Website</span>
            </ButtonLink>
          </div>

          <div className="mt-8 text-center sm:mt-10">
            <p className="eyebrow mb-2.5 text-brand-orange-on-dark">Guest Feedback &middot; Solapur</p>
            <h1 className="display mx-auto max-w-[820px] text-[clamp(36px,5.2vw,58px)] text-cream">
              Share Your Review
            </h1>
            <p className="mx-auto mt-3.5 max-w-[560px] text-[15px] leading-relaxed font-normal text-on-ink-muted sm:text-[16.5px]">
              Tap your rating and what stood out today — we&apos;ll help draft a quick, genuine Google review in one click.
            </p>
          </div>
        </div>
      </header>

      <main className="container-page py-10 sm:py-16">
        <div className="mx-auto max-w-[680px] rounded-[var(--radius-lg)] border border-latte bg-white p-5 shadow-[var(--shadow-card)] sm:p-10">
          {isSubmitted ? (
            <div className="review-success-card flex flex-col items-center text-center">
              <div
                className={cx(
                  'round inline-flex size-15 items-center justify-center rounded-full border shadow-[var(--shadow-xs)]',
                  copyFailed
                    ? 'border-brand-orange/35 bg-brand-orange-soft text-brand-orange-ink'
                    : 'border-leaf/25 bg-[#EBF4EE] text-leaf'
                )}
              >
                {copyFailed ? (
                  <Copy className="size-7" strokeWidth={2.2} aria-hidden />
                ) : (
                  <Check className="size-7" strokeWidth={2.4} aria-hidden />
                )}
              </div>

              <h2 className="success-heading display mt-5 text-[34px] text-roast sm:text-[40px]">
                {copyFailed
                  ? 'Copy your review'
                  : REVIEW_CONFIG.UI.reviewCopiedState.heading}
              </h2>
              <p className="mt-2.5 max-w-[480px] text-[15px] leading-relaxed font-normal text-muted">
                {copyFailed
                  ? 'Auto-copy was blocked by your browser. Tap Copy review below, then paste it on Google.'
                  : REVIEW_CONFIG.UI.reviewCopiedState.instructions}
              </p>

              <div className="mt-6 w-full rounded-[var(--radius-md)] border border-latte bg-cream p-5 text-left">
                <div className="flex items-center justify-between gap-2">
                  <span className="eyebrow text-brand-orange-ink">
                    {copyFailed ? 'Your Ready Review' : 'Your Copied Review'}
                  </span>
                  <div className="flex items-center gap-1" aria-label={`${stars} stars`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={cx(
                          'size-4',
                          i < stars ? 'fill-brand-orange text-brand-orange' : 'fill-transparent text-muted/35'
                        )}
                        aria-hidden
                      />
                    ))}
                  </div>
                </div>
                <p
                  ref={reviewPreviewRef}
                  className="mt-3 select-text text-[15px] leading-relaxed font-normal text-roast"
                >
                  {reviewText}
                </p>
              </div>

              <div className="mt-6 flex w-full flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
                <Button
                  variant={copyFailed ? 'cream' : 'primary'}
                  size="md"
                  iconRight={<ExternalLink aria-hidden />}
                  onClick={() =>
                    window.open(reviewConfigData.googleReviewUrl, '_blank', 'noopener,noreferrer')
                  }
                >
                  {REVIEW_CONFIG.UI.reviewCopiedState.openGoogleAgainText}
                </Button>
                <Button
                  variant={copyFailed ? 'primary' : 'cream'}
                  size="md"
                  icon={copiedToast ? <Check aria-hidden /> : <Copy aria-hidden />}
                  onClick={async () => {
                    const copied = await copyToClipboard(reviewText);
                    if (copied) {
                      window.AmolHaptics?.success();
                    } else if (reviewPreviewRef.current && window.getSelection) {
                      const selection = window.getSelection();
                      if (selection) {
                        const range = document.createRange();
                        range.selectNodeContents(reviewPreviewRef.current);
                        selection.removeAllRanges();
                        selection.addRange(range);
                      }
                    }
                  }}
                >
                  {copiedToast
                    ? REVIEW_CONFIG.UI.reviewCopiedState.copiedSuccessToast
                    : copyFailed
                      ? 'Copy review'
                      : REVIEW_CONFIG.UI.reviewCopiedState.copyAgainText}
                </Button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCopyFailed(false);
                  setCopiedToast(false);
                  setIsSubmitted(false);
                }}
                className="mt-5 text-[14px] font-medium text-maroon underline hover:text-brand-orange-ink"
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
                <h2 className="display text-[30px] text-roast sm:text-[36px]">
                  {REVIEW_CONFIG.UI.ratingHeading}
                </h2>

                <div
                  className="mt-5 flex items-center justify-center gap-2 sm:gap-3"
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
                          'star-btn round inline-flex size-11 shrink-0 items-center justify-center rounded-full border transition-[transform,background-color,border-color,color] duration-[120ms] ease-[var(--ease-out)] hov:scale-105 prs:scale-[0.97] prs:duration-[80ms] sm:size-13',
                          isSelected
                            ? 'border-brand-orange/45 bg-brand-orange-soft text-brand-orange shadow-[var(--shadow-card)]'
                            : 'border-latte bg-cream text-muted hov:border-stone'
                        )}
                      >
                        <Star
                          className={cx(
                            'size-5 transition-colors sm:size-6',
                            isSelected ? 'fill-brand-orange text-brand-orange' : 'fill-transparent'
                          )}
                          strokeWidth={1.9}
                          aria-hidden
                        />
                      </button>
                    );
                  })}
                </div>

                <p aria-live="polite" className="eyebrow mt-3.5 min-h-[20px] text-brand-orange-ink">
                  {stars > 0
                    ? REVIEW_CONFIG.STAR_LABELS[stars - 1]
                    : 'Tap a star rating above to start'}
                </p>
              </div>

              {/* Step 2: Fixed Uniform Options Grid (.option-chip preserved; zero reflow on toggle) */}
              {stars > 0 && (
                <div className="border-t border-latte pt-6">
                  <h3 className="font-sans min-h-[24px] text-[15px] font-semibold text-roast sm:text-[16px]">
                    {stars >= 4
                      ? REVIEW_CONFIG.UI.positiveAspectsHeading
                      : REVIEW_CONFIG.UI.improveAspectsHeading}
                  </h3>

                  <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {availableOptions.map((opt) => {
                      const pressed = selectedIds.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={pressed}
                          onClick={() => handleOptionToggle(opt.id)}
                          className={cx(
                            'option-chip flex min-h-[46px] w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] border px-3.5 py-2 text-left text-[13px] font-medium transition-[transform,background-color,border-color,color] duration-[120ms] ease-[var(--ease-out)] prs:scale-[0.97] prs:duration-[80ms] sm:text-[13.5px]',
                            pressed
                              ? 'on-ink border-maroon bg-maroon text-on-ink shadow-[var(--shadow-xs)]'
                              : 'border-latte bg-cream text-roast hov:border-stone hov:bg-sand'
                          )}
                        >
                          <span className="min-w-0 flex-1 leading-tight">{opt.label}</span>
                          <span
                            className={cx(
                              'inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors',
                              pressed
                                ? 'border-brand-orange bg-brand-orange text-white'
                                : 'border-latte bg-white text-transparent'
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
                <div className="border-t border-latte pt-6">
                  <div className="flex items-start justify-between gap-2 sm:items-center">
                    <label
                      htmlFor="review-textarea"
                      className="font-sans inline-flex min-w-0 items-center gap-2 text-[14.5px] font-semibold leading-tight text-roast sm:text-[15.5px]"
                    >
                      <MessageSquare className="size-4 shrink-0 text-brand-orange-ink" aria-hidden />
                      <span className="leading-tight">{REVIEW_CONFIG.UI.reviewBoxLabel}</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleRegenerate}
                      className="btn-regenerate round inline-flex shrink-0 items-center gap-1.5 rounded-full border border-latte bg-cream px-3.5 py-1.5 text-[12.5px] font-medium text-roast transition-colors hov:border-maroon hov:bg-maroon hov:text-on-ink"
                    >
                      <RotateCw className={cx('size-3.5', isPolishing && 'animate-spin')} aria-hidden />
                      <span>{REVIEW_CONFIG.UI.regenerateButtonText}</span>
                    </button>
                  </div>

                  {/* Reserved status line prevents AI polishing indicator from shifting layout */}
                  <div className="mt-2 flex min-h-[20px] items-center text-[12px] font-medium">
                    {isPolishing ? (
                      <span aria-live="polite" className="inline-flex items-center gap-1.5 font-semibold text-maroon">
                        <Sparkles className="size-3.5 animate-spin text-brand-orange-ink" aria-hidden />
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
                    className="review-textarea mt-2 w-full rounded-[var(--radius-md)] border border-latte bg-cream px-4 py-3 text-[15px] leading-relaxed font-normal text-roast transition-[border-color,box-shadow] focus:border-maroon focus:bg-white focus:shadow-[var(--focus-ring)] focus:outline-none sm:text-[15.5px]"
                  />

                  <div className="mt-6 flex flex-col items-stretch gap-2.5">
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={handleSubmit}
                      iconRight={<ExternalLink aria-hidden />}
                      className="btn-submit-review w-full"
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
