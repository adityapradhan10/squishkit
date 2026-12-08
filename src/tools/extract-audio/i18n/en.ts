import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Extract audio from video',
  short: 'Save the sound of an MP4, MOV, WebM or MKV video as its own file, unchanged or as MP3, WAV, AAC or Opus',
  description:
    'Pull the audio track out of a video and save it as a file of its own. The original option copies the sound exactly as it is, with no loss in quality; or re-encode it as MP3, WAV, AAC or Opus. If the video has several audio tracks, you choose which one. Your video never leaves your device.',
  keywords: 'extract audio from video video to mp3 mp4 to mp3 video to audio rip audio save sound strip audio m4a wav aac opus soundtrack',
  underTheHood:
    'Mediabunny reads the video in a background worker, a piece at a time, and writes just the audio track. Copying moves the compressed sound across untouched. MP3 is encoded with LAME (an LGPL encoder, loaded as a separate file only when you pick MP3); WAV is written directly; AAC and Opus use your browser’s own WebCodecs encoders where it has them.',
  add: 'Add a video',
  drop: 'Drop a video here',
  run: 'Extract audio',
  loading: 'Reading the video…',
  tracksTitle: 'Audio in this video',
  track: 'Track {n}',
  codec: 'Format',
  channels: 'Channels',
  channelCount: '{count, plural, =1 {Mono} =2 {Stereo} one {# channel} other {# channels}}',
  rate: 'Sample rate',
  hz: '{value} Hz',
  length: 'Length',
  language: 'Language',
  unknown: 'Unknown',
  pickTrack: 'Audio track',
  trackOption: 'Track {n}: {details}',
  format: 'Save as',
  copy: 'Original (no re-encode)',
  recommended: 'Recommended',
  mp3: 'MP3',
  wav: 'WAV',
  aac: 'AAC',
  opus: 'Opus',
  quality: 'Quality',
  notes: {
    copy: 'The sound is copied exactly as it is: no loss in quality, and fast. Saved as a {type} file.',
    mp3: 'Re-encodes the sound as MP3, which plays almost everywhere. A little quality is lost.',
    wav: 'Saves the sound as uncompressed 16-bit WAV. Nothing more is lost, but the file is large.',
    aac: 'Re-encodes the sound as AAC in an M4A file, using your browser’s encoder.',
    opus: 'Re-encodes the sound as Opus, using your browser’s encoder.',
  },
  off: {
    noCopy: 'This audio can’t be saved as it is in a file of its own. Choose another format.',
    noDecoder: 'This browser can’t decode this audio’s format, so it can’t re-encode it. Copying the original still works.',
    noEncoder: 'This browser can’t encode this format. MP3 and WAV work here.',
  },
  lame: 'MP3 is made with LAME, a free encoder under the LGPL license. It is loaded only when you choose MP3.',
  lameLink: 'LAME 3.100 source code',
  note: '{codec} · {length}',
  resultLabel: 'Extracted audio',
  noPreview: 'Your browser can’t play this audio, so there’s no preview. You can still download it.',
  errors: {
    unreadable: 'This file couldn’t be read as a video. It may be damaged or incomplete.',
    noAudio: 'This video has no audio track, so there’s nothing to extract.',
    copy: 'This audio can’t be copied as it is. Choose another format.',
    encode: 'Re-encoding the audio failed in this browser. Try the original or WAV.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
