import { Link } from 'react-router-dom';

export type BrandLogoVariant =
  | 'horizontal'
  | 'compact'
  | 'stacked'
  | 'symbol'
  | 'light'
  | 'dark';

const ASSET_MAP: Record<
  BrandLogoVariant,
  { src: string; width: number; height: number }
> = {
  horizontal: {
    src: '/assets/brand/01_Source_Vectors_SVG/krishibid-ai_primary-horizontal.svg',
    width: 860,
    height: 220,
  },
  compact: {
    src: '/assets/brand/01_Source_Vectors_SVG/krishibid-ai_compact-mobile.svg',
    width: 680,
    height: 160,
  },
  stacked: {
    src: '/assets/brand/01_Source_Vectors_SVG/krishibid-ai_stacked.svg',
    width: 600,
    height: 390,
  },
  symbol: {
    src: '/assets/brand/01_Source_Vectors_SVG/krishibid-ai_symbol-only.svg',
    width: 200,
    height: 200,
  },
  light: {
    src: '/assets/brand/01_Source_Vectors_SVG/krishibid-ai_monochrome-light.svg',
    width: 860,
    height: 220,
  },
  dark: {
    src: '/assets/brand/01_Source_Vectors_SVG/krishibid-ai_monochrome-dark.svg',
    width: 860,
    height: 220,
  },
};

export interface BrandLogoProps {
  variant?: BrandLogoVariant;
  /** Responsive height class, e.g. "h-9" or "h-10 sm:h-11". */
  className?: string;
  /** Optional link destination; omit for non-interactive placement. */
  to?: string;
  alt?: string;
}

/**
 * Single source of truth for the official KrishiBid AI Concept A (Field & Digital Market) logo.
 */
export default function BrandLogo({
  variant = 'horizontal',
  className = 'h-10 w-auto',
  to,
  alt = 'KrishiBid AI — National AgriTech Bangladesh',
}: BrandLogoProps) {
  const asset = ASSET_MAP[variant];

  const img = (
    <img
      src={asset.src}
      alt={alt}
      width={asset.width}
      height={asset.height}
      decoding="async"
      className={`block object-contain ${className}`}
    />
  );

  if (!to) return img;

  return (
    <Link
      to={to}
      className="inline-flex shrink-0 items-center focus-visible:rounded-lg"
      aria-label={alt}
    >
      {img}
    </Link>
  );
}
