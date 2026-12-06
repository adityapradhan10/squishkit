import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Resize & convert images',
  short: 'Change size or format: JPEG, PNG, WebP, AVIF',
  description: 'Resize photos by percentage, to fit a box or to an exact size, and convert between JPEG, PNG, WebP and AVIF. GIF and BMP can be opened too.',
  keywords: 'resize image scale shrink enlarge dimensions pixels convert jpg to png png to jpg webp avif gif bmp',
  underTheHood:
    'Resampling uses the Lanczos3 filter in linear light (the same as many photo editors), then the image is re-encoded with MozJPEG, libwebp, libavif or OxiPNG in a background worker.',
  add: 'Add images',
  run: 'Resize',
  drop: 'Drop images here',
  size: 'Size',
  fit: 'Fit inside',
  percent: 'Percentage',
  exact: 'Exact size',
  scale: 'Scale (%)',
  maxWidth: 'Max width',
  maxHeight: 'Max height',
  width: 'Width',
  height: 'Height',
  px: 'px',
  fitHint: 'Keeps proportions. Smaller images are left at their size.',
  keepRatio: 'Keep proportions (height follows width)',
  format: 'Format',
  same: 'Same as original',
  quality: 'Quality',
  errors: {
    decode: 'This image couldn’t be read. It may be damaged or use an unusual encoding.',
    tooLarge: 'The image or the requested size is too large to process in a browser (over 100 megapixels).',
    encode: 'Couldn’t write this format. Try another format.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
