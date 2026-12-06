import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '旋转、翻转和拉直图片',
  short: '将照片旋转 90°、镜像翻转，或把倾斜的地平线拉正',
  description:
    '向左或向右旋转图片，水平或垂直翻转，并以 0.1 度的精度拉直歪斜的照片。只旋转或翻转的 JPEG 会保留每一个像素：只更改其方向标签。可同时处理多张图片。',
  keywords: '旋转图片 照片旋转 90 度 翻转图片 镜像图片 拉直照片 地平线校正 修正横躺照片 图片倒置 无损 jpeg 旋转',
  underTheHood:
    '90° 旋转和翻转是精确的：它们就是八种 EXIF 方向，并与照片原有的方向组合。对于保持 JPEG 格式且未拉直的 JPEG，只会改写方向标签（或添加一个小的 EXIF 块），图像数据完全不变；当前所有浏览器、手机和照片应用都会遵循该标签。其他情况会在后台工作线程中绘制到画布上（拉直时使用高质量平滑），再用 MozJPEG、libwebp、libavif 或 OxiPNG 重新编码。',
  add: '添加图片',
  run: '应用',
  drop: '将图片拖放到这里',
  preview: '第一张图片的预览',
  left: '向左旋转 90°',
  right: '向右旋转 90°',
  flipH: '水平翻转',
  flipV: '垂直翻转',
  reset: '重置',
  straighten: '拉直',
  angle: '角度',
  corners: '边角',
  crop: '裁剪填满',
  expand: '保留整张图片',
  cropHint: '裁掉边缘，使四角没有空白。比例保持不变。',
  expandHint: '扩大画布。空白的角为透明，JPEG 中为白色。',
  lossless: '仅旋转或翻转 JPEG 时无损',
  losslessHint: '像素不会重新压缩，只更改方向标签。少数非常旧的程序会忽略该标签。',
  losslessOff: '拉直或更换格式需要重新编码，因此这次 JPEG 会被重新压缩。',
  losslessNote: '无损',
  format: '格式',
  same: '与原图相同',
  quality: '质量',
  resultAlt: '旋转后的图片',
  errors: {
    decode: '无法读取这张图片。它可能已损坏，或使用了不常见的编码。',
    tooLarge: '图片太大，无法在浏览器中处理（超过 1 亿像素）。',
    encode: '无法写入这种格式。请换一种格式。',
  },
} as const satisfies Messages;
