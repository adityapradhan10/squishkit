import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Convert video',
  short: 'Turn a MOV, MKV, WebM or MP4 video into MP4, WebM, MOV or MKV, without quality loss where possible',
  description:
    'Turn a video that won’t play or upload into one that does. Pick MP4, WebM, MOV or MKV, and the picture and sound are copied without quality loss whenever the new format can hold them. You see what happens to each track before you start. Your video never leaves your device.',
  keywords: 'convert video video converter mov to mp4 mkv to mp4 webm to mp4 mp4 to webm mp4 to mov mp4 to mkv change video format iphone video hevc h265 to h264 remux',
  underTheHood:
    'Mediabunny reads the video in a background worker, a piece at a time, and moves the tracks into the new file as they are. Only tracks the new format can’t hold are re-encoded, with your browser’s own WebCodecs encoders, at a bitrate close to the original. The title, cover picture and rotation are kept where the format allows it. AVI, WMV and FLV can’t be opened.',
  add: 'Add a video',
  drop: 'Drop a video here',
  run: 'Convert',
  loading: 'Reading the video…',
  noPreview: 'Your browser can’t play this video, so there’s no preview.',
  noResultPreview: 'Your browser can’t play the converted video, so there’s no preview. Another app may play it.',
  format: 'Format',
  size: 'Size',
  length: 'Length',
  resolution: 'Resolution',
  video: 'Video',
  audio: 'Audio',
  none: 'None',
  unknown: 'Unknown',
  convertTo: 'Convert to',
  codecs: 'Codecs',
  modes: { keep: 'Copy if possible', wide: 'Most compatible' },
  summary: {
    copy: 'Everything kept is copied as it is: fast, with no quality loss.',
    sound: 'The picture is copied with no quality loss. Only sound is re-encoded.',
    encode: 'The picture is re-encoded. That takes a while and loses a little quality.',
  },
  copied: '{codec}, copied',
  encoded: '{from} → {to}, re-encoded',
  notKept: '{codec}, not kept',
  subtitles: 'Subtitles',
  chapters: 'Chapters',
  data: 'Data (such as camera motion)',
  attachments: 'Attached files (such as fonts)',
  lost: 'Not kept',
  dropped: 'This browser can’t convert one or more tracks, so the new video won’t have them.',
  noSound: 'This browser can’t convert this video’s sound to this format, so the new video will be silent. Another format or browser may keep it.',
  reach: {
    webm: 'WebM plays in browsers. Some phones, TVs and apps can’t play it.',
    mkv: 'MKV plays in apps such as VLC. Many browsers, phones and websites don’t accept it.',
  },
  notes: {
    narrow: 'These codecs fit in this format, but some devices, apps and websites can’t play them. H.264 with AAC plays nearly everywhere.',
    noAac: 'This browser can’t turn all of the sound into AAC, so some devices may play the video without it.',
    turned: 'This format can’t store that the video is rotated or mirrored, so the picture is redrawn the right way.',
    hidden: 'This video hides a part that was trimmed off its start. This format can’t hide it, so the picture is redrawn without it.',
    hdr: 'This is an HDR video. Re-encoding turns it into standard range, so colors may look different.',
    transparent: 'Transparent parts of the picture won’t stay transparent.',
    stereo: 'Surround sound is mixed down to stereo.',
  },
  blocked: {
    same: '{name}: your video already is this, so nothing would change.',
    unknown: '{name}: this video’s codec isn’t supported.',
    noWebCodecs: '{name}: the picture would have to be re-encoded, which needs WebCodecs. This browser doesn’t have it.',
    noDecoder: '{name}: the picture would have to be re-encoded, and this browser can’t decode it.',
    noEncoder: '{name}: this browser can’t encode the video codec it needs at this resolution.',
  },
  nothing: 'This video can’t be converted in this browser.',
  resultLabel: 'Converted video',
  errors: {
    unreadable: 'This file couldn’t be read as a video. It may be damaged or incomplete.',
    noVideo: 'This file has no video track, so there’s nothing to convert.',
    encode: 'Converting failed in this browser. The video may be damaged, or the browser’s encoder may not handle it. Try another format or browser.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
