/**
 * Unit conversion with our own tables. Every linear unit is a factor to one base unit per family;
 * temperature and fuel economy are not linear, so those units carry a pair of functions.
 * Factors are the exact legal definitions where one exists (inch = 25.4 mm, pound = 0.45359237 kg,
 * US gallon = 231 in³, thermochemical calorie = 4.184 J…).
 */

interface Linear {
  readonly id: string;
  readonly symbol: string;
  /** How many base units one of this unit is. */
  readonly factor: number;
}
interface Affine {
  readonly id: string;
  readonly symbol: string;
  readonly toBase: (v: number) => number;
  readonly fromBase: (b: number) => number;
}
export type Unit = Linear | Affine;

const lin = (id: string, symbol: string, factor: number): Linear => ({ id, symbol, factor });

const IN = 0.0254;
const FT = 0.3048;
const MI = 1609.344;
/** Pound-force in newtons (standard gravity). */
const LBF = 0.45359237 * 9.80665;
const GAL_US = 3.785411784; // litres
const GAL_UK = 4.54609;

export const families = {
  length: {
    units: [
      lin('nanometer', 'nm', 1e-9),
      lin('micrometer', 'µm', 1e-6),
      lin('millimeter', 'mm', 1e-3),
      lin('centimeter', 'cm', 1e-2),
      lin('meter', 'm', 1),
      lin('kilometer', 'km', 1e3),
      lin('inch', 'in', IN),
      lin('foot', 'ft', FT),
      lin('yard', 'yd', 0.9144),
      lin('mile', 'mi', MI),
      lin('nauticalMile', 'NM', 1852),
      lin('lightYear', 'ly', 9.4607304725808e15),
    ],
    defaults: ['kilometer', 'mile'],
  },
  mass: {
    units: [
      lin('microgram', 'µg', 1e-9),
      lin('milligram', 'mg', 1e-6),
      lin('gram', 'g', 1e-3),
      lin('kilogram', 'kg', 1),
      lin('tonne', 't', 1e3),
      lin('carat', 'ct', 2e-4),
      lin('ounce', 'oz', 0.028349523125),
      lin('troyOunce', 'oz t', 0.0311034768),
      lin('pound', 'lb', 0.45359237),
      lin('stone', 'st', 6.35029318),
      lin('shortTon', 'US tn', 907.18474),
      lin('longTon', 'UK tn', 1016.0469088),
    ],
    defaults: ['kilogram', 'pound'],
  },
  volume: {
    units: [
      lin('milliliter', 'mL', 1e-3),
      lin('liter', 'L', 1),
      lin('cubicMeter', 'm³', 1e3),
      lin('cubicCentimeter', 'cm³', 1e-3),
      lin('teaspoonUs', 'tsp', GAL_US / 768),
      lin('tablespoonUs', 'tbsp', GAL_US / 256),
      lin('fluidOunceUs', 'US fl oz', GAL_US / 128),
      lin('cupUs', 'US cup', GAL_US / 16),
      lin('pintUs', 'US pt', GAL_US / 8),
      lin('quartUs', 'US qt', GAL_US / 4),
      lin('gallonUs', 'US gal', GAL_US),
      lin('fluidOunceUk', 'UK fl oz', GAL_UK / 160),
      lin('pintUk', 'UK pt', GAL_UK / 8),
      lin('gallonUk', 'UK gal', GAL_UK),
      lin('cubicInch', 'in³', 0.016387064),
      lin('cubicFoot', 'ft³', 28.316846592),
    ],
    defaults: ['liter', 'gallonUs'],
  },
  area: {
    units: [
      lin('squareMillimeter', 'mm²', 1e-6),
      lin('squareCentimeter', 'cm²', 1e-4),
      lin('squareMeter', 'm²', 1),
      lin('hectare', 'ha', 1e4),
      lin('squareKilometer', 'km²', 1e6),
      lin('squareInch', 'in²', IN * IN),
      lin('squareFoot', 'ft²', FT * FT),
      lin('squareYard', 'yd²', 0.9144 * 0.9144),
      lin('acre', 'ac', 4046.8564224),
      lin('squareMile', 'mi²', MI * MI),
    ],
    defaults: ['squareMeter', 'squareFoot'],
  },
  temperature: {
    units: [
      { id: 'celsius', symbol: '°C', toBase: (c) => c + 273.15, fromBase: (k) => k - 273.15 },
      { id: 'fahrenheit', symbol: '°F', toBase: (f) => ((f + 459.67) * 5) / 9, fromBase: (k) => (k * 9) / 5 - 459.67 },
      lin('kelvin', 'K', 1),
      lin('rankine', '°R', 5 / 9),
    ],
    defaults: ['celsius', 'fahrenheit'],
  },
  speed: {
    units: [
      lin('meterPerSecond', 'm/s', 1),
      lin('kilometerPerHour', 'km/h', 1 / 3.6),
      lin('milePerHour', 'mph', MI / 3600),
      lin('knot', 'kn', 1852 / 3600),
      lin('footPerSecond', 'ft/s', FT),
    ],
    defaults: ['kilometerPerHour', 'milePerHour'],
  },
  pressure: {
    units: [
      lin('pascal', 'Pa', 1),
      lin('hectopascal', 'hPa', 100),
      lin('kilopascal', 'kPa', 1e3),
      lin('megapascal', 'MPa', 1e6),
      lin('millibar', 'mbar', 100),
      lin('bar', 'bar', 1e5),
      lin('atmosphere', 'atm', 101_325),
      lin('psi', 'psi', 6894.757293168361),
      lin('mmHg', 'mmHg', 133.322387415),
      lin('inHg', 'inHg', 3386.389),
      lin('torr', 'Torr', 101_325 / 760),
    ],
    defaults: ['bar', 'psi'],
  },
  energy: {
    units: [
      lin('joule', 'J', 1),
      lin('kilojoule', 'kJ', 1e3),
      lin('megajoule', 'MJ', 1e6),
      lin('calorie', 'cal', 4.184),
      lin('kilocalorie', 'kcal', 4184),
      lin('wattHour', 'Wh', 3600),
      lin('kilowattHour', 'kWh', 3.6e6),
      lin('btu', 'BTU', 1055.05585262),
      lin('electronvolt', 'eV', 1.602176634e-19),
      lin('footPound', 'ft⋅lbf', LBF * FT),
    ],
    defaults: ['kilocalorie', 'kilojoule'],
  },
  power: {
    units: [
      lin('watt', 'W', 1),
      lin('kilowatt', 'kW', 1e3),
      lin('megawatt', 'MW', 1e6),
      lin('horsepower', 'hp', 550 * LBF * FT),
      lin('metricHorsepower', 'PS', 735.49875),
      lin('btuPerHour', 'BTU/h', 1055.05585262 / 3600),
    ],
    defaults: ['kilowatt', 'horsepower'],
  },
  data: {
    units: [
      lin('bit', 'bit', 1),
      lin('byte', 'B', 8),
      lin('kilobit', 'kbit', 1e3),
      lin('megabit', 'Mbit', 1e6),
      lin('gigabit', 'Gbit', 1e9),
      lin('terabit', 'Tbit', 1e12),
      lin('kilobyte', 'kB', 8e3),
      lin('megabyte', 'MB', 8e6),
      lin('gigabyte', 'GB', 8e9),
      lin('terabyte', 'TB', 8e12),
      lin('petabyte', 'PB', 8e15),
      lin('kibibyte', 'KiB', 8 * 2 ** 10),
      lin('mebibyte', 'MiB', 8 * 2 ** 20),
      lin('gibibyte', 'GiB', 8 * 2 ** 30),
      lin('tebibyte', 'TiB', 8 * 2 ** 40),
      lin('pebibyte', 'PiB', 8 * 2 ** 50),
    ],
    defaults: ['gigabyte', 'gibibyte'],
  },
  time: {
    units: [
      lin('nanosecond', 'ns', 1e-9),
      lin('microsecond', 'µs', 1e-6),
      lin('millisecond', 'ms', 1e-3),
      lin('second', 's', 1),
      lin('minute', 'min', 60),
      lin('hour', 'h', 3600),
      lin('day', 'd', 86_400),
      lin('week', 'wk', 604_800),
      // Gregorian averages: 365.2425 days a year, a twelfth of that a month.
      lin('month', 'mo', 2_629_746),
      lin('year', 'yr', 31_556_952),
    ],
    defaults: ['hour', 'minute'],
  },
  angle: {
    units: [
      lin('degree', '°', 1),
      lin('radian', 'rad', 180 / Math.PI),
      lin('gradian', 'gon', 0.9),
      lin('arcminute', '′', 1 / 60),
      lin('arcsecond', '″', 1 / 3600),
      lin('turn', 'tr', 360),
    ],
    defaults: ['degree', 'radian'],
  },
  frequency: {
    units: [
      lin('hertz', 'Hz', 1),
      lin('kilohertz', 'kHz', 1e3),
      lin('megahertz', 'MHz', 1e6),
      lin('gigahertz', 'GHz', 1e9),
      lin('rpm', 'rpm', 1 / 60),
    ],
    defaults: ['megahertz', 'kilohertz'],
  },
  fuel: {
    // Base: kilometres per litre. Litres per 100 km runs the other way, so it is a reciprocal.
    units: [
      { id: 'litersPer100km', symbol: 'L/100 km', toBase: (v) => 100 / v, fromBase: (b) => 100 / b },
      lin('kilometersPerLiter', 'km/L', 1),
      lin('milesPerGallonUs', 'mpg (US)', MI / 1000 / GAL_US),
      lin('milesPerGallonUk', 'mpg (UK)', MI / 1000 / GAL_UK),
    ],
    defaults: ['litersPer100km', 'milesPerGallonUs'],
  },
} as const satisfies Record<string, { units: readonly Unit[]; defaults: readonly [string, string] }>;

export type Family = keyof typeof families;
export const familyIds = Object.keys(families) as Family[];

const byId = new Map<string, { unit: Unit; family: Family }>();
for (const f of familyIds) for (const unit of families[f].units as readonly Unit[]) byId.set(unit.id, { unit, family: f });

export const allUnitIds = [...byId.keys()];

export function unitsOf(family: Family): readonly Unit[] {
  return families[family].units;
}

export function familyOf(id: string): Family | undefined {
  return byId.get(id)?.family;
}

export function unit(id: string): Unit | undefined {
  return byId.get(id)?.unit;
}

const toBase = (u: Unit, v: number) => ('factor' in u ? v * u.factor : u.toBase(v));
const fromBase = (u: Unit, b: number) => ('factor' in u ? b / u.factor : u.fromBase(b));

export type ConvertError = 'belowAbsoluteZero' | 'zeroFuel' | 'unknown';

/** Converts between two units of one family. Returns an error code instead of a nonsense number. */
export function convert(value: number, from: string, to: string): number | { error: ConvertError } {
  const a = byId.get(from);
  const b = byId.get(to);
  if (!a || !b || a.family !== b.family || !Number.isFinite(value)) return { error: 'unknown' };
  const base = toBase(a.unit, value);
  if (a.family === 'temperature' && base < -1e-9) return { error: 'belowAbsoluteZero' };
  if (a.family === 'fuel' && (value <= 0 || !Number.isFinite(base))) return { error: 'zeroFuel' };
  if (from === to) return value;
  const out = fromBase(b.unit, base);
  // Clean up float noise from the round trip (1 ft → 0.30480000000000002 m).
  return Number(out.toPrecision(15));
}

/** The pair to show for a family: the link's units if they belong to it, else the family's defaults. */
export function resolvePair(family: Family, from: string, to: string): [string, string] {
  const [df, dt] = families[family].defaults;
  return [familyOf(from) === family ? from : df, familyOf(to) === family ? to : dt];
}
