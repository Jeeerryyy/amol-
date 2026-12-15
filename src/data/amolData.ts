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
    id: 'grill-sandwich',
    name: 'Grill Sandwich',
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
    id: 'cold-coffee',
    name: 'Cold Coffee',
    countLabel: '4 Dishes',
    imageSrc: '/images/dish-placeholder.svg',
    alt: 'Chilled Cold Coffee varieties at Amol Veg Resto',
  },
  {
    id: 'brownie',
    name: 'Brownie',
    countLabel: '1 Dish',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617478/amol-veg-resto/categories/amol-v2-brownie.png',
    alt: 'Warm chocolate Brownie served with vanilla ice cream',
  },
  {
    id: 'pizza',
    name: 'Pizza',
    countLabel: '7 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617517/amol-veg-resto/categories/amol-v2-pizza.png',
    alt: 'Freshly baked pure veg Pizza topped with mozzarella and vegetables',
  },
  {
    id: 'burger',
    name: 'Burger',
    countLabel: '7 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617480/amol-veg-resto/categories/amol-v2-burger.png',
    alt: 'Pure veg Burgers with crisp patty and melted cheese',
  },
  {
    id: 'milk-shake',
    name: 'Milk Shake',
    countLabel: '8 Dishes',
    imageSrc: '/images/dish-placeholder.svg',
    alt: 'Thick creamy Milk Shakes',
  },
  {
    id: 'starter',
    name: 'Starter',
    countLabel: '17 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617509/amol-veg-resto/categories/amol-v2-masala-papad.png',
    alt: 'Papads, salads, parathas, pakodas and kabab starters',
  },
  {
    id: 'paneer-starter',
    name: 'Paneer Starter',
    countLabel: '16 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617515/amol-veg-resto/categories/amol-v2-paneer-tikka.png',
    alt: 'Crispy and wok-tossed Paneer Starters',
  },
  {
    id: 'chinese',
    name: 'Chinese',
    countLabel: '22 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617536/amol-veg-resto/categories/amol-v2-veg-manchurian.png',
    alt: 'Crisp Veg Manchurian and Indo-Chinese dishes',
  },
  {
    id: 'tandoori',
    name: 'Tandoori',
    countLabel: '7 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617515/amol-veg-resto/categories/amol-v2-paneer-tikka.png',
    alt: 'Charcoal-grilled Tandoori Starters and platters',
  },
  {
    id: 'soup',
    name: 'Soup',
    countLabel: '8 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617525/amol-veg-resto/categories/amol-v2-tomato-soup.png',
    alt: 'Steaming hot vegetable and Chinese Soups',
  },
  {
    id: 'chinese-rice',
    name: 'Chinese Rice',
    countLabel: '13 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617494/amol-veg-resto/categories/amol-v2-fried-rice.png',
    alt: 'Fragrant wok-tossed Fried Rice and Shezwan Rice',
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
    countLabel: '29 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617532/amol-veg-resto/categories/amol-v2-veg-kolhapuri.png',
    alt: 'Authentic Solapuri and North Indian Veg Main Course curries',
  },
  {
    id: 'panjabi-dishes',
    name: 'Panjabi Dishes',
    countLabel: '35 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617532/amol-veg-resto/categories/amol-v2-veg-kolhapuri.png',
    alt: 'Dal, Aloo, Baingan, Palak and Panjabi specialty curries',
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
    id: 'amol-special-dishes',
    name: 'Amol Special Dishes',
    countLabel: '14 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617475/amol-veg-resto/categories/amol-v2-amol-special.png',
    alt: 'House signature Amol Special platters and curries',
  },
  {
    id: 'rice',
    name: 'Rice',
    countLabel: '12 Dishes',
    imageSrc: '/images/dish-placeholder.svg',
    alt: 'Steamed Basmati Rice, Jeera Rice, Pulav, Biryani and Dal Khichadi',
  },
  {
    id: 'raita',
    name: 'Raita',
    countLabel: '3 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617476/amol-veg-resto/categories/amol-v2-boondi-raita.png',
    alt: 'Chilled curd Bundi Raita, Kakdi Raita and Kanda Raita',
  },
  {
    id: 'bhartiya-roti',
    name: 'Bhartiya Roti',
    countLabel: '2 Dishes',
    imageSrc: '/images/dish-placeholder.svg',
    alt: 'Fresh handmade Chapati and Butter Chapati',
  },
  {
    id: 'tandoori-roti',
    name: 'Tandoori Roti',
    countLabel: '14 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617519/amol-veg-resto/categories/amol-v2-roti-naan.png',
    alt: 'Freshly blistered Tandoori Roti, Naan, Kulchas and Laccha Paratha',
  },
  {
    id: 'ice-cream',
    name: 'Ice Cream',
    countLabel: '4 Dishes',
    imageSrc: 'https://res.cloudinary.com/dl7ysqefj/image/upload/v1796617502/amol-veg-resto/categories/amol-v2-ice-cream-sundae.png',
    alt: 'Creamy Ice Cream flavors and Cold Drinks',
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
