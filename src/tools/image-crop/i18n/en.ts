import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Crop image',
  short: 'Crop a photo freely, to a fixed ratio, or to a circle or rounded shape',
  description:
    'Drag the box or type exact pixels to crop an image. Lock it to a ratio like 1:1, 4:5 or 16:9, or cut it into a circle or rounded square for avatars and icons. Works with JPEG, PNG, WebP, AVIF, GIF and BMP.',
  keywords:
    'crop image crop photo online cut picture aspect ratio 1:1 16:9 square crop circle crop avatar profile picture round image rounded corners',
  underTheHood:
    'The image is decoded in a background worker with your browser’s decoder (so phone photos are cropped the way they are shown), cut on a canvas, and re-encoded with MozJPEG, libwebp, libavif or OxiPNG. Circles and rounded corners leave transparent pixels outside the shape, which JPEG can’t store, so those are saved as PNG unless you pick WebP.',
  add: 'Add an image',
  run: 'Crop',
  drop: 'Drop an image here',
  editor: 'Crop area',
  editorHint:
    'Drag the box or its handles, or press outside it to start a new one. With the box focused, arrow keys move it and Shift + arrow keys resize it.',
  loadFailed: 'This image can’t be shown for cropping in your browser.',
  x: 'Left edge (X)',
  y: 'Top edge (Y)',
  width: 'Width',
  height: 'Height',
  px: 'px',
  reset: 'Reset',
  aspect: 'Aspect ratio',
  free: 'Free',
  original: 'Original',
  shape: 'Shape',
  rect: 'Rectangle',
  rounded: 'Rounded corners',
  circle: 'Circle or oval',
  radius: 'Corner radius (%)',
  shapeHint: 'Outside the shape becomes transparent, so JPEG isn’t available.',
  format: 'Format',
  same: 'Same as original',
  quality: 'Quality',
  resultAlt: 'Cropped image',
  errors: {
    decode: 'This image couldn’t be read. It may be damaged or use an unusual encoding.',
    tooLarge: 'The image is too large to process in a browser (over 100 megapixels).',
    encode: 'Couldn’t write this format. Try another format.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
