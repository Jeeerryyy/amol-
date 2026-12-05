import { ArrowRight } from 'lucide-react';
import type { SignatureDish } from '../../data/amolData';
import { ButtonAnchor, ButtonLink } from './Button';
import { PureVegBadge } from './Display';
import { Modal } from './Overlay';
import { SmartImage } from './SmartImage';

export function DishModal({
  dish,
  onClose,
}: {
  dish: SignatureDish | null;
  onClose: () => void;
}) {
  return (
    <Modal
      open={!!dish}
      onClose={onClose}
      title={dish?.title ?? 'Signature Dish'}
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <ButtonLink to="/contact" variant="outline" size="sm" onClick={onClose}>
            Book Table / Parcel
          </ButtonLink>
          <ButtonAnchor
            href="/menu/"
            variant="primary"
            size="sm"
            iconRight={<ArrowRight aria-hidden />}
          >
            Browse Full 280+ Menu
          </ButtonAnchor>
        </div>
      }
    >
      {dish && (
        <div className="grid gap-6 sm:grid-cols-[1fr_1.15fr] sm:items-center">
          <div className="overflow-hidden rounded-[var(--radius-md)] border-2 border-roast bg-sand">
            <SmartImage
              src={dish.imageSrc || '/images/hero-dish-card.jpg'}
              alt={dish.title}
              loading="eager"
              optimizeWidth={720}
              containerClassName="aspect-square w-full"
              className="size-full object-cover"
            />
          </div>

          <div className="flex flex-col items-start gap-4">
            <PureVegBadge />

            <h3 className="display text-[28px] leading-tight text-roast sm:text-[32px]">
              {dish.title}
            </h3>

            {dish.price && (
              <p className="condensed text-[28px] font-bold text-orange-text">{dish.price}</p>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
