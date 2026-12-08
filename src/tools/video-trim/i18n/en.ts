import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Trim video',
  short: 'Cut a clip out of an MP4, MOV, WebM or MKV video, fast or to the exact frame',
  description:
    'Choose where the clip starts and ends, and save just that part of a video. The fast cut copies the video as it is, with no loss in quality; the exact cut re-encodes it to start on the very frame you picked. MP4, MOV, WebM and MKV stay in their own format.',
  keywords: 'trim video cut video clip shorten video video cutter split mp4 cut webm cut mov mkv start end',
  underTheHood:
    'Mediabunny reads the video in a background worker, a piece at a time, and writes the clip in the same container. The fast cut copies the compressed video, so it starts at the keyframe at or before your start. The exact cut decodes and re-encodes the picture with your browser’s WebCodecs encoder; the sound is copied either way.',
  add: 'Add a video',
  drop: 'Drop a video here',
  run: 'Trim',
  loading: 'Reading the video…',
  noPreview: 'Your browser can’t play this video, so there’s no preview. You can still trim it by typing the times.',
  range: 'Clip',
  start: 'Start',
  end: 'End',
  timeHint: 'Minutes:seconds, like 1:05.5',
  setStart: 'Start here',
  setEnd: 'End here',
  length: 'Clip: {length} of {total}',
  mode: 'Cut',
  fast: 'Fast, lossless',
  exact: 'Exact frame',
  notes: {
    fastSnap: 'The fast cut starts at {time}, the keyframe before your start. Choose “Exact frame” to start right on it.',
    fastOnKey: 'Your start is on a keyframe, so the fast cut starts exactly there.',
    exactNote: 'Re-encoding is slower and can lose a little quality. The sound is copied as it is.',
  },
  exactOff: {
    noWebCodecs: 'Exact cuts need WebCodecs, which this browser doesn’t have. Fast cuts still work.',
    noDecoder: 'This browser can’t decode this video’s format, so it can’t re-encode it. Fast cuts still work.',
    noEncoder: 'This browser can’t encode video for this file type, so exact cuts aren’t available. Fast cuts still work.',
  },
  note: '{start} – {end}',
  resultLabel: 'Trimmed video',
  errors: {
    time: 'Type a time like 1:05 or 1:05.250.',
    order: 'The start must be before the end.',
    bounds: 'The times must be within the video, from 0:00 to {duration}.',
    unreadable: 'This file couldn’t be read as a video. It may be damaged or incomplete.',
    noVideo: 'This file has no video track. Audio-only files can’t be trimmed here.',
    copy: 'This video can’t be cut without re-encoding it. Try “Exact frame”.',
    encode: 'Re-encoding the video failed in this browser. Try the fast cut.',
    audio: 'The sound couldn’t be kept in this browser. Try the fast cut.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
