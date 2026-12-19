/**
 * AMOL VEG RESTO - Central Website Data & Configuration
 * Single source of truth for all editable content, navigation, contact details, and prices.
 */
import {
  LEGAL_CONFIG,
  RESTAURANT_PRIMARY_PHONE,
  RESTAURANT_PRIMARY_PHONE_TEL,
  RESTAURANT_PRIMARY_WHATSAPP,
  RESTAURANT_SECONDARY_PHONE,
} from '../legal.config.js';

export interface NavLink {
  label: string;
  href: string;
  isActive?: boolean;
}

export interface DishItem {
  id: string;
  title: string;
  description: string;
  price: string;
  placeholderText?: string;
  imageSrc?: string; // Replace with actual image path when available
}

export interface GalleryItem {
  id: string;
  label: string;
  imageSrc?: string; // Replace with actual image path when available
}

export interface GalleryPageItem {
  id: string;
  title: string;
  category: 'food' | 'ambience' | 'dining' | 'kitchen';
  caption: string;
  imageSrc?: string;
  aspect?: 'wide' | 'standard';
}

export interface ReviewItem {
  id: string;
  quote: string;
  attribution: string;
}

export interface SocialLink {
  platform: 'Instagram' | 'Facebook' | 'WhatsApp' | 'YouTube';
  url: string;
}

export const siteConfig = {
  brand: {
    name: "Amol Veg Resto",
    taglineNavbar: "Pure veg food, fresh and served fast.",
    taglineFooter: "Pure veg food, fresh and served fast.",
    heritage: "Since 1990",
    logoPath: "/logo.webp",
  },

  navbar: {
    links: [
      { label: "Home", href: "/", isActive: true },
      { label: "Menu", href: "/menu/", isActive: false },
      { label: "About", href: "/about", isActive: false },
      { label: "Gallery", href: "/gallery", isActive: false },
      { label: "Contact", href: "/contact", isActive: false },
      { label: "FAQ", href: "/faq", isActive: false },
    ] as NavLink[],
    callAction: {
      label: "Call to Reserve",
      phone: RESTAURANT_PRIMARY_PHONE,
      tel: RESTAURANT_PRIMARY_PHONE_TEL,
    },
  },

  hero: {
    heading: {
      line1: "Authentic",
      line2: "Flavours",
      line3: "Feel Like Home",
    },
    rightHeadingLines: ["Brings", "People Together"],
    rightHeritage: "Serving since 1990.",
    exploreMenuButton: {
      text: "Explore Menu",
      href: "/menu/",
    },
  },

  popularDishes: {
    heading: {
      prefix: "Our",
      highlight: "Popular Dishes",
    },
    subtitle: "Simple ingredients, memorable flavours.",
    dishes: [
      {
        id: "pop-1",
        title: "Crispy Chilli Paneer",
        description: "Fresh cottage cheese cubes tossed with bell peppers & spicy garlic sauce.",
        price: "₹150",
        imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/crispy-chilli-paneer.webp",
        placeholderText: "Crispy Chilli Paneer",
      },
      {
        id: "pop-2",
        title: "Paneer Butter Masala",
        description: "Rich tomato, butter and cashew nut gravy finished with fresh cream.",
        price: "₹180",
        imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp",
        placeholderText: "Paneer Butter Masala",
      },
      {
        id: "pop-3",
        title: "Solapuri Shev Bhaji",
        description: "Authentic Solapur spicy red gravy topped with crisp gram flour sev.",
        price: "₹130",
        imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/solapuri-shev-bhaji.webp",
        placeholderText: "Solapuri Shev Bhaji",
      },
      {
        id: "pop-4",
        title: "Special Veg Thali",
        description: "Complete traditional feast with fresh rotis, seasonal curries, dal and rice.",
        price: "₹220",
        imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/special-veg-thali.webp",
        placeholderText: "Special Veg Thali",
      },
    ] as DishItem[],
    footerNote: "Full menu coming soon.",
  },

  about: {
    eyebrow: "ABOUT US",
    heading: {
      prefix: "Our",
      highlight: "Story",
    },
    paragraph:
      "Amol Veg Resto is a pure vegetarian restaurant in Solapur. We serve fresh, tasty food in a clean, comfortable space, whether you dine in or take it home. Even on our busiest days, we keep the quality high and the service quick.",
    button: {
      text: "Read More →",
      href: "/about",
    },
    image: {
      label: "Amol Veg Resto storefront in Solapur",
      src: "/images/hero-storefront.jpg",
      alt: "Amol Veg Resto storefront signage and entrance",
    },
  },

  aboutPage: {
    hero: {
      eyebrow: "ABOUT US",
      heading: {
        prefix: "Amol",
        highlight: "Veg Resto",
      },
      description:
        "A pure vegetarian restaurant in Solapur, serving fresh and tasty food in a clean and comfortable space.",
      sketchSrc: "/images/hero-storefront.jpg",
      sketchAlt: "Amol Veg Resto storefront in Solapur",
    },
    stats: [
      {
        value: "1990",
        label: "Serving Solapur Since",
      },
      {
        value: "100%",
        label: "Pure Vegetarian Kitchen",
      },
      {
        value: "50+",
        label: "Authentic Daily Delicacies",
      },
      {
        value: "30+",
        label: "Years of Culinary Passion",
      },
    ],
    owner: {
      eyebrow: "OUR STORY",
      heading: {
        prefix: "From",
        highlight: "Our Owner",
      },
      quote:
        "The idea behind Amol Veg Resto has always been simple — to serve pure vegetarian food that is fresh, tasty and made with care.",
      author: "Amol",
      narrative:
        "Starting as a dedicated family eatery in Solapur, our mission has remained steadfast: welcoming every guest with heartfelt warmth and preparing meals that bring the pure comfort of home-cooked goodness.",
      image: {
        label: "Amol Veg Resto storefront in Solapur",
        src: "/images/hero-storefront.jpg",
        alt: "Amol Veg Resto storefront signage and entrance",
      },
    },
    philosophy: {
      eyebrow: "OUR PHILOSOPHY",
      heading: {
        prefix: "The Principles Behind",
        highlight: "Every Plate",
      },
      cards: [
        {
          id: "tradition",
          title: "Pure Vegetarian Heritage",
          description:
            "Strictly 100% vegetarian culinary practices with zero compromises on cooking oil purity, authentic spices, and ritual kitchen cleanliness.",
        },
        {
          id: "local-taste",
          title: "Authentic Solapuri Flavors",
          description:
            "From crisp golden morning dosas and chutneys to hearty lunch thalis and savory curries, our recipes honor Solapur's culinary roots.",
        },
        {
          id: "hospitality",
          title: "Warm & Attentive Service",
          description:
            "Whether you're stopping by for a brisk workday lunch or enjoying a long family gathering, every dish is served piping hot with genuine care.",
        },
      ],
    },
    space: {
      eyebrow: "OUR SPACE",
      heading: {
        prefix: "Dine in",
        highlight: "Comfort",
      },
      paragraph:
        "A clean, comfortable and family-friendly dining space designed for an enjoyable food experience.",
      amenities: [
        "Air-Conditioned Dining Hall",
        "Spacious Family Seating",
        "Spotless Hygiene Standards",
        "Quick Takeaway & Parcel Counter",
      ],
      mainImage: {
        label: "Amol Veg Resto storefront and dining entrance",
        src: "/images/hero-storefront.jpg",
        alt: "Amol Veg Resto storefront signage and entrance",
      },
      secondaryImage: {
        label: "Freshly prepared vegetarian spread at Amol Veg Resto",
        src: "/images/hero-dish-card.jpg",
        alt: "Freshly prepared vegetarian dishes at Amol Veg Resto",
      },
    },
    visitCta: {
      heading: "Experience the Taste of Solapur",
      description:
        "Visit us on Karnik Nagar Road, Solapur or explore our selection of freshly prepared vegetarian dishes.",
      menuBtnText: "Explore Our Menu",
      menuBtnHref: "/menu/",
      contactBtnText: "Find Location & Contact",
      contactBtnHref: "/contact",
    },
  },

  gallery: {
    timelineNumber: "01",
    eyebrow: "GALLERY",
    heading: "A Glimpse of Amol Veg Resto",
    description: "Moments from our kitchen, dining space and the food we love to serve.",
    button: {
      text: "See More →",
      href: "/gallery",
    },
    items: [
      { id: "gallery-1", label: "Gallery Photo 1" },
      { id: "gallery-2", label: "Gallery Photo 2" },
      { id: "gallery-3", label: "Gallery Photo 3" },
      { id: "gallery-4", label: "Gallery Photo 4" },
    ] as GalleryItem[],
  },

  galleryPage: {
    eyebrow: "OUR GALLERY",
    heading: {
      prefix: "Moments at",
      highlight: "Amol Veg Resto",
    },
    subtitle:
      "Explore our pure vegetarian delicacies, welcoming family dining atmosphere, and traditional kitchen craft in Solapur.",
    categories: [
      { id: "all", label: "All", icon: "grid" },
      { id: "food", label: "Dishes & Food", icon: "utensils" },
      { id: "ambience", label: "Ambience & Hall", icon: "store" },
      { id: "dining", label: "Dining Moments", icon: "users" },
      { id: "kitchen", label: "Kitchen & Prep", icon: "cloche" },
    ],
    items: [
      // Row 1: 3 Wide Cards (as in reference layout)
      {
        id: "gal-1",
        title: "Crispy Chilli Paneer",
        category: "food",
        caption: "Fresh cottage cheese tossed with bell peppers and a spicy garlic sauce.",
        aspect: "wide",
        imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/crispy-chilli-paneer.webp",
      },
      {
        id: "gal-2",
        title: "Amol Veg Resto Storefront",
        category: "ambience",
        caption: "Our pure vegetarian restaurant in Solapur.",
        aspect: "wide",
        imageSrc: "/images/hero-storefront.jpg",
      },
      {
        id: "gal-3",
        title: "Paneer Butter Masala",
        category: "food",
        caption: "Rich tomato, butter and cashew gravy finished with fresh cream.",
        aspect: "wide",
        imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/paneer-butter-masala.webp",
      },
      // Row 2: 4 Standard Cards (as in reference layout)
      {
        id: "gal-4",
        title: "Solapuri Shev Bhaji",
        category: "food",
        caption: "Authentic Solapur spicy red gravy topped with crisp gram flour sev.",
        aspect: "standard",
        imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/solapuri-shev-bhaji.webp",
      },
      {
        id: "gal-5",
        title: "Special Veg Thali",
        category: "food",
        caption: "A complete vegetarian feast with rotis, seasonal curries, dal and rice.",
        aspect: "standard",
        imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408429/amol-veg-resto/dishes/popular/special-veg-thali.webp",
      },
      {
        id: "gal-6",
        title: "Fresh Vegetarian Spread",
        category: "dining",
        caption: "A table spread of freshly prepared pure vegetarian dishes.",
        aspect: "standard",
        imageSrc: "/images/hero-dish-card.jpg",
      },
      {
        id: "gal-7",
        title: "Paneer 65",
        category: "food",
        caption: "Crisp, spiced cottage cheese prepared fresh to order.",
        aspect: "standard",
        imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408425/amol-veg-resto/dishes/paneer-starters/paneer-65.webp",
      },
      // Additional items for rich category filtering
      {
        id: "gal-8",
        title: "Crispy Thread Paneer",
        category: "food",
        caption: "Golden thread-coated paneer served with a fresh dipping sauce.",
        aspect: "standard",
        imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408425/amol-veg-resto/dishes/paneer-starters/crispy-thread-paneer.webp",
      },
      {
        id: "gal-9",
        title: "Butter Tandoori Roti",
        category: "kitchen",
        caption: "Fresh roti baked to order in our tandoor and finished with butter.",
        aspect: "standard",
        imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408443/amol-veg-resto/dishes/tandoori-roti-naan/butter-tandoori-roti.webp",
      },
      {
        id: "gal-10",
        title: "Amol Special Paneer Malvani",
        category: "food",
        caption: "A signature Amol special with paneer in a rich Malvani-style gravy.",
        aspect: "standard",
        imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408397/amol-veg-resto/dishes/amol-special-dishes/amol-special-paneer-malvani.webp",
      },
      {
        id: "gal-11",
        title: "Amol Special Rice",
        category: "food",
        caption: "A signature rice preparation made fresh in our kitchen.",
        aspect: "standard",
        imageSrc: "https://res.cloudinary.com/dl7ysqefj/image/upload/v1796408405/amol-veg-resto/dishes/chinese-rice/amol-special-rice.webp",
      },
    ] as GalleryPageItem[],
  },

  testimonials: {
    heading: {
      prefix: "What Our",
      highlight: "Guests Say",
    },
    rating: {
      score: "3.9",
      scoreText: "3.9 on Google",
      reviewCount: "253 reviews",
    },
    reviews: [
      {
        id: "review-1",
        quote:
          "Everything I ordered was fresh, tasty, and well prepared. The service was quick and attentive even when the place was busy. Great to have a pure veg restaurant that keeps up both quality and speed.",
        attribution: "Google Review",
      },
      {
        id: "review-2",
        quote: "All dishes are tasty, it's a nice place and hygienic.",
        attribution: "Pavan Bandi · Google Review",
      },
    ] as ReviewItem[],
    googleReviewsLink: {
      text: "Read more reviews on Google",
      href: "https://search.google.com/local/writereview?placeid=ChIJs1lJkU3bxTsRjoXzzGtpTJw",
    },
  },

  footer: {
    tagline: "Pure veg food, fresh and served fast.",
    illustrationSrc: "/images/footer-illustration.jpg",
    illustrationAlt: "Solapur landmarks, temple gopuram, lake, and authentic South Indian food spread",
    quickLinks: [
      { label: "Home", href: "/" },
      { label: "About", href: "/about" },
      { label: "Gallery", href: "/gallery" },
      { label: "Contact", href: "/contact" },
    ],
    visitUs: {
      address: LEGAL_CONFIG.BUSINESS.address,
      hours: "11:00 AM – 11:30 PM",
      phone: RESTAURANT_PRIMARY_PHONE,
      tel: RESTAURANT_PRIMARY_PHONE_TEL,
      directionsUrl: "https://maps.app.goo.gl/hMPnkZ2aZg2Pmqn76",
    },
    socials: [
      { platform: "Instagram", url: "#" },
      { platform: "Facebook", url: "#" },
      { platform: "WhatsApp", url: RESTAURANT_PRIMARY_WHATSAPP },
      { platform: "YouTube", url: "#" },
    ] as SocialLink[],
    legal: [
      { label: "Privacy Policy", href: LEGAL_CONFIG.ROUTES.privacy },
      { label: "Terms & Conditions", href: LEGAL_CONFIG.ROUTES.terms },
    ],
    bottomBar: {
      copyright: "© 2026 Amol Veg Resto. All rights reserved.",
      fssai: LEGAL_CONFIG.FSSAI.placeholder,
      agencyName: "Website by Nirvanaa Studios",
      agencyUrl: "#",
    },
  },
  contactPage: {
    eyebrow: "CONTACT",
    heading: {
      prefix: "Get in",
      highlight: "Touch",
    },
    subtitle: "Have a question or want to book a family table? Call us directly and we'll be glad to help.",
    info: {
      location: {
        title: "Location",
        detail: "Gala No 2, Plot 16/1, Karnik Nagar Rd,\nSolapur – 413006",
      },
      call: {
        title: "Call Us",
        detail: `${RESTAURANT_PRIMARY_PHONE} / ${RESTAURANT_SECONDARY_PHONE}`,
        tel: RESTAURANT_PRIMARY_PHONE_TEL,
      },
      hours: {
        title: "Open Hours",
        detail: "11:00 AM – 11:30 PM (All Days)",
      },
    },
  },
  seo: {
    canonicalBase: "https://amolvegresto.in",
    siteName: "Amol Veg Resto",
    homeTitle: "Amol Veg Resto | Best Pure Veg Restaurant in Solapur",
    homeDescription: `100% pure veg restaurant in Solapur near Ashok Chowk. Paneer, Punjabi, Malvani, Chinese, Tandoori, pizza & sandwiches. Call ${RESTAURANT_PRIMARY_PHONE}.`,
    menuTitle: "Pure Veg Menu & Prices | Amol Veg Resto Solapur",
    menuDescription: "Browse 273 pure vegetarian dishes across 24 categories at Amol Veg Resto Solapur — Paneer, Punjabi, Malvani, Chinese, Tandoori, Pizza & Sandwiches.",
    coordinates: {
      latitude: 17.6681849,
      longitude: 75.9245468,
    },
    geoRegion: "IN-MH",
    geoPlacename: "Solapur",
    postalCode: "413006",
    streetAddress: "Gala No 2, Plot 16/1, Markandeya Yantramag Sahakari Sanstha, Karnik Nagar Road, Near Uphar Bakery / Ashok Chowk",
    locality: "Solapur",
    city: "Solapur",
    state: "Maharashtra",
    country: "India",
    googleMapsUrl: "https://maps.app.goo.gl/hMPnkZ2aZg2Pmqn76",
    googleMapsCid: "11262657754378175886",
    openingHours: "Mo-Su 11:00-23:30",
    openingHoursDisplay: "11:00 AM – 11:30 PM",
    priceRange: "₹₹ (₹15–₹450)",
    cuisines: [
      "Pure Vegetarian",
      "North Indian",
      "Punjabi",
      "Maharashtrian",
      "Malvani",
      "Indo-Chinese",
      "Tandoori",
      "Fast Food"
    ],
    primaryPhone: RESTAURANT_PRIMARY_PHONE,
    secondaryPhone: RESTAURANT_SECONDARY_PHONE,
  },
};
