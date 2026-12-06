import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '裁剪图片',
  short: '自由裁剪照片，或按固定比例裁剪，或裁成圆形、圆角形状',
  description:
    '拖动裁剪框或输入精确像素来裁剪图片。可锁定 1:1、4:5、16:9 等比例，也可裁成圆形或圆角方形，用作头像和图标。支持 JPEG、PNG、WebP、AVIF、GIF 和 BMP。',
  keywords: '裁剪图片 在线裁剪照片 剪切图片 宽高比 1:1 16:9 方形裁剪 圆形裁剪 头像 圆形图片 圆角 crop image',
  underTheHood:
    '图片在后台工作线程中用浏览器自带的解码器解码（因此手机照片会按显示的方向裁剪），在画布上裁切，再用 MozJPEG、libwebp、libavif 或 OxiPNG 重新编码。圆形和圆角会在形状外留下透明像素，而 JPEG 无法保存透明，因此除非你选择 WebP，否则会保存为 PNG。',
  add: '添加图片',
  run: '裁剪',
  drop: '将图片拖放到这里',
  editor: '裁剪区域',
  editorHint: '拖动裁剪框或其手柄，或在框外按下以重新框选。裁剪框获得焦点时，方向键移动它，Shift + 方向键调整大小。',
  loadFailed: '你的浏览器无法显示这张图片以进行裁剪。',
  x: '左边距 (X)',
  y: '上边距 (Y)',
  width: '宽度',
  height: '高度',
  px: '像素',
  reset: '重置',
  aspect: '宽高比',
  free: '自由',
  original: '原始比例',
  shape: '形状',
  rect: '矩形',
  rounded: '圆角',
  circle: '圆形或椭圆',
  radius: '圆角半径 (%)',
  shapeHint: '形状以外的部分会变成透明，因此无法使用 JPEG。',
  format: '格式',
  same: '与原图相同',
  quality: '质量',
  resultAlt: '裁剪后的图片',
  errors: {
    decode: '无法读取这张图片。它可能已损坏，或使用了不常见的编码。',
    tooLarge: '图片太大，无法在浏览器中处理（超过 1 亿像素）。',
    encode: '无法写入这种格式。请换一种格式。',
  },
} as const satisfies Messages;
