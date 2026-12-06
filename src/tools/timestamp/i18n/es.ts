import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Conversor de marcas de tiempo Unix',
  short: 'Segundos o milisegundos epoch a fechas y al revés, en cualquier zona horaria',
  description: 'Convierte una marca de tiempo Unix en segundos, milisegundos, microsegundos o nanosegundos en una fecha legible en cualquier zona horaria, o convierte una fecha en marca de tiempo.',
  keywords: 'conversor timestamp unix tiempo epoch convertir epoch a fecha fecha a timestamp milisegundos iso 8601 utc zona horaria',
  underTheHood: 'La unidad se deduce del tamaño del número (puedes fijarla). También se leen fechas en formato ISO 8601 o RFC 2822. Las zonas horarias vienen de la base de datos de tu navegador, así que se aplica el horario de verano de esa fecha exacta.',
  input: 'Marca de tiempo o fecha',
  inputHint: 'Por ejemplo {examples}.',
  useNow: 'Usar la hora actual',
  unit: 'El número está en',
  auto: 'Detectar',
  seconds: 'Segundos',
  milliseconds: 'Milisegundos',
  microseconds: 'Microsegundos',
  nanoseconds: 'Nanosegundos',
  zone: 'Zona horaria',
  isoUtc: 'ISO 8601 (UTC)',
  isoZone: 'ISO 8601 (zona horaria)',
  readable: 'Fecha y hora',
  http: 'Fecha HTTP (RFC 7231)',
  relative: 'Desde ahora',
  detected: {
    s: 'Leído como segundos.',
    ms: 'Leído como milisegundos.',
    us: 'Leído como microsegundos.',
    ns: 'Leído como nanosegundos.',
  },
  invalid: 'No es una marca de tiempo ni una fecha que esta herramienta pueda leer. Prueba ISO 8601, como 2024-12-04T15:30:00Z.',
  range: 'Está fuera del rango de fechas que puede mostrar un navegador (unos 270.000 años en cada sentido).',
  empty: 'Escribe una marca de tiempo o una fecha.',
} as const satisfies Messages;
