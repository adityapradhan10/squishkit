import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '调整图片尺寸和转换格式',
  short: '修改尺寸或格式：JPEG、PNG、WebP、AVIF',
  description: '按百分比、适应边框或精确尺寸调整照片大小，并在 JPEG、PNG、WebP 和 AVIF 之间转换。也可以打开 GIF 和 BMP。',
  keywords: '调整 尺寸 缩放 缩小 放大 像素 转换 jpg 转 png png 转 jpg webp avif gif bmp',
  underTheHood: '重采样在线性光下使用 Lanczos3 滤镜（与许多修图软件相同），然后在后台 Worker 中用 MozJPEG、libwebp、libavif 或 OxiPNG 重新编码。',
  add: '添加图片',
  run: '调整大小',
  drop: '把图片拖到这里',
  size: '尺寸',
  fit: '适应边框',
  percent: '百分比',
  exact: '精确尺寸',
  scale: '缩放（%）',
  maxWidth: '最大宽度',
  maxHeight: '最大高度',
  width: '宽度',
  height: '高度',
  px: '像素',
  fitHint: '保持比例。较小的图片保持原尺寸。',
  keepRatio: '保持比例（高度随宽度变化）',
  format: '格式',
  same: '与原图相同',
  quality: '质量',
  errors: {
    decode: '无法读取这张图片，它可能已损坏或使用了不常见的编码。',
    tooLarge: '图片或目标尺寸太大，无法在浏览器中处理（超过 1 亿像素）。',
    encode: '无法写入此格式，请换一种格式。',
  },
} as const satisfies Messages;
