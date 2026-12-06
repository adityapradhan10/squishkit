import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Comparador de JSON',
  short: 'Compara dos documentos JSON por su significado: qué se añadió, eliminó o cambió, con rutas',
  description: 'Compara dos documentos JSON y mira exactamente qué valores se añadieron, eliminaron o cambiaron, cada uno con su ruta. Se ignoran el orden de las claves y el formato, los elementos de una lista se pueden emparejar por un id y el resultado se descarga como JSON Patch.',
  keywords: 'comparar json diff json comparador json online diferencia semántica comparar respuestas api json patch rfc 6902 diferencias entre dos json',
  underTheHood: 'Nuestro propio diff estructural: el orden de las claves, los espacios y la forma de escribir los números (1.0 = 1, 1e2 = 100) no cuentan como cambios, y los enteros largos se comparan dígito a dígito. Las listas se alinean para que un elemento insertado sea un solo cambio, y los elementos sustituidos se emparejan con el más parecido. El JSON Patch (RFC 6902) convierte el original en el documento cambiado; nuestras pruebas lo aplican a cientos de pares aleatorios para comprobarlo.',
  original: 'JSON original',
  changed: 'JSON modificado',
  placeholder: 'Pega JSON o suelta un archivo .json…',
  matchKey: 'Emparejar elementos de lista por el campo',
  matchKeyHint: 'Para listas de objetos con un id (como id o sku), así los elementos movidos no cuentan como cambios. Déjalo vacío para emparejar por posición.',
  empty: 'Pega dos documentos JSON para compararlos.',
  badJson: 'esto no es JSON válido',
  identical: 'Sin diferencias: los dos documentos significan lo mismo.',
  added: '{count, plural, one {# añadido} other {# añadidos}}',
  removed: '{count, plural, one {# eliminado} other {# eliminados}}',
  changedCount: '{count, plural, one {# cambiado} other {# cambiados}}',
  kinds: { added: 'Añadido:', removed: 'Eliminado:', changed: 'Cambiado:' },
  to: 'a',
  copyReport: 'Copiar informe',
  downloadPatch: 'JSON Patch',
  more: '{count, plural, one {# cambio más no se muestra} other {# cambios más no se muestran}}; el informe copiado los incluye todos.',
  noPatch: 'Los elementos emparejados por campo no se pueden expresar como JSON Patch. Vacía el campo para descargar uno.',
} as const satisfies Messages;
