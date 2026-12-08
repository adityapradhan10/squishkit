import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '裁剪视频',
  short: '从 MP4、MOV、WebM 或 MKV 视频中剪出一段，可快速剪切或精确到帧',
  description:
    '选择片段的开始和结束位置，只保存视频中的这一部分。快速剪切按原样复制视频，画质无损；精确剪切会重新编码，从你选中的那一帧开始。MP4、MOV、WebM 和 MKV 保持原有格式。',
  keywords: '裁剪视频 剪切视频 视频片段 缩短视频 视频剪辑 截取视频 mp4 剪切 webm mov mkv 开始 结束 trim video',
  underTheHood:
    'Mediabunny 在后台线程中分段读取视频，并以相同的容器格式写出片段。快速剪切复制已压缩的视频，因此从你的开始时间或之前最近的关键帧开始。精确剪切使用浏览器的 WebCodecs 编码器对画面解码并重新编码；两种方式都直接复制声音。',
  add: '添加视频',
  drop: '把视频拖到这里',
  run: '裁剪',
  loading: '正在读取视频…',
  noPreview: '你的浏览器无法播放此视频，因此没有预览。你仍然可以输入时间来裁剪。',
  range: '片段',
  start: '开始',
  end: '结束',
  timeHint: '分:秒，例如 1:05.5',
  setStart: '从这里开始',
  setEnd: '到这里结束',
  length: '片段：{length}，共 {total}',
  mode: '剪切方式',
  fast: '快速，无损',
  exact: '精确到帧',
  notes: {
    fastSnap: '快速剪切从 {time} 开始，这是你开始时间之前的关键帧。选择“精确到帧”可从该处准确开始。',
    fastOnKey: '你的开始时间正好在关键帧上，因此快速剪切从那里准确开始。',
    exactNote: '重新编码较慢，画质可能略有下降。声音按原样复制。',
  },
  exactOff: {
    noWebCodecs: '精确剪切需要 WebCodecs，而此浏览器不支持。快速剪切仍然可用。',
    noDecoder: '此浏览器无法解码这个视频的格式，因此无法重新编码。快速剪切仍然可用。',
    noEncoder: '此浏览器无法为这种文件类型编码视频，因此无法精确剪切。快速剪切仍然可用。',
  },
  note: '{start} – {end}',
  resultLabel: '裁剪后的视频',
  errors: {
    time: '请输入类似 1:05 或 1:05.250 的时间。',
    order: '开始时间必须早于结束时间。',
    bounds: '时间必须在视频范围内，从 0:00 到 {duration}。',
    unreadable: '无法将此文件作为视频读取。它可能已损坏或不完整。',
    noVideo: '此文件没有视频轨道。这里无法裁剪纯音频文件。',
    copy: '此视频必须重新编码才能剪切。请尝试“精确到帧”。',
    encode: '在此浏览器中重新编码视频失败。请尝试快速剪切。',
    audio: '在此浏览器中无法保留声音。请尝试快速剪切。',
  },
} as const satisfies Messages;
