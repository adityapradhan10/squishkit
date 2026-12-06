/** ZIP of results (fflate, MIT). Stored without recompression: images and PDFs are already compressed. */
import { zipSync } from 'fflate';

export function uniqueNames(names: readonly string[]): string[] {
  // Reserve every name as given first, so a later "a (1).jpg" isn't taken by a renamed "a.jpg".
  const taken = new Set(names);
  const firstSeen = new Set<string>();
  return names.map((n) => {
    if (!firstSeen.has(n)) {
      firstSeen.add(n);
      return n;
    }
    const dot = n.lastIndexOf('.');
    const [stem, ext] = dot > 0 ? [n.slice(0, dot), n.slice(dot)] : [n, ''];
    let count = 1;
    while (taken.has(`${stem} (${count})${ext}`)) count++;
    const name = `${stem} (${count})${ext}`;
    taken.add(name);
    return name;
  });
}

export async function zipFiles(files: readonly { name: string; blob: Blob }[]): Promise<Blob> {
  const names = uniqueNames(files.map((f) => f.name));
  const entries = Object.create(null) as Record<string, [Uint8Array, { level: 0 }]>;
  for (const [i, f] of files.entries()) entries[names[i]!] = [new Uint8Array(await f.blob.arrayBuffer()), { level: 0 }];
  return new Blob([zipSync(entries) as Uint8Array<ArrayBuffer>], { type: 'application/zip' });
}
