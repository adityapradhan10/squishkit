import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Conversor Markdown ⇄ HTML',
  short: 'Convierte Markdown en HTML limpio con vista previa, o HTML de vuelta a Markdown',
  description: 'Convierte Markdown en HTML (con tablas, tachado y listas de tareas al estilo GitHub) y mira una vista previa segura, o convierte el HTML de una página web o un correo en Markdown ordenado.',
  keywords: 'markdown a html html a markdown conversor md a html vista previa github flavored markdown tablas readme convertir html en md',
  underTheHood: 'markdown-it (MIT) genera el HTML siguiendo CommonMark más las tablas y el tachado de GitHub. El HTML dentro del Markdown se muestra como texto salvo que lo permitas, y se descartan los enlaces javascript:. La vista previa se ejecuta en un marco aislado que no puede ejecutar scripts ni cargar nada de internet. El HTML se convierte en Markdown con turndown (MIT); se eliminan scripts y estilos.',
  input: 'Markdown o HTML',
  placeholder: 'Pega Markdown o HTML, o suelta un archivo .md / .html…',
  direction: 'Convertir',
  auto: 'Detectar',
  toHtml: 'Markdown → HTML',
  toMarkdown: 'HTML → Markdown',
  linkify: 'Convertir direcciones web en enlaces',
  breaks: 'Tratar cada salto de línea como salto',
  html: 'Permitir HTML dentro del Markdown',
  page: 'Página HTML completa (con <head>)',
  bullet: 'Viñetas de lista',
  empty: 'Pega Markdown o HTML para convertirlo.',
  madeHtml: 'Markdown → HTML',
  madeMarkdown: 'HTML → Markdown',
  tooSlow: 'Tardó demasiado o se quedó sin memoria. Prueba con una entrada más pequeña.',
  preview: 'Vista previa',
  previewNote: 'Aquí no se cargan imágenes de la web; nada sale de tu dispositivo.',
  untitled: 'Documento',
} as const satisfies Messages;
