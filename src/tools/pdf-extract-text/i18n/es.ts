import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'PDF a texto',
  short: 'Saca todo el texto de un PDF, página a página, en cualquier idioma',
  description: 'Obtén la capa de texto de un PDF como texto sin formato para copiarlo o descargarlo. Funciona con cualquier escritura, incluidos hindi, árabe y chino. Si quieres, marca dónde empieza cada página y une las líneas cortadas en párrafos.',
  keywords: 'pdf a texto extraer texto de pdf copiar texto de pdf pdf a txt convertir texto pdf extractor de texto pdf',
  underTheHood:
    'pdf.js (Apache-2.0) lee el texto de cada página y su posición; nosotros ponemos espacios, saltos de línea y de párrafo donde hay huecos. Las páginas escaneadas son imágenes sin capa de texto, así que no tienen texto que extraer (aquí no hay OCR). El texto que el PDF guarda en un orden raro, como en algunos diseños a varias columnas, puede salir en ese orden. Algunos PDF no registran qué letra representa un glifo (pasa con el hindi y otras escrituras complejas); esas letras no se pueden recuperar y se omiten.',
  add: 'Añadir PDF',
  drop: 'Suelta los PDF aquí',
  run: 'Extraer texto',
  pageMarkers: 'Marcar dónde empieza cada página',
  paragraphs: 'Unir líneas cortadas en párrafos',
  pageMarker: '--- Página {n} ---',
  text: 'Texto',
  note: '{pages, plural, one {# página} other {# páginas}}',
  notePartial: '{pages, plural, one {# página} other {# páginas}}, {empty} sin texto',
  ocrNote: 'Las páginas que son imágenes escaneadas no tienen capa de texto y salen vacías. Reconocer texto en imágenes (OCR) no forma parte de esta herramienta.',
  errors: {
    noText: 'No se encontró texto. Este PDF probablemente son imágenes escaneadas; necesitaría OCR, que esta herramienta no hace.',
    encrypted: 'Este PDF necesita contraseña para abrirse. Quita la contraseña primero y vuelve a intentarlo.',
    corrupt: 'No se pudo leer este archivo. Puede estar dañado o no ser realmente un PDF.',
  },
} as const satisfies Messages;
