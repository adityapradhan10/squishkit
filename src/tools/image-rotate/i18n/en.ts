import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Rotate, flip & straighten images',
  short: 'Turn photos by 90°, mirror them, or level a tilted horizon',
  description:
    'Rotate images left or right, flip them horizontally or vertically, and straighten a crooked photo by a fraction of a degree. JPEGs that are only turned or flipped keep every pixel: just their orientation tag changes. Several images at once.',
  keywords:
    'rotate image rotate photo 90 degrees flip image mirror image straighten photo level horizon fix sideways photo turn picture upside down lossless jpeg rotation',
  underTheHood:
    'Quarter turns and flips are exact: they are the eight EXIF orientations, combined with the one your photo already has. For a JPEG kept as JPEG with no straightening, only that orientation tag is rewritten (or a small EXIF block is added), so the image data is untouched; all current browsers, phones and photo apps honour it. Anything else is drawn on a canvas in a background worker, with high-quality smoothing for straightening, and re-encoded with MozJPEG, libwebp, libavif or OxiPNG.',
  add: 'Add images',
  run: 'Apply',
  drop: 'Drop images here',
  preview: 'Preview of the first image',
  left: 'Rotate left 90°',
  right: 'Rotate right 90°',
  flipH: 'Flip horizontally',
  flipV: 'Flip vertically',
  reset: 'Reset',
  straighten: 'Straighten',
  angle: 'Angle',
  corners: 'Corners',
  crop: 'Crop to fill',
  expand: 'Keep the whole image',
  cropHint: 'Trims the edges so there are no empty corners. The proportions stay the same.',
  expandHint: 'Makes the canvas bigger. Empty corners are transparent, or white in JPEG.',
  lossless: 'Lossless for JPEG when only turning or flipping',
  losslessHint: 'The pixels aren’t re-compressed; only the orientation tag changes. A few very old programs ignore that tag.',
  losslessOff: 'Straightening or a new format needs re-encoding, so JPEGs are re-compressed this time.',
  losslessNote: 'lossless',
  format: 'Format',
  same: 'Same as original',
  quality: 'Quality',
  resultAlt: 'Rotated image',
  errors: {
    decode: 'This image couldn’t be read. It may be damaged or use an unusual encoding.',
    tooLarge: 'The image is too large to process in a browser (over 100 megapixels).',
    encode: 'Couldn’t write this format. Try another format.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
