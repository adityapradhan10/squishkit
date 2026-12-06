import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Dividir PDF',
  short: 'Extrae páginas o divide un PDF en varios archivos',
  description: 'Elige páginas de un PDF haciendo clic en las miniaturas o escribiendo rangos, y guárdalas como un PDF nuevo, un PDF por página o archivos con un número fijo de páginas.',
  keywords: 'dividir pdf extraer páginas separar pdf quitar páginas rango de páginas cortar pdf en partes',
  underTheHood:
    'pdf.js dibuja las miniaturas; pdf-lib copia las páginas elegidas en PDF nuevos en segundo plano. Las páginas no se vuelven a dibujar, así que el texto sigue nítido y seleccionable.',
  add: 'Añadir un PDF',
  drop: 'Suelta un PDF aquí',
  run: 'Dividir PDF',
  mode: 'Qué crear',
  extract: 'Un PDF con las páginas elegidas',
  each: 'Cada página elegida como un PDF',
  chunks: 'Archivos con un número fijo de páginas',
  chunk: 'Páginas por archivo',
  pages: 'Páginas',
  pagesHint: 'Por ejemplo 1-3, 5, 8-. Haz clic en las miniaturas para elegir páginas; Mayús+clic elige un rango.',
  selectedCount: '{count, plural, one {# página elegida} other {# páginas elegidas}}',
  all: 'Elegir todas',
  none: 'Borrar',
  thumbs: {
    page: 'Página {n}',
    loading: 'Cargando páginas…',
    encrypted: 'Este PDF necesita contraseña para abrirse, así que no se pueden mostrar sus páginas.',
    corrupt: 'No se pudo leer este PDF. Puede estar dañado.',
  },
  rangeErrors: {
    syntax: '«{token}» no es un número ni un rango de páginas.',
    range: 'La página {token} no existe. Este PDF tiene {total} páginas.',
  },
  errors: {
    encrypted: 'Este PDF necesita contraseña para abrirse. Quítale la contraseña y vuelve a intentarlo.',
    corrupt: 'No se pudo leer este PDF. Puede estar dañado o no ser realmente un PDF.',
    empty: 'Ninguna de las páginas elegidas existe en este PDF.',
    noPages: 'Elige al menos una página primero.',
  },
} as const satisfies Messages;
