/**
 * A picture per category.
 *
 * One map, because four screens needed it — the tiles on the home page, the all-categories grid,
 * the header of a single category page, and the fallback on a product card with no photograph.
 * Three copies of this had already started to drift.
 *
 * Keyed by slug with a fallback, so a category an admin adds tomorrow gets the generic produce
 * shot rather than a broken image. Requiring a picture per category would attach a second job to
 * a thirty-second task, and the categories are seeded data an operator edits from a form.
 */
const CATEGORY_IMAGE: Record<string, string> = {
  crops: '/assets/agriculture/categories/grains-rice.webp',
  vegetables: '/assets/agriculture/products/vegetables/dhaka-fresh-vegetables.webp',
  fruit: '/assets/agriculture/categories/fruits.webp',
  fruits: '/assets/agriculture/categories/fruits.webp',
  mango: '/assets/agriculture/categories/fruits.webp',
  cauliflower: '/assets/agriculture/products/vegetables/dhaka-fresh-vegetables.webp',
  fish: '/assets/agriculture/banners/fresh-produce-banner.webp',
  meat: '/assets/agriculture/banners/fresh-produce-banner.webp',
  dairy: '/assets/agriculture/banners/fresh-produce-banner.webp',
  oil: '/assets/agriculture/categories/grains-rice.webp',
  spices: '/assets/agriculture/products/vegetables/bangladeshi-tomatoes.webp',
  pulses: '/assets/agriculture/categories/grains-rice.webp',
  seeds: '/assets/agriculture/learning/cultivation.webp',
  fertiliser: '/assets/agriculture/learning/cultivation.webp',
  equipment: '/assets/agriculture/banners/harvest-banner.webp',
  other: '/assets/agriculture/products/pumpkin/bangladesh-pumpkin.webp',
};

const FALLBACK = '/assets/agriculture/banners/fresh-produce-banner.webp';

export function categoryImage(
  slugOrCategory: string | { slug: string; image?: string | null },
  customImage?: string | null,
): string {
  if (typeof slugOrCategory === 'object' && slugOrCategory !== null) {
    if (slugOrCategory.image && slugOrCategory.image.trim() !== '') {
      return slugOrCategory.image;
    }
    return CATEGORY_IMAGE[slugOrCategory.slug] ?? FALLBACK;
  }
  if (customImage && customImage.trim() !== '') return customImage;
  return CATEGORY_IMAGE[slugOrCategory] ?? FALLBACK;
}

/**
 * Which categories lead the home page.
 *
 * Fixed rather than computed from listing counts. "Popular" derived from what happens to be in
 * stock this week would reshuffle the front page every few days, which is disorienting for people
 * who navigate by position — and on a young marketplace it mostly measures which supplier
 * uploaded last, not what buyers want.
 */
export const POPULAR_CATEGORIES = [
  'crops',
  'vegetables',
  'fruits',
  'mango',
  'cauliflower',
  'dairy',
] as const;
