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
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/crispy-chilli-paneer.webp',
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
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp',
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
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/solapuri-shev-bhaji.webp',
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
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/special-veg-thali.webp',
  },
];

export const PHOTO_STRIP_ITEMS: ShowcasePhoto[] = [
  {
    id: 'strip-1',
    src: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp',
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
    src: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408400/amol-veg-resto/dishes/burger/crispy-paneer-burger.webp',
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
    id: 'pizza',
    name: 'Pizza',
    countLabel: '8 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617517/amol-veg-resto/categories/amol-v2-pizza.png',
    alt: 'Freshly baked pure veg Pizza topped with mozzarella and vegetables',
  },
  {
    id: 'grill-sandwiches',
    name: 'Grill Sandwiches',
    countLabel: '8 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617521/amol-veg-resto/categories/amol-v2-sandwich.png',
    alt: 'Crispy golden toasted Grill Sandwiches from Amol Veg Resto',
  },
  {
    id: 'french-fries',
    name: 'French Fries',
    countLabel: '3 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617491/amol-veg-resto/categories/amol-v2-french-fries.png',
    alt: 'Crispy golden French Fries served hot',
  },
  {
    id: 'burgers',
    name: 'Burgers',
    countLabel: '7 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617480/amol-veg-resto/categories/amol-v2-burger.png',
    alt: 'Pure veg Burgers with crisp patty and melted cheese',
  },
  {
    id: 'cold-coffee',
    name: 'Cold Coffee',
    countLabel: '4 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617484/amol-veg-resto/categories/amol-v2-cold-coffee.png',
    alt: 'Chilled Cold Coffee blended smooth',
  },
  {
    id: 'milkshake',
    name: 'Milkshake',
    countLabel: '8 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617511/amol-veg-resto/categories/amol-v2-milk-shake.png',
    alt: 'Thick and creamy Milkshakes blended fresh',
  },
  {
    id: 'brownie',
    name: 'Brownie',
    countLabel: '1 Dish',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617478/amol-veg-resto/categories/amol-v2-brownie.png',
    alt: 'Warm chocolate Brownie served with vanilla ice cream',
  },
  {
    id: 'ice-cream',
    name: 'Ice Cream',
    countLabel: '3 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617502/amol-veg-resto/categories/amol-v2-ice-cream-sundae.png',
    alt: 'Scoops of creamy Ice Cream sundae',
  },
  {
    id: 'masala-papad',
    name: 'Masala Papad',
    countLabel: '5 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617509/amol-veg-resto/categories/amol-v2-masala-papad.png',
    alt: 'Crisp Masala Papad topped with fresh onion, tomato and spices',
  },
  {
    id: 'paneer-starters',
    name: 'Paneer Starters',
    countLabel: '30 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617515/amol-veg-resto/categories/amol-v2-paneer-tikka.png',
    alt: 'Charcoal-grilled and wok-tossed Paneer Starters',
  },
  {
    id: 'chinese-starters',
    name: 'Chinese Starters',
    countLabel: '23 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617536/amol-veg-resto/categories/amol-v2-veg-manchurian.png',
    alt: 'Crisp Veg Manchurian and Indo-Chinese Starters',
  },
  {
    id: 'soups',
    name: 'Soups',
    countLabel: '8 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617525/amol-veg-resto/categories/amol-v2-tomato-soup.png',
    alt: 'Steaming hot vegetable and Chinese Soups',
  },
  {
    id: 'rice',
    name: 'Rice',
    countLabel: '24 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617494/amol-veg-resto/categories/amol-v2-fried-rice.png',
    alt: 'Fragrant wok-tossed Fried Rice and Basmati Rice dishes',
  },
  {
    id: 'noodles',
    name: 'Noodles',
    countLabel: '9 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617498/amol-veg-resto/categories/amol-v2-hakka-noodles.png',
    alt: 'High-flame Hakka and Schezwan Noodles',
  },
  {
    id: 'main-course',
    name: 'Main Course',
    countLabel: '63 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617532/amol-veg-resto/categories/amol-v2-veg-kolhapuri.png',
    alt: 'Authentic Solapuri and North Indian Veg Main Course curries',
  },
  {
    id: 'paneer-main-course',
    name: 'Paneer Main Course',
    countLabel: '22 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617513/amol-veg-resto/categories/amol-v2-paneer-butter-masala.png',
    alt: 'Rich Paneer Main Course gravies',
  },
  {
    id: 'kaju-special',
    name: 'Kaju Special',
    countLabel: '8 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617505/amol-veg-resto/categories/amol-v2-kaju-curry.png',
    alt: 'Creamy roasted cashew Kaju Special curries',
  },
  {
    id: 'amol-veg-special',
    name: 'Amol Veg Special',
    countLabel: '14 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617475/amol-veg-resto/categories/amol-v2-amol-special.png',
    alt: 'House signature Amol Veg Special platters and curries',
  },
  {
    id: 'biryani',
    name: 'Biryani',
    countLabel: '2 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617529/amol-veg-resto/categories/amol-v2-veg-biryani.png',
    alt: 'Aromatic dum-cooked Veg Biryani',
  },
  {
    id: 'roti-naan',
    name: 'Roti & Naan',
    countLabel: '15 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617519/amol-veg-resto/categories/amol-v2-roti-naan.png',
    alt: 'Freshly blistered Tandoori Roti, Naan, and Kulchas',
  },
  {
    id: 'parathas',
    name: 'Parathas',
    countLabel: '8 Dishes',
    imageSrc: '/images/dish-placeholder.svg',
    alt: 'Stuffed Aloo Paratha, Methi Paratha, Tava Paratha and Laccha Parathas',
  },
  {
    id: 'drinks',
    name: 'Drinks',
    countLabel: '1 Dish',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617487/amol-veg-resto/categories/amol-v2-drinks.png',
    alt: 'Refreshing chilled beverages and soft drinks',
  },
  {
    id: 'boondi-raita',
    name: 'Boondi Raita',
    countLabel: '6 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617476/amol-veg-resto/categories/amol-v2-boondi-raita.png',
    alt: 'Chilled curd Boondi Raita and fresh salads',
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
