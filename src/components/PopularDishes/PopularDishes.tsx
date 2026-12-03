import React, { useState, useEffect } from 'react';
import { siteConfig, DishItem } from '../../siteConfig';
import { DishCard } from './DishCard';
import { ArrowRight } from 'lucide-react';
import { apiUrl } from '../../utils/api';
import './PopularDishes.css';

const formatPrice = (value: unknown) => {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return `₹${value}`;
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text || /undefined|nan/i.test(text)) return '';
    return text;
  }
  return '';
};

export const PopularDishes: React.FC = () => {
  const { popularDishes } = siteConfig;
  const [dishes, setDishes] = useState<DishItem[]>(popularDishes.dishes);
  const [header, setHeader] = useState({
    prefix: popularDishes.heading.prefix,
    highlight: popularDishes.heading.highlight,
    subtitle: popularDishes.subtitle,
  });

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        const [resDishes, resSite] = await Promise.all([
          fetch(apiUrl('/api/public/popular-dishes')),
          fetch(apiUrl('/api/public/site')),
        ]);

        if (resDishes.ok) {
          const data = await resDishes.json();
          if (Array.isArray(data) && data.length > 0 && isMounted) {
            const mapped: DishItem[] = data.map((d, idx) => ({
              id: String(d.id || idx),
              title: d.title || d.name || `Special Dish ${idx + 1}`,
              description: d.description || '',
              price: formatPrice(d.price),
              imageSrc: d.image_url || d.imageSrc || undefined,
              placeholderText: d.title || d.name || `Special Dish ${idx + 1}`,
            }));
            setDishes(mapped);
          }
        }

        if (resSite.ok) {
          const site = await resSite.json();
          const popHeader = site?.content?.popular_header;
          if (popHeader && isMounted) {
            setHeader({
              prefix: popHeader.prefix !== undefined ? popHeader.prefix : popularDishes.heading.prefix,
              highlight: popHeader.highlight !== undefined ? popHeader.highlight : popularDishes.heading.highlight,
              subtitle: popHeader.subtitle !== undefined ? popHeader.subtitle : popularDishes.subtitle,
            });
          }
        }
      } catch (err) {
        // Fall back gracefully to bundled siteConfig dishes
        console.warn('[PopularDishes] Using bundled fallback data:', err);
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [popularDishes]);

  return (
    <section className="popular-dishes-section" id="popular-dishes">
      <div className="container">
        {/* Section Header */}
        <div className="section-header-center">
          <h2 className="section-main-heading">
            {header.prefix ? `${header.prefix} ` : ''}
            <span className="text-orange">{header.highlight}</span>
          </h2>
          <p className="section-subtitle">{header.subtitle}</p>
        </div>

        <div className="dishes-grid">
          {dishes.map((dish) => (
            <DishCard key={dish.id} dish={dish} />
          ))}
        </div>

        {/* Full Menu CTA Button */}
        <div className="view-full-menu-action">
          <a href="/menu/" className="btn-explore-digital-menu">
            <span>Explore Full Digital Menu</span>
            <ArrowRight size={16} />
          </a>
        </div>
      </div>
    </section>
  );
};
