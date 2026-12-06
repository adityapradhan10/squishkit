import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Images to PDF',
  short: 'Turn photos, scans and screenshots into one PDF, one image per page',
  description: 'Put JPEG, PNG, WebP, AVIF, GIF or BMP images into a single PDF, in the order you choose. Pick A4, Letter or the image’s own size, the orientation and the margins. Photos keep their full quality.',
  keywords: 'images to pdf jpg to pdf png to pdf photo to pdf convert pictures to pdf combine images into pdf scan to pdf screenshot to pdf',
  underTheHood:
    'pdf-lib (MIT) builds the PDF in a background worker. JPEG files go in byte for byte, so there is no quality loss, and phone photos are turned upright from their EXIF orientation. PNG is embedded losslessly. WebP, AVIF, GIF (first frame) and BMP are decoded by your browser and stored as PNG if they have transparency, otherwise as JPEG at quality 92. Metadata inside JPEG files stays in them.',
  add: 'Add images',
  drop: 'Drop images here',
  run: 'Make PDF',
  orderHint: 'One image per page, from top to bottom. Use the arrows to change the order.',
  pageSize: 'Page size',
  sizes: { a4: 'A4', letter: 'US Letter', image: 'Same as image', legal: 'US Legal', a5: 'A5', a3: 'A3' },
  orientation: 'Orientation',
  orientations: { auto: 'Match each image', portrait: 'Portrait', landscape: 'Landscape' },
  margin: 'Margin',
  margins: { none: 'None', small: 'Small (6 mm)', large: 'Large (13 mm)' },
  imageSizeHint: 'Each page is the image’s size at 96 pixels per inch.',
  errors: {
    decode: 'Image {n} couldn’t be read. It may be damaged; remove it and try again.',
    tooLarge: 'Image {n} is too large to process in a browser (over 100 megapixels).',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
