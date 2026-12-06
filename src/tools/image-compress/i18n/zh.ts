import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '压缩图片',
  short: '缩小 JPEG、PNG、WebP 和 AVIF 文件',
  description: '用现代编码器压缩照片和图形，并对比压缩前后效果。可一次处理多个文件，不上传任何内容。',
  keywords: '压缩 图片 照片 减小 体积 优化 jpeg jpg png webp avif kb mb',
  underTheHood: '图片由浏览器解码，再在后台 Worker 中用编译为 WebAssembly 的 MozJPEG、libwebp、libavif 或 OxiPNG 重新编码。重新编码也会去掉 GPS 位置等隐藏的元数据。',
  add: '添加图片',
  run: '压缩',
  drop: '把图片拖到这里',
  format: '输出格式',
  same: '与原图相同',
  formatHint: 'WebP 和 AVIF 通常比 JPEG 小得多，所有现代浏览器都支持。',
  quality: '质量',
  qualityHint: '对大多数照片来说，75 左右看起来和原图一样。PNG 始终是无损的。',
  kept: '已是最优，保持原样',
  errors: {
    decode: '无法读取这张图片，它可能已损坏或使用了不常见的编码。',
    tooLarge: '这张图片像素太多，无法在浏览器中处理（超过 1 亿像素）。',
    encode: '无法写入此格式，请换一种输出格式。',
  },
} as const satisfies Messages;
