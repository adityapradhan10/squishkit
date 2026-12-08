import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Convert audio',
  short: 'Turn M4A, OGG, FLAC, WAV and other audio files into MP3, WAV, FLAC, Opus or AAC, many at once',
  description:
    'Turn audio that won’t play or upload into a file that does. Add one file or many (M4A, AAC, OGG, Opus, FLAC, WAV, MP3 and more), pick MP3, WAV, FLAC, Opus or AAC, and download them one by one or as a ZIP. Titles, artists and covers come along. Your files never leave your device.',
  keywords:
    'convert audio audio converter m4a to mp3 ogg to mp3 flac to mp3 wav to mp3 opus to mp3 aac to mp3 mp3 to wav flac to wav wav to flac voice message whatsapp voice memo mp3 converter batch',
  underTheHood:
    'Mediabunny reads each file in a background worker, a piece at a time. Sound that already is in the chosen format is copied, not re-encoded. MP3 is encoded with LAME (an LGPL encoder) and FLAC with libFLAC, each a separate file loaded only when needed; WAV is written directly; AAC and Opus use your browser’s own WebCodecs encoders where it has them. WMA, AIFF and copy-protected files can’t be opened.',
  add: 'Add audio files',
  drop: 'Drop audio files here',
  run: 'Convert',
  loading: 'Reading the file…',
  filesTitle: 'What happens to each file',
  channelCount: '{count, plural, =1 {Mono} =2 {Stereo} one {# channel} other {# channels}}',
  hz: '{value} Hz',
  bits: '{value}-bit',
  unknown: 'unknown',
  keep: 'Already {format}, so it stays as it is',
  copy: 'Copied to {format} without quality loss',
  encode: 'Converted to {details}',
  convertTo: 'Convert to',
  about: {
    mp3: 'Plays almost everywhere.',
    wav: 'Uncompressed: nothing is lost, but files are large. Good for editing.',
    flac: 'Compressed without loss: smaller than WAV, but not every device plays it.',
    opus: 'Sounds good at small sizes. Some older devices and apps can’t play it.',
    aac: 'An M4A file, which plays on nearly all phones and computers.',
  },
  blocked: '{formats}: {reason}',
  quality: 'Quality',
  shrink: 'Also re-encode files that already are {format}, if that makes them smaller',
  notes: {
    lossless:
      'WAV and FLAC can’t bring back quality that MP3, AAC, Ogg and similar files have already lost. The files get bigger, not better.',
    stereo: 'Surround sound is mixed down to stereo.',
    depth: '32-bit sound is saved as 24-bit, the most this FLAC encoder writes.',
    video: 'Only the main audio track is kept, without any video. To choose another track, use the “Extract audio from video” tool.',
    tags: 'Title, artist, album and cover are kept. Chapters and unusual tags may not be.',
    wavTags:
      'Title, artist, album and cover are kept, but many players don’t show them for WAV files. Chapters and unusual tags may not be kept.',
  },
  lame: 'MP3 is made with LAME, a free encoder under the LGPL license. It is loaded only when needed.',
  lameLink: 'LAME 3.100 source code',
  resultLabel: 'Converted audio',
  noPreview: 'Your browser can’t play this audio, so there’s no preview. You can still download it.',
  errors: {
    unreadable: 'This file couldn’t be read as audio. It may be damaged or incomplete.',
    noAudio: 'This file has no sound, so there’s nothing to convert.',
    unknown: 'The sound is in a format this tool doesn’t know, or the file is copy-protected.',
    noDecoder: 'This browser can’t decode this kind of sound. Another browser may.',
    noEncoder: 'This browser can’t make this format. Another browser may.',
    tooLong: 'The recording is too long for this format: the result wouldn’t fit in memory. Choose MP3 instead.',
    failed: 'Converting failed. The file may be damaged, or this browser may not handle it. Try another format or browser.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
