import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Compress images',
  short: 'Make JPEG, PNG, WebP and AVIF files smaller',
  description: 'Shrink photos and graphics with modern encoders and compare before and after. Many files at once, nothing uploaded.',
  keywords: 'compress image photo picture reduce size smaller optimize jpeg jpg png webp avif kb mb',
  underTheHood:
    'Images are decoded by your browser and re-encoded in a background worker with MozJPEG, libwebp, libavif or OxiPNG compiled to WebAssembly. Re-encoding also drops hidden metadata such as GPS location.',
  add: 'Add images',
  run: 'Compress',
  drop: 'Drop images here',
  format: 'Output format',
  same: 'Same as original',
  formatHint: 'WebP and AVIF are usually much smaller than JPEG and work in all current browsers.',
  quality: 'Quality',
  qualityHint: 'Around 75 looks the same as the original for most photos. PNG is always lossless.',
  kept: 'already optimal, kept as is',
  errors: {
    decode: 'This image couldn’t be read. It may be damaged or use an unusual encoding.',
    tooLarge: 'This image has too many pixels to process in a browser (over 100 megapixels).',
    encode: 'Couldn’t write this format. Try another output format.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
