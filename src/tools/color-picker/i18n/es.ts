import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Selector y conversor de colores',
  short: 'Convierte un color entre HEX, RGB, HSL, HWB, OKLCH, LAB y más; tómalo de la pantalla',
  description: 'Escribe o elige un color y obtenlo en HEX, RGB, HSL, HWB, OKLCH, OKLab, LAB, LCH y Display P3, con su nombre CSS más cercano y su contraste sobre blanco y negro.',
  keywords: 'selector de color conversor de colores hex a rgb rgb a hex hsl oklch lab lch display p3 color css cuentagotas código de color',
  underTheHood: 'Las conversiones usan culori (MIT). Los colores fuera de sRGB (de OKLCH o Display P3) se llevan al rango para HEX, RGB, HSL y HWB bajando el croma, lo que conserva el tono y la luminosidad. El cuentagotas usa la función EyeDropper de tu navegador (Chrome y Edge en escritorio); no se captura ni se envía nada de la pantalla.',
  color: 'Color',
  colorHint: 'Cualquier color CSS: #1e90ff, rgb(30 144 255), hsl(…), oklch(…) o un nombre como tomato.',
  pick: 'Tomar un color de la pantalla',
  invalid: 'Ese no es un color que CSS entienda.',
  values: 'Valores',
  swatch: 'Muestra de {color}',
  nameExact: 'Nombre CSS: {name}',
  nameClose: 'Nombre CSS más cercano: {name}',
  contrast: 'Contraste {white} sobre blanco, {black} sobre negro',
  outOfGamut: 'Este color está fuera de sRGB, así que HEX, RGB, HSL y HWB muestran el color más cercano que pueden mostrar las pantallas sin gama amplia.',
  rows: { hex: 'HEX', rgb: 'RGB', hsl: 'HSL', hwb: 'HWB', oklch: 'OKLCH', oklab: 'OKLab', lab: 'LAB', lch: 'LCH', p3: 'Display P3' },
  empty: 'Escribe un color para convertirlo.',
} as const satisfies Messages;
