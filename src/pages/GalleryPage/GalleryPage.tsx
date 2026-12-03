import React, { useState, useEffect } from 'react';
import { siteConfig, GalleryPageItem } from '../../siteConfig';
import { PlaceholderImage } from '../../components/common/PlaceholderImage';
import {
  LayoutGrid,
  UtensilsCrossed,
  Store,
  Users,
  ConciergeBell,
  X,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  MapPin,
  Utensils,
} from 'lucide-react';
import { apiUrl } from '../../utils/api';
import './GalleryPage.css';

export const GalleryPage: React.FC = () => {
  const { galleryPage } = siteConfig;
  const [itemsList, setItemsList] = useState<GalleryPageItem[]>(galleryPage.items);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeLightboxIndex, setActiveLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);

    fetch(apiUrl('/api/public/gallery'))
      .then((res) => {
        if (!res.ok) throw new Error('API unavailable');
        return res.json();
      })
      .then((data: any[]) => {
        if (Array.isArray(data) && data.length > 0) {
          const mapped: GalleryPageItem[] = data.map((item) => ({
            id: item.id,
            title: item.alt_text || item.caption || 'Amol Veg Gallery',
            category: (item.category as any) || 'food',
            caption: item.caption || item.alt_text || '',
            imageSrc: item.url,
            aspect: item.aspect === 'wide' ? 'wide' : 'standard',
          }));
          setItemsList(mapped);
        }
      })
      .catch((err) => {
        console.warn('[GalleryPage] Using bundled fallback gallery:', err);
      });
  }, []);

  const filteredItems =
    activeCategory === 'all'
      ? itemsList
      : itemsList.filter((item) => item.category === activeCategory);

  const row1Items = itemsList.slice(0, 3);
  const row2Items = itemsList.slice(3, 7);
  const remainingItems = itemsList.slice(7);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeLightboxIndex === null) return;
      if (e.key === 'Escape') setActiveLightboxIndex(null);
      if (e.key === 'ArrowLeft') {
        setActiveLightboxIndex((prev) =>
          prev !== null ? (prev > 0 ? prev - 1 : filteredItems.length - 1) : null
        );
      }
      if (e.key === 'ArrowRight') {
        setActiveLightboxIndex((prev) =>
          prev !== null ? (prev < filteredItems.length - 1 ? prev + 1 : 0) : null
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeLightboxIndex, filteredItems.length]);

  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'grid':
        return LayoutGrid;
      case 'utensils':
        return UtensilsCrossed;
      case 'store':
        return Store;
      case 'users':
        return Users;
      case 'cloche':
        return ConciergeBell;
      default:
        return LayoutGrid;
    }
  };

  const openLightbox = (item: GalleryPageItem) => {
    const index = filteredItems.findIndex((i) => i.id === item.id);
    if (index !== -1) {
      setActiveLightboxIndex(index);
    }
  };

  const currentLightboxItem =
    activeLightboxIndex !== null ? filteredItems[activeLightboxIndex] : null;

  const renderGalleryCard = (item: GalleryPageItem, cardClass: string, eager = false) => (
    <article
      key={item.id}
      className={`gallery-card ${cardClass}`.trim()}
      onClick={() => openLightbox(item)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && openLightbox(item)}
      aria-label={`View photo: ${item.title}`}
    >
      <div className="gallery-card-inner">
        <div className="gallery-card-media">
          {item.imageSrc ? (
            <img
              src={item.imageSrc}
              alt={item.title}
              className="gallery-card-img"
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
            />
          ) : (
            <PlaceholderImage label={item.title} height="100%" />
          )}

          <div className="gallery-hover-overlay">
            <span className="overlay-zoom-btn">
              <Maximize2 size={15} />
              <span>Preview</span>
            </span>
          </div>
        </div>
      </div>
    </article>
  );

  return (
    <div className="gallery-subpage" id="gallery-page">
      <div className="container gallery-page-container">
        <header className="gallery-page-header">
          <h1 className="gallery-page-heading">
            {galleryPage.heading.prefix}{' '}
            <span className="text-orange">{galleryPage.heading.highlight}</span>
          </h1>

          <p className="gallery-page-subtitle">{galleryPage.subtitle}</p>
        </header>

        <nav
          className="gallery-filter-navbar"
          role="tablist"
          aria-label="Gallery category filters"
        >
          {galleryPage.categories.map((category) => {
            const Icon = getCategoryIcon(category.icon);
            const isActive = activeCategory === category.id;

            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`gallery-filter-pill ${isActive ? 'active' : ''}`}
                onClick={() => setActiveCategory(category.id)}
              >
                <Icon size={16} strokeWidth={2} className="pill-icon" />
                <span className="pill-label">{category.label}</span>
              </button>
            );
          })}
        </nav>

        <main className="gallery-display-stage">
          {activeCategory === 'all' ? (
            <div className="gallery-reference-layout">
              <div className="gallery-row gallery-row-top" aria-label="Featured gallery highlights">
                {row1Items.map((item) => renderGalleryCard(item, 'card-wide', true))}
              </div>

              <div className="gallery-row gallery-row-bottom" aria-label="Dining and kitchen gallery">
                {row2Items.map((item) => renderGalleryCard(item, 'card-standard', true))}
              </div>

              {remainingItems.length > 0 && (
                <div className="gallery-filtered-grid">
                  {remainingItems.map((item) => renderGalleryCard(item, ''))}
                </div>
              )}
            </div>
          ) : (
            <div className="gallery-filtered-grid">
              {filteredItems.map((item, idx) => renderGalleryCard(item, '', idx < 4))}
            </div>
          )}
        </main>

        <section className="gallery-experience-cta" aria-label="Visit us">
          <div className="experience-cta-content">
            <h2 className="experience-cta-title">Taste These Flavours in Person</h2>
            <p className="experience-cta-desc">
              Nothing compares to the aroma of fresh dosas and sambar served piping hot in Sakhar Peth, Solapur.
            </p>
            <div className="experience-cta-actions">
              <a href="/menu/" className="gallery-cta-btn-primary">
                <Utensils size={15} />
                <span>Explore Menu</span>
              </a>
              <a
                href={siteConfig.footer.visitUs.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="gallery-cta-btn-secondary"
              >
                <MapPin size={15} />
                <span>Get Directions</span>
              </a>
            </div>
          </div>
        </section>
      </div>

      {currentLightboxItem && (
        <div
          className="gallery-lightbox-backdrop"
          onClick={() => setActiveLightboxIndex(null)}
          role="dialog"
          aria-modal="true"
          aria-label={currentLightboxItem.title}
        >
          <div
            className="gallery-lightbox-content"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="lightbox-close-btn"
              onClick={() => setActiveLightboxIndex(null)}
              aria-label="Close photo preview"
            >
              <X size={20} />
            </button>

            {filteredItems.length > 1 && (
              <>
                <button
                  type="button"
                  className="lightbox-nav-btn prev-btn"
                  onClick={() =>
                    setActiveLightboxIndex((prev) =>
                      prev !== null ? (prev > 0 ? prev - 1 : filteredItems.length - 1) : null
                    )
                  }
                  aria-label="Previous photo"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  type="button"
                  className="lightbox-nav-btn next-btn"
                  onClick={() =>
                    setActiveLightboxIndex((prev) =>
                      prev !== null ? (prev < filteredItems.length - 1 ? prev + 1 : 0) : null
                    )
                  }
                  aria-label="Next photo"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}

            <div className="lightbox-image-stage">
              {currentLightboxItem.imageSrc ? (
                <img
                  src={currentLightboxItem.imageSrc}
                  alt={currentLightboxItem.title}
                  className="lightbox-img"
                />
              ) : (
                <PlaceholderImage label={currentLightboxItem.title} height="440px" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
