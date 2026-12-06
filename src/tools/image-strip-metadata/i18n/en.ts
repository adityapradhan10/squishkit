import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Remove photo metadata',
  short: 'Strip GPS location, camera and other hidden data from photos',
  description:
    'See and remove the hidden data in JPEG, PNG and WebP files: GPS location, camera and serial number, date taken, editing software and AI prompts. The picture itself is not re-encoded, so quality stays exactly the same.',
  keywords: 'remove exif metadata gps location strip privacy clean photo xmp iptc camera serial date png text prompt',
  underTheHood:
    'The file is rewritten block by block in a background worker: metadata blocks (EXIF, XMP, IPTC, comments, PNG text) are dropped and the image data is copied unchanged. No decoding, no quality loss.',
  add: 'Add photos',
  drop: 'Drop photos here',
  keepOrientation: 'Keep rotation',
  keepOrientationHint: 'Phones store “rotate this photo” in the metadata. Keeping it means the photo stays the right way up; nothing else is kept.',
  keepIcc: 'Keep colour profile',
  keepIccHint: 'The colour profile makes colours look right. It holds no personal information.',
  foundIn: 'Found in {name}',
  gpsWarn: 'This photo contained the exact place where it was taken.',
  nothing: 'No hidden data found. The file was already clean.',
  nothingShort: 'nothing found',
  removedNote: 'removed {list}',
  keptIcc: 'colour profile',
  keptOrientation: 'rotation',
  fields: {
    gps: 'GPS location',
    camera: 'Camera',
    lens: 'Lens',
    serial: 'Serial number',
    taken: 'Date taken',
    author: 'Author',
    software: 'Software',
    text: 'Text fields',
    removed: 'Removed',
    kept: 'Kept',
  },
  blocks: {
    exif: 'EXIF',
    xmp: 'XMP',
    iptc: 'IPTC',
    comment: 'comment',
    text: 'text fields',
    time: 'edit time',
    icc: 'colour profile',
    trailer: 'data after the image',
    other: 'other blocks',
  },
  errors: {
    corrupt: 'This file seems damaged or incomplete, so it couldn’t be cleaned safely.',
    unsupported: 'This format isn’t supported here.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
