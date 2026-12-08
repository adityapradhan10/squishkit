import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '转换音频',
  short: '将 M4A、OGG、FLAC、WAV 等音频文件转换为 MP3、WAV、FLAC、Opus 或 AAC，可批量处理',
  description:
    '把无法播放或上传的音频变成可以使用的文件。添加一个或多个文件（M4A、AAC、OGG、Opus、FLAC、WAV、MP3 等），选择 MP3、WAV、FLAC、Opus 或 AAC，然后逐个下载或打包为 ZIP 下载。标题、艺术家和封面都会保留。您的文件绝不会离开您的设备。',
  keywords:
    '转换音频 音频转换器 m4a 转 mp3 ogg 转 mp3 flac 转 mp3 wav 转 mp3 opus 转 mp3 aac 转 mp3 mp3 转 wav flac 转 wav wav 转 flac 语音消息 录音 mp3 转换器 批量 convert audio',
  underTheHood:
    'Mediabunny 在后台 worker 中分段读取每个文件。已经是所选格式的声音会直接复制，不会重新编码。MP3 用 LAME（LGPL 编码器）编码，FLAC 用 libFLAC 编码，两者都是单独的文件，仅在需要时加载；WAV 直接写入；AAC 和 Opus 使用浏览器自带的 WebCodecs 编码器（如果有）。无法打开 WMA、AIFF 和受版权保护的文件。',
  add: '添加音频文件',
  drop: '将音频文件拖放到此处',
  run: '转换',
  loading: '正在读取文件…',
  filesTitle: '每个文件的处理方式',
  channelCount: '{count, plural, =1 {单声道} =2 {立体声} other {# 声道}}',
  hz: '{value} Hz',
  bits: '{value} 位',
  unknown: '未知',
  keep: '已经是 {format}，保持原样',
  copy: '复制为 {format}，无质量损失',
  encode: '转换为 {details}',
  convertTo: '转换为',
  about: {
    mp3: '几乎在任何地方都能播放。',
    wav: '未压缩：没有任何损失，但文件较大。适合编辑。',
    flac: '无损压缩：比 WAV 小，但并非所有设备都能播放。',
    opus: '体积小、音质好。部分旧设备和应用无法播放。',
    aac: 'M4A 文件，几乎所有手机和电脑都能播放。',
  },
  blocked: '{formats}：{reason}',
  quality: '质量',
  shrink: '如果能减小体积，也重新编码已经是 {format} 的文件',
  notes: {
    lossless: 'WAV 和 FLAC 无法恢复 MP3、AAC、Ogg 等文件已经损失的音质。文件只会变大，不会变好。',
    stereo: '环绕声会混合为立体声。',
    depth: '32 位声音会保存为 24 位，这是此 FLAC 编码器支持的最高位深。',
    video: '仅保留主音轨，不保留视频。要选择其他音轨，请使用“从视频中提取音频”工具。',
    tags: '标题、艺术家、专辑和封面会保留。章节和不常见的标签可能不会保留。',
    wavTags: '标题、艺术家、专辑和封面会保留，但许多播放器不会为 WAV 文件显示这些信息。章节和不常见的标签可能不会保留。',
  },
  lame: 'MP3 由 LAME 生成，这是一个采用 LGPL 许可证的自由编码器，仅在需要时加载。',
  lameLink: 'LAME 3.100 源代码',
  resultLabel: '转换后的音频',
  noPreview: '您的浏览器无法播放此音频，因此没有预览。您仍然可以下载它。',
  errors: {
    unreadable: '无法将此文件作为音频读取。它可能已损坏或不完整。',
    noAudio: '此文件没有声音，因此没有可转换的内容。',
    unknown: '声音采用了此工具不认识的格式，或者文件受版权保护。',
    noDecoder: '此浏览器无法解码这种声音。其他浏览器也许可以。',
    noEncoder: '此浏览器无法生成这种格式。其他浏览器也许可以。',
    tooLong: '录音对这种格式来说太长：结果会超出内存。请改选 MP3。',
    failed: '转换失败。文件可能已损坏，或此浏览器无法处理它。请尝试其他格式或浏览器。',
  },
} as const satisfies Messages;
