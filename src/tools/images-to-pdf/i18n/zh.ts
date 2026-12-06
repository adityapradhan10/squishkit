import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '图片转 PDF',
  short: '把照片、扫描件和截图合成一个 PDF，每页一张图',
  description: '按你选择的顺序，把 JPEG、PNG、WebP、AVIF、GIF 或 BMP 图片放进一个 PDF。可选 A4、Letter 或图片原尺寸，以及方向和页边距。照片保持完整画质。',
  keywords: '图片转pdf jpg转pdf png转pdf 照片转pdf 多张图片合成pdf 扫描件转pdf 截图转pdf',
  underTheHood:
    'pdf-lib（MIT）在后台 worker 中生成 PDF。JPEG 文件按原字节写入，画质无损，手机照片会根据 EXIF 方向自动摆正。PNG 无损嵌入。WebP、AVIF、GIF（第一帧）和 BMP 由浏览器解码，有透明度时存为 PNG，否则存为质量 92 的 JPEG。JPEG 文件内部的元数据会保留在其中。',
  add: '添加图片',
  drop: '把图片拖到这里',
  run: '生成 PDF',
  orderHint: '每页一张图，从上到下排列。用箭头调整顺序。',
  pageSize: '页面尺寸',
  sizes: { a4: 'A4', letter: 'US Letter', image: '与图片相同', legal: 'US Legal', a5: 'A5', a3: 'A3' },
  orientation: '方向',
  orientations: { auto: '跟随每张图片', portrait: '纵向', landscape: '横向' },
  margin: '页边距',
  margins: { none: '无', small: '小（6 mm）', large: '大（13 mm）' },
  imageSizeHint: '每页按 96 像素/英寸取图片的尺寸。',
  errors: {
    decode: '无法读取第 {n} 张图片，它可能已损坏；请移除后重试。',
    tooLarge: '第 {n} 张图片太大，无法在浏览器中处理（超过 1 亿像素）。',
  },
} as const satisfies Messages;
