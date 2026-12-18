import React, { useEffect, useRef, useState } from 'react';
import { cx } from '../../lib/hooks';
import { optimizeImageUrl } from '../../utils/network';

interface SmartImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallbackSrc?: string;
  optimizeWidth?: number | null;
  containerClassName?: string;
  aspectRatio?: string;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  fallbackSrc = '/images/dish-placeholder.svg',
  optimizeWidth = 640,
  containerClassName,
  className,
  alt = '',
  loading = 'lazy',
  decoding = 'async',
  aspectRatio,
  onLoad,
  onError,
  ...rest
}) => {
  const resolved = optimizeImageUrl(src, optimizeWidth) || fallbackSrc;
  const [activeSrc, setActiveSrc] = useState(resolved);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setActiveSrc(resolved);
    setLoaded(false);
  }, [resolved]);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [activeSrc]);

  const hasFixedAspect = Boolean(aspectRatio || (containerClassName && /\baspect-/.test(containerClassName)));

  return (
    <div
      className={cx(
        'relative overflow-hidden bg-sand',
        !loaded && !hasFixedAspect && 'min-h-[120px]',
        containerClassName
      )}
      style={aspectRatio ? { aspectRatio } : undefined}
    >
      {!loaded && (
        <div
          aria-hidden="true"
          className="skeleton-shimmer pointer-events-none absolute inset-0"
        />
      )}
      <img
        ref={imgRef}
        src={activeSrc}
        alt={alt}
        loading={loading}
        decoding={decoding}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        onError={(e) => {
          if (activeSrc !== fallbackSrc) {
            setActiveSrc(fallbackSrc);
          } else {
            setLoaded(true);
          }
          onError?.(e);
        }}
        className={cx(
          'transition-opacity duration-[160ms] ease-[var(--ease-out)]',
          loaded ? 'opacity-100' : 'opacity-0',
          className
        )}
        {...rest}
      />
    </div>
  );
};
