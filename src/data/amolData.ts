import { siteConfig, type DishItem, type ReviewItem } from '../siteConfig';

export interface SignatureDish extends DishItem {
  badge?: string;
  category: string;
  prepTime?: string;
}

export interface ShowcasePhoto {
  id: string;
  src: string;
  alt: string;
  caption: string;
  tilt: number;
}

export const AMOL_MARQUEE: string[] = [
  '100% Pure Vegetarian',
  'Serving Solapur Since 1990',
  '280+ Freshly Prepared Dishes',
  'Sakhar Peth Family Favourite',
  'Live Tandoor & Chinese Wok',
  'Piping Hot Takeaway Parcels',
];

export const SIGNATURE_DISHES: SignatureDish[] = [
  {
    id: 'pop-1',
    title: 'Crispy Chilli Paneer',
    description:
      'Fresh homemade cottage cheese tossed over high flame with crunchy bell peppers, green chillies & garlic glaze.',
    price: '₹150',
    category: 'Chinese & Starters',
    badge: 'House Favourite',
    prepTime: '12 mins',
    imageSrc: '/images/dishes/popular/crispy-chilli-paneer.webp',
  },
  {
    id: 'pop-2',
    title: 'Paneer Butter Masala',
    description:
      'Velvety slow-simmered tomato, butter & toasted cashew gravy hugging soft paneer cubes and sweet kasuri methi.',
    price: '₹180',
    category: 'North Indian Gravy',
    badge: 'Bestseller',
    prepTime: '15 mins',
    imageSrc: '/images/dishes/popular/paneer-butter-masala.webp',
  },
  {
    id: 'pop-3',
    title: 'Solapuri Shev Bhaji',
    description:
      'Signature spicy kala masala red curry crafted the authentic Sakhar Peth way, finished with crisp golden sev.',
    price: '₹130',
    category: 'Solapuri Special',
    badge: 'Local Classic',
    prepTime: '10 mins',
    imageSrc: '/images/dishes/popular/solapuri-shev-bhaji.webp',
  },
  {
    id: 'pop-4',
    title: 'Special Veg Thali',
    description:
      'Wholesome celebratory feast: fluffy chapatis or rotis, 3 seasonal sabzis, creamy dal, steamed rice, papad & sweet.',
    price: '₹220',
    category: 'Thali & Combos',
    badge: 'Complete Meal',
    prepTime: '12 mins',
    imageSrc: '/images/dishes/popular/special-veg-thali.webp',
  },
];

export const PHOTO_STRIP_ITEMS: ShowcasePhoto[] = [
  {
    id: 'strip-1',
    src: '/images/dishes/popular/paneer-butter-masala.webp',
    alt: 'Steaming rich Paneer Butter Masala bowl served at Amol Veg Resto',
    caption: 'Rich Paneer Gravies',
    tilt: -3.2,
  },
  {
    id: 'strip-2',
    src: '/images/hero-storefront.jpg',
    alt: 'Amol Veg Resto storefront facade in Sakhar Peth, Solapur',
    caption: 'Sakhar Peth Landmark',
    tilt: 2.1,
  },
  {
    id: 'strip-3',
    src: '/images/dishes/burger/crispy-paneer-burger.webp',
    alt: 'Golden crispy pure vegetarian paneer burger with cheese',
    caption: 'Crispy Pure-Veg Grill',
    tilt: -1.8,
  },
];

export interface KitchenCategory {
  id: string;
  name: string;
  countLabel: string;
  imageSrc: string;
  alt: string;
}

export const KITCHEN_CATEGORIES: KitchenCategory[] = [
  {
    id: 'cat-grill-sandwich',
    name: 'Grill Sandwich',
    countLabel: '8 Dishes',
    imageSrc: '/images/dishes/grill-sandwich/veg-grill-sandwich.webp',
    alt: 'Crispy golden toasted Veg Grill Sandwich from Amol Veg Resto',
  },
  {
    id: 'cat-pizza',
    name: 'Pizza',
    countLabel: '8 Dishes',
    imageSrc: '/images/dishes/pizza/margherita-pizza.webp',
    alt: 'Freshly baked pure veg Margherita Pizza topped with mozzarella and basil',
  },
  {
    id: 'cat-burger',
    name: 'Burger',
    countLabel: '7 Dishes',
    imageSrc: '/images/dishes/burger/crispy-paneer-burger.webp',
    alt: 'Crispy Paneer Cheese Burger served with spiced fries',
  },
  {
    id: 'cat-fries',
    name: 'French Fries',
    countLabel: '3 Dishes',
    imageSrc: '/images/dishes/french-fries/salted-french-fries.webp',
    alt: 'Crispy golden salted French Fries served hot',
  },
  {
    id: 'cat-paneer-starters',
    name: 'Paneer Starters',
    countLabel: '16 Dishes',
    imageSrc: '/images/dishes/paneer-starters/paneer-manchurian.webp',
    alt: 'Wok-tossed spicy Paneer Manchurian starter',
  },
  {
    id: 'cat-tandoori-starters',
    name: 'Tandoori Starters',
    countLabel: '8 Dishes',
    imageSrc: '/images/dishes/tandoori-starters/paneer-tikka-snacks.webp',
    alt: 'Charcoal-grilled Tandoori Paneer Tikka with mint chutney',
  },
  {
    id: 'cat-chinese',
    name: 'Chinese',
    countLabel: '23 Dishes',
    imageSrc: '/images/dishes/chinese/veg-manchurian.webp',
    alt: 'Classic crisp Veg Manchurian tossed in aromatic Indo-Chinese sauce',
  },
  {
    id: 'cat-noodles',
    name: 'Noodles',
    countLabel: '9 Dishes',
    imageSrc: '/images/dishes/noodles/amol-special-noodles.webp',
    alt: 'Amol Special hakka noodles stirred fresh in high-flame wok',
  },
  {
    id: 'cat-paneer-mains',
    name: 'Paneer Main Course',
    countLabel: '22 Dishes',
    imageSrc: '/images/dishes/paneer-main-course/paneer-masala.webp',
    alt: 'Rich spiced Paneer Masala curry from our North Indian kitchen',
  },
  {
    id: 'cat-tandoori-roti',
    name: 'Tandoori Roti & Naan',
    countLabel: '14 Dishes',
    imageSrc: '/images/dishes/tandoori-roti-naan/butter-garlic-naan.webp',
    alt: 'Freshly blistered Butter Garlic Naan brushed with ghee',
  },
  {
    id: 'cat-cold-coffee',
    name: 'Cold Coffee',
    countLabel: '4 Dishes',
    imageSrc: '/images/dishes/cold-coffee/cold-coffee.webp',
    alt: 'Chilled Thick Cold Coffee Shake topped with cream',
  },
  {
    id: 'cat-milk-shake',
    name: 'Milk Shake',
    countLabel: '8 Dishes',
    imageSrc: '/images/dishes/milk-shake/oreo-milk-shake.webp',
    alt: 'Creamy Oreo Milk Shake blended thick to order',
  },
];

export const DEFAULT_REVIEWS: ReviewItem[] = [
  ...siteConfig.testimonials.reviews,
  {
    id: 'review-3',
    quote:
      'Best family pure veg dining near Ashok Chowk! Their Paneer Butter Masala and butter garlic naan come steaming hot to the table every single time.',
    attribution: 'Sneha Kulkarni · Solapur',
  },
  {
    id: 'review-4',
    quote:
      'We ordered parcel trays for 35 office guests. Generous portions, spotless packaging, and authentic Solapuri spice taste without excess oil.',
    attribution: 'Rajesh Patwardhan · Local Guide',
  },
];

export const HOME_TICKER_TOP = [
  '100% Pure Vegetarian',
  'Sakhar Peth, Solapur',
  'Est. 1990',
  'No Artificial Shortcuts',
  'Open Daily 11AM – 11:30PM',
  'AC Family Dining Hall',
];

export const HOME_TICKER_BOTTOM = [
  'Paneer Butter Masala',
  'Solapuri Shev Bhaji',
  'Crispy Chilli Paneer',
  'Special Veg Thali',
  'Hot Butter Tandoori Roti',
  'Thick Cold Coffee',
];

export const AMOL_VALUES = [
  {
    num: '01',
    title: 'Pure Veg Commitment',
    body: 'Since 1990, our kitchen has stayed 100% pure vegetarian with dedicated preparation counters, clean cold-pressed oils, and zero compromise.',
  },
  {
    num: '02',
    title: 'Sakhar Peth Flavor',
    body: 'Whether you crave authentic Solapuri Shev Bhaji, crisp South Indian dosas, or sizzling Indo-Chinese noodles, every masala is ground fresh daily.',
  },
  {
    num: '03',
    title: 'Speed & Family Care',
    body: 'Clean air-conditioned family hall, spacious seating, and swift table service built for quick lunches and unhurried weekend dinners.',
  },
];
