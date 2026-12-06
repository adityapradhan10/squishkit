import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: '取色器与颜色转换',
  short: '在 HEX、RGB、HSL、HWB、OKLCH、LAB 等之间转换颜色；从屏幕取色',
  description: '输入或选取一个颜色，得到它的 HEX、RGB、HSL、HWB、OKLCH、OKLab、LAB、LCH 和 Display P3 表示，以及最接近的 CSS 名称和它在白色、黑色上的对比度。',
  keywords: '取色器 颜色转换 hex 转 rgb rgb 转 hex hsl oklch lab lch display p3 css 颜色 吸管 颜色代码',
  underTheHood: '转换使用 culori（MIT）。超出 sRGB 范围的颜色（来自 OKLCH 或 Display P3）在 HEX、RGB、HSL 和 HWB 中会通过降低彩度拉回范围，保持色相和明度不变。吸管使用浏览器的 EyeDropper 功能（桌面版 Chrome 和 Edge）；不会截取或发送任何屏幕内容。',
  color: '颜色',
  colorHint: '任意 CSS 颜色：#1e90ff、rgb(30 144 255)、hsl(…)、oklch(…)，或 tomato 这样的名称。',
  pick: '从屏幕取色',
  invalid: '这不是 CSS 能识别的颜色。',
  values: '数值',
  swatch: '{color} 的色块',
  nameExact: 'CSS 名称：{name}',
  nameClose: '最接近的 CSS 名称：{name}',
  contrast: '对比度：白底 {white}，黑底 {black}',
  outOfGamut: '这个颜色超出了 sRGB，所以 HEX、RGB、HSL 和 HWB 显示的是非广色域屏幕能显示的最接近颜色。',
  rows: { hex: 'HEX', rgb: 'RGB', hsl: 'HSL', hwb: 'HWB', oklch: 'OKLCH', oklab: 'OKLab', lab: 'LAB', lch: 'LCH', p3: 'Display P3' },
  empty: '输入一个颜色即可转换。',
} as const satisfies Messages;
