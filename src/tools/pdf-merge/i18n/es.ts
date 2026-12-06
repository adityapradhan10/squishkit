import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Unir PDF',
  short: 'Junta varios archivos PDF en uno, en el orden que quieras',
  description: 'Combina archivos PDF en un único documento. Ordénalos como quieras; las páginas se copian tal cual, así que el texto sigue nítido y seleccionable.',
  keywords: 'unir pdf combinar juntar pdfs en uno añadir concatenar documentos fusionar',
  underTheHood:
    'pdf-lib copia las páginas de cada archivo en un PDF nuevo en segundo plano; el contenido no se vuelve a dibujar. No se conservan los marcadores ni los campos de formulario de los originales, ni tampoco títulos o autores.',
  add: 'Añadir PDF',
  drop: 'Suelta los archivos PDF aquí',
  run: 'Unir PDF',
  addMore: 'Añade al menos un PDF más para unir.',
  orderHint: 'Los archivos se unen de arriba abajo. Usa las flechas para cambiar el orden.',
  errors: {
    encrypted: 'Uno de los archivos necesita contraseña para abrirse. Quítale la contraseña y vuelve a intentarlo.',
    corrupt: 'No se pudo leer uno de los archivos. Puede estar dañado o no ser realmente un PDF.',
    empty: 'No hay páginas que unir.',
  },
} as const satisfies Messages;
