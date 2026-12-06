/**
 * Regenerates the PDF fixtures: `pnpm tsx src/lib/pdf/fixtures/make.ts`.
 * letters.pdf: 3 pages "A1".."A3" (portrait). numbers.pdf: 2 pages "B1","B2" (landscape).
 * locked.pdf: needs the password "secret" to open. restricted.pdf: opens without a password,
 * but has an owner password (printing/copying restrictions).
 */
import { writeFileSync } from 'node:fs';
import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib';

const dir = new URL('./', import.meta.url).pathname;

async function make(prefix: string, count: number, size: [number, number]) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  doc.setTitle(`${prefix} fixture`);
  for (let i = 1; i <= count; i++) {
    const page = doc.addPage(size);
    page.drawText(`${prefix}${i}`, { x: 40, y: size[1] - 120, size: 96, font });
  }
  return doc;
}

writeFileSync(`${dir}letters.pdf`, await (await make('A', 3, [300, 400])).save());
writeFileSync(`${dir}numbers.pdf`, await (await make('B', 2, [400, 300])).save());

const locked = await make('L', 1, [300, 400]);
locked.encrypt({ userPassword: 'secret', ownerPassword: 'owner' });
writeFileSync(`${dir}locked.pdf`, await locked.save());

const restricted = await make('R', 2, [300, 400]);
restricted.encrypt({ ownerPassword: 'owner', permissions: { printing: false, copying: false } });
writeFileSync(`${dir}restricted.pdf`, await restricted.save());
console.log('pdf fixtures written');
