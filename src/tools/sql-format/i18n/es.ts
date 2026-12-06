import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Formateador de SQL',
  short: 'Embellece SQL para PostgreSQL, MySQL, SQL Server, SQLite, BigQuery y más',
  description: 'Convierte SQL desordenado en consultas legibles y con sangría uniforme, en el dialecto que uses: PostgreSQL, MySQL, SQL Server, Oracle, SQLite, BigQuery, Snowflake y más.',
  keywords: 'formateador sql embellecedor sql formatear consulta postgresql mysql sql server t-sql oracle sqlite bigquery snowflake sangría',
  underTheHood: 'Usa sql-formatter (MIT) en un hilo en segundo plano. Solo cambia los espacios y, si lo pides, las mayúsculas de palabras clave, tipos y funciones; nombres, cadenas y comentarios quedan tal cual. Formatea; no comprueba que la consulta sea válida ni la ejecuta.',
  input: 'SQL',
  placeholder: 'Pega SQL o suelta un archivo .sql…',
  dialect: 'Dialecto',
  keywordCase: 'Palabras clave',
  upper: 'MAYÚSCULAS',
  lower: 'minúsculas',
  preserve: 'Tal cual',
  indent: 'Sangría',
  spaces2: '2 espacios',
  spaces4: '4 espacios',
  tabs: 'Tabulaciones',
  empty: 'Pega SQL para formatearlo.',
  cantRead: 'no se puede leer como {dialect}. Revisa comillas y paréntesis, o elige otro dialecto',
  near: 'Cerca de:',
  tooSlow: 'Formatear esto tardó demasiado. Prueba con un trozo de SQL más pequeño.',
} as const satisfies Messages;
