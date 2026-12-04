import { MAX_LISTING_PHOTOS } from '@krishibid/shared';

export { MAX_LISTING_PHOTOS };

/**
 * Local Round 1 demo photo handler: reads selected image files as data URLs
 * in the browser without uploading to any external server.
 */
export async function uploadListingPhotos(
  files: File[],
  onProgress?: (p: { ratio: number | null }) => void,
): Promise<string[]> {
  const limited = files.slice(0, MAX_LISTING_PHOTOS);
  onProgress?.({ ratio: 0.25 });

  const urls = await Promise.all(
    limited.map(
      (file) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            resolve(
              typeof reader.result === 'string'
                ? reader.result
                : '/assets/agriculture/banners/fresh-produce-banner.webp',
            );
          };
          reader.onerror = () => reject(new Error('Failed to read local image file'));
          reader.readAsDataURL(file);
        }),
    ),
  );

  onProgress?.({ ratio: 1 });
  return urls;
}
