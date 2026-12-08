import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Compress video',
  short: 'Make an MP4, MOV, WebM or MKV video small enough to send, by quality or to a size you choose',
  description:
    'Make a video smaller so it fits in an email, a chat or an upload limit. Pick a quality, or type the size you need, such as 25 MB, and see the estimated result before you start. You can also lower the resolution or remove the sound. Your video never leaves your device.',
  keywords: 'compress video reduce video size shrink video smaller video video compressor mp4 compressor 25mb discord email whatsapp resize 1080p 720p 480p mov webm mkv',
  underTheHood:
    'Mediabunny reads the video in a background worker, a piece at a time, and your browser’s own WebCodecs encoder re-encodes the picture. H.264 in an MP4 is used where the browser can make it, and VP9, VP8 or AV1 in a WebM otherwise. The main sound track is copied when it is already small. If the result comes out too large, the video is encoded again at a lower bitrate, up to three times in all.',
  add: 'Add a video',
  drop: 'Drop a video here',
  run: 'Compress',
  loading: 'Reading the video…',
  noPreview: 'Your browser can’t play this video, so there’s no preview.',
  size: 'Size',
  length: 'Length',
  resolution: 'Resolution',
  video: 'Video',
  audio: 'Audio',
  bitrate: 'Bitrate',
  none: 'None',
  unknown: 'Unknown',
  goal: 'Goal',
  goals: { small: 'Smaller file', balanced: 'Balanced', high: 'Higher quality', target: 'Target size' },
  target: 'Largest size',
  targetHint: 'The result is approximate and aims a little under this size.',
  keepSize: 'Original',
  sound: 'Sound',
  keepSound: 'Keep',
  removeSound: 'Remove',
  estimate: 'Estimated size:',
  about: 'about {size}',
  savedAs: 'Saved as {container} with {video} video and {audio} sound.',
  savedAsSilent: 'Saved as {container} with {video} video and no sound.',
  webm: 'This browser can’t save this video as an H.264 MP4, so it will be a WebM. Some older devices and apps can’t play WebM.',
  warnings: {
    blurry: 'That is very little data for this resolution, so the picture may look blurry. A lower resolution or a larger size will look better.',
    notSmaller: 'This video is already compressed about as far as it goes, so the result may not be smaller. A lower resolution helps most.',
  },
  problems: {
    noWebCodecs: 'Compressing needs WebCodecs, which this browser doesn’t have. Try an up-to-date Chrome, Edge, Firefox or Safari.',
    noDecoder: 'This browser can’t decode this video’s format, so it can’t compress it. Another browser may be able to.',
    noEncoder: 'This browser can’t encode video at this resolution. Try a lower resolution or another browser.',
    audio: 'This browser can’t convert this video’s sound. Remove the sound to compress the picture, or try another browser.',
    already: 'This video is {size}, already within that size. Type a smaller one.',
    tooSmall: 'This video is too long for that size at this resolution. Type a larger size, choose a lower resolution or remove the sound.',
  },
  overTarget: 'Over your target size: this browser’s encoder couldn’t go lower at this resolution',
  resultLabel: 'Compressed video',
  errors: {
    unreadable: 'This file couldn’t be read as a video. It may be damaged or incomplete.',
    noVideo: 'This file has no video track, so there’s nothing to compress.',
    encode: 'Compressing failed in this browser. The video may be damaged, or its encoder may not handle it. Try a lower resolution or another browser.',
    notSmaller: 'The result would be {size}, no smaller than your video, so your original is the better file. Try “Smaller file”, a lower resolution or removing the sound.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
