declare module '*/websiteContent.config.js' {
  export interface HomeShowcaseItem {
    id: string;
    title: string;
    caption: string;
    alt_text: string;
    image_url: string;
    public_id: string | null;
  }

  export interface HomeShowcaseContent {
    badge: string;
    heading: string;
    subtext: string;
    buttonText: string;
    buttonLink: string;
    items: HomeShowcaseItem[];
  }

  export interface BannerSlideImage {
    id: string;
    url: string;
    public_id: string | null;
    alt_text: string;
  }

  export interface PureVegBannerContent {
    eyebrow: string;
    headingLine1: string;
    headingLine2Prefix: string;
    headingHighlight: string;
    description: string;
    buttonText: string;
    buttonLink: string;
    fallbackImageUrl: string;
    fallbackPublicId: string | null;
    images: BannerSlideImage[];
  }

  export interface AboutHeroSlide {
    id: string;
    url: string;
    public_id: string | null;
    alt_text: string;
    caption: string;
  }

  export interface AboutHeroContent {
    intervalMs: number;
    fallbackImageUrl: string;
    slides: AboutHeroSlide[];
  }

  export interface AboutStoryContent {
    eyebrow: string;
    headingPrefix: string;
    headingHighlight: string;
    narrative: string;
    quote: string;
    author: string;
    authorRole: string;
    image_url: string;
    image_public_id: string | null;
    alt_text: string;
    fallbackImageUrl: string;
  }

  export interface NavExploreContent {
    badgeLeft: string;
    badgeRight: string;
    image_url: string;
    image_public_id: string | null;
    alt_text: string;
    fallbackImageUrl: string;
    heading: string;
    address: string;
    buttonText: string;
    buttonLink: string;
    phone: string;
  }

  export const DEFAULT_HOME_SHOWCASE: HomeShowcaseContent;
  export const DEFAULT_PURE_VEG_BANNER: PureVegBannerContent;
  export const DEFAULT_ABOUT_HERO: AboutHeroContent;
  export const DEFAULT_ABOUT_STORY: AboutStoryContent;
  export const DEFAULT_NAV_EXPLORE: NavExploreContent;

  export function normalizeHomeShowcase(raw: unknown): HomeShowcaseContent;
  export function normalizePureVegBanner(raw: unknown): PureVegBannerContent;
  export function normalizeAboutHero(raw: unknown): AboutHeroContent;
  export function normalizeAboutStory(raw: unknown): AboutStoryContent;
  export function normalizeNavExplore(raw: unknown): NavExploreContent;
}
