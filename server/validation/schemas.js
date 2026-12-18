import { z } from 'zod';
import { MENU_TAB_ICON_KEYS } from '../../menuTabs.config.js';

const safeMediaUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine((val) => {
    if (!val) return true;
    if (val.startsWith('/') && !val.startsWith('//')) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'URL must be a relative path (/...) or http(s) URL');

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters long'),
});

export const changeCredentialsSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newEmail: z.string().trim().email('Please enter a valid email address').optional(),
  newPassword: z.string().min(8, 'New password must be at least 8 characters long').max(128).optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(100),
  description: z.string().trim().max(500).optional().nullable(),
  group_id: z.string().trim().min(1).max(64).optional(),
  image_url: safeMediaUrlSchema.optional().nullable(),
  image_public_id: z.string().trim().max(255).optional().nullable(),
  is_active: z.union([z.boolean(), z.number()]).optional(),
  visible: z.union([z.boolean(), z.number()]).optional(),
  sort_order: z.coerce.number().int().optional(),
});

const tabIconSchema = z.string().trim().refine((v) => MENU_TAB_ICON_KEYS.includes(v), {
  message: 'Invalid menu tab icon selection',
});

export const menuTabCreateSchema = z.object({
  label: z.string().trim().min(1, 'Tab name is required').max(40, 'Tab name must be at most 40 characters'),
  description: z.string().trim().max(200, 'Description must be at most 200 characters').optional().nullable(),
  icon: tabIconSchema.optional(),
  kind: z.enum(['group', 'all']).optional().default('group'),
  category_ids: z.array(z.string().trim().min(1).max(120)).max(250).optional(),
});

export const menuTabUpdateSchema = z
  .object({
    label: z.string().trim().min(1, 'Tab name cannot be empty').max(40, 'Tab name must be at most 40 characters').optional(),
    description: z.string().trim().max(200, 'Description must be at most 200 characters').optional().nullable(),
    icon: tabIconSchema.optional(),
    category_ids: z.array(z.string().trim().min(1).max(120)).max(250).optional(),
  })
  .refine(
    (d) =>
      d.label !== undefined ||
      d.description !== undefined ||
      d.icon !== undefined ||
      d.category_ids !== undefined,
    'At least one tab field must be provided'
  );

export const ingredientSchema = z.object({
  name: z.string().trim().min(1, 'Ingredient name is required').max(80),
  group_name: z.string().trim().min(1).max(60).optional(),
});

export const tagSchema = z.object({
  name: z.string().trim().min(1, 'Tag name is required').max(60),
  hint: z.string().trim().max(120).optional(),
});

export const dishSchema = z.object({
  id: z.string().trim().max(120).optional(),
  name: z.string().trim().min(1, 'Dish name is required').max(150),
  description: z.string().trim().max(1000).optional().nullable(),
  serving_note: z.string().trim().max(300).optional().nullable(),
  ingredient_note: z.string().trim().max(500).optional().nullable(),
  ingredients: z.array(z.string().trim().min(1).max(80)).max(80).optional(),
  gravy_type: z.enum(['none', 'gravy', 'dry']).optional().default('none'),
  main_ingredient: z.string().trim().max(80).optional().nullable(),
  category_id: z.string().trim().min(1, 'Category ID is required'),
  scope: z.enum(['main', 'special', 'special_only', 'both']).default('both'),
  price_type: z
    .enum(['single', 'variants', 'variant'])
    .transform((v) => (v === 'variant' ? 'variants' : v))
    .default('single'),
  base_price: z.coerce.number().min(0).max(100000).optional().nullable(),
  special_price: z.coerce.number().min(0).max(100000).optional().nullable(),
  special_price_override: z.coerce.number().min(0).max(100000).optional().nullable(),
  spice_level: z.string().trim().max(40).optional().nullable(),
  dietary_tag: z.string().trim().max(60).optional().nullable(),
  tags: z.array(z.string().trim().max(60)).max(20).optional(),
  badges: z.array(z.string().trim().max(60)).max(20).optional(),
  is_bestseller: z.union([z.boolean(), z.number()]).optional(),
  is_recommended: z.union([z.boolean(), z.number()]).optional(),
  is_available: z.union([z.boolean(), z.number()]).optional(),
  show_image: z.union([z.boolean(), z.number()]).optional(),
  order_url: z.string().trim().max(1000).optional().nullable(),
  video_url: z.string().trim().max(1000).optional().nullable(),
  main_order: z.coerce.number().int().optional(),
  special_order: z.coerce.number().int().optional(),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        label: z.string().trim().min(1).max(80).optional(),
        name: z.string().trim().min(1).max(80).optional(),
        base_price: z.coerce.number().min(0).max(100000),
        special_price_override: z.coerce.number().min(0).max(100000).optional().nullable(),
        is_available: z.union([z.boolean(), z.number()]).optional(),
        sort_order: z.coerce.number().int().optional(),
      })
    )
    .optional(),
  images: z
    .array(
      z.object({
        id: z.string().optional(),
        image_url: safeMediaUrlSchema.optional(),
        url: safeMediaUrlSchema.optional(),
        cloudinary_public_id: z.string().trim().max(255).optional().nullable(),
        alt_text: z.string().trim().max(200).optional().nullable(),
        is_primary: z.union([z.boolean(), z.number()]).optional(),
        sort_order: z.coerce.number().int().optional(),
      })
    )
    .optional(),
});

export const qrCreateSchema = z.object({
  label: z.string().trim().min(1, 'Label is required').max(120),
  destination: z.string().trim().min(1, 'Destination is required').max(500),
  slug: z.string().trim().max(80).optional().nullable(),
});

export const qrUpdateSchema = z.object({
  label: z.string().trim().min(1).max(120).optional(),
  destination: z.string().trim().min(1).max(500).optional(),
  is_enabled: z.union([z.boolean(), z.number()]).optional(),
});

export const settingsUpdateSchema = z
  .object({
    special_markup_percent: z.coerce.number().min(0).max(200).optional(),
    rounding_step: z.coerce.number().int().min(1).max(100).optional(),
    dish_images_mode: z.enum(['off', 'selected', 'all']).optional(),
    menu_tabs_order: z
      .array(z.string().trim().min(1))
      .min(1, 'At least one menu tab is required')
      .max(50)
      .optional(),
    currency_symbol: z.string().trim().max(5).optional(),
    restaurant_name: z.string().trim().max(100).optional(),
    contact_phone: z.string().trim().max(30).optional(),
    contact_email: z.string().trim().email().optional(),
    address: z.string().trim().max(300).optional(),
  })
  .refine(
    (data) =>
      data.special_markup_percent !== undefined ||
      data.rounding_step !== undefined ||
      data.dish_images_mode !== undefined ||
      data.menu_tabs_order !== undefined ||
      Object.keys(data).length > 0,
    'At least one setting field must be provided'
  );

export const reorderBatchSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        sort_order: z.coerce.number().int().optional(),
        main_order: z.coerce.number().int().optional(),
        special_order: z.coerce.number().int().optional(),
      })
    )
    .min(1),
});

export const reviewOptionSchema = z.object({
  id: z.string().trim().min(1).max(60).optional(),
  label: z.string().trim().min(1, 'Option label is required').max(80),
  icon: z.string().trim().max(24).optional(),
  positiveOnly: z.boolean().optional(),
  sort_order: z.coerce.number().int().optional(),
  is_visible: z.boolean().optional(),
});

export const reviewOptionUpdateSchema = z.object({
  label: z.string().trim().min(1).max(80).optional(),
  icon: z.string().trim().max(24).optional(),
  positiveOnly: z.boolean().optional(),
  sort_order: z.coerce.number().int().optional(),
  is_visible: z.boolean().optional(),
});

export const galleryItemSchema = z.object({
  url: safeMediaUrlSchema.refine((u) => u.length > 0, 'Image URL is required'),
  category: z.string().trim().min(1).max(40).optional(),
  alt_text: z.string().trim().max(200).optional().nullable(),
  caption: z.string().trim().max(300).optional().nullable(),
  sort_order: z.coerce.number().int().optional(),
});

export const generateReviewSchema = z.object({
  stars: z.coerce.number().int().min(1).max(5),
  options: z.array(z.string()).max(14).optional(),
  selectedIds: z.array(z.string()).max(14).optional(),
  seed: z.coerce.number(),
  previousReview: z.string().max(400).optional().nullable(),
});

export const reviewEventSchema = z.object({
  type: z.enum(['started', 'submitted']),
  stars: z.number().int().min(1).max(5).nullable().optional(),
  optionIds: z.array(z.string().trim().min(1).max(64)).max(15).optional(),
});

const safeActionUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine((val) => {
    if (!val) return true;
    if ((val.startsWith('/') && !val.startsWith('//')) || val.startsWith('#')) return true;
    try {
      const parsed = new URL(val);
      return (
        parsed.protocol === 'https:' ||
        parsed.protocol === 'http:' ||
        parsed.protocol === 'tel:' ||
        parsed.protocol === 'mailto:'
      );
    } catch {
      return false;
    }
  }, 'Link must be a relative path (/...), anchor (#...), https/http, tel:, or mailto: URL');

export const homeShowcaseContentSchema = z.object({
  badge: z.string().trim().max(80).optional().default(''),
  heading: z.string().trim().min(1, 'Section heading is required').max(160),
  subtext: z.string().trim().max(400).optional().default(''),
  buttonText: z.string().trim().min(1, 'Button label is required').max(80),
  buttonLink: safeActionUrlSchema.optional().default('/gallery'),
  items: z
    .array(
      z.object({
        id: z.string().trim().max(80).optional(),
        title: z.string().trim().max(120).optional().default(''),
        caption: z.string().trim().max(200).optional().default(''),
        alt_text: z.string().trim().max(240).optional().nullable(),
        image_url: safeMediaUrlSchema.refine((u) => u.length > 0, 'Image URL is required'),
        public_id: z.string().trim().max(255).optional().nullable(),
      })
    )
    .max(40),
});

export const pureVegBannerContentSchema = z.object({
  eyebrow: z.string().trim().max(80).optional().default(''),
  headingLine1: z.string().trim().min(1, 'Primary heading is required').max(120),
  headingLine2Prefix: z.string().trim().max(40).optional().default(''),
  headingHighlight: z.string().trim().max(80).optional().default(''),
  description: z.string().trim().max(500).optional().default(''),
  buttonText: z.string().trim().min(1, 'Button label is required').max(80),
  buttonLink: safeActionUrlSchema.optional().default('/menu/'),
  fallbackImageUrl: safeMediaUrlSchema.optional().default('/images/hero-dish-card.jpg'),
  fallbackPublicId: z.string().trim().max(255).optional().nullable(),
  images: z
    .array(
      z.object({
        id: z.string().trim().max(80).optional(),
        url: safeMediaUrlSchema.refine((u) => u.length > 0, 'Image URL is required'),
        public_id: z.string().trim().max(255).optional().nullable(),
        alt_text: z.string().trim().max(240).optional().nullable(),
      })
    )
    .max(20),
});

export const aboutHeroContentSchema = z.object({
  intervalMs: z.coerce.number().int().min(1000, 'Interval must be at least 1000ms').max(10000, 'Interval must be at most 10000ms').optional().default(1800),
  fallbackImageUrl: safeMediaUrlSchema.optional().default('/images/hero-storefront.jpg'),
  slides: z
    .array(
      z.object({
        id: z.string().trim().max(80).optional(),
        url: safeMediaUrlSchema.refine((u) => u.length > 0, 'Slide image URL is required'),
        public_id: z.string().trim().max(255).optional().nullable(),
        alt_text: z.string().trim().max(240).optional().nullable(),
        caption: z.string().trim().max(120).optional().nullable(),
      })
    )
    .max(20),
});

export const aboutStoryContentSchema = z.object({
  eyebrow: z.string().trim().max(80).optional().default(''),
  headingPrefix: z.string().trim().max(80).optional().default(''),
  headingHighlight: z.string().trim().max(100).optional().default(''),
  narrative: z.string().trim().min(1, 'Story narrative is required').max(2000),
  quote: z.string().trim().max(1000).optional().default(''),
  author: z.string().trim().max(100).optional().default(''),
  authorRole: z.string().trim().max(120).optional().default(''),
  image_url: safeMediaUrlSchema.optional().default(''),
  image_public_id: z.string().trim().max(255).optional().nullable(),
  alt_text: z.string().trim().max(240).optional().default(''),
  fallbackImageUrl: safeMediaUrlSchema.optional().default('/images/hero-dish-card.jpg'),
});

export const navExploreContentSchema = z.object({
  badgeLeft: z.string().trim().max(100).optional().default(''),
  badgeRight: z.string().trim().max(80).optional().default(''),
  image_url: safeMediaUrlSchema.optional().default(''),
  image_public_id: z.string().trim().max(255).optional().nullable(),
  alt_text: z.string().trim().max(240).optional().default(''),
  fallbackImageUrl: safeMediaUrlSchema.optional().default('/images/hero-dish-card.jpg'),
  heading: z.string().trim().min(1, 'Heading is required').max(120),
  address: z.string().trim().max(300).optional().default(''),
  buttonText: z.string().trim().min(1, 'Button label is required').max(80),
  buttonLink: safeActionUrlSchema.optional().default('/menu/'),
  phone: z.string().trim().max(32).optional().default(''),
});
