/// <reference lib="webworker" />
import exifr from 'exifr';
import { expose } from '../../lib/worker-rpc';
import { flatten, toJson, webpMetadataAsJpeg, type Group } from './logic';

const OPTIONS = {
  tiff: true,
  exif: true,
  gps: true,
  interop: true,
  ifd1: true,
  iptc: true,
  xmp: true,
  icc: true,
  jfif: true,
  ihdr: true,
  makerNote: false,
  userComment: true,
  multiSegment: true,
  mergeOutput: false,
  translateKeys: true,
  translateValues: true,
  reviveValues: true,
  sanitize: true,
} as const;

export const api = {
  async read(args: { blob: Blob }): Promise<{ groups: Group[]; thumbnail: Blob | null; json: string }> {
    let bytes: Uint8Array = new Uint8Array(await args.blob.arrayBuffer());
    bytes = webpMetadataAsJpeg(bytes) ?? bytes;
    let raw: Record<string, unknown> | undefined;
    try {
      raw = (await exifr.parse(bytes, OPTIONS)) as Record<string, unknown> | undefined;
    } catch {
      raw = undefined; // no metadata block the reader understands
    }
    const groups = flatten(raw);
    let thumbnail: Blob | null = null;
    try {
      const t = await exifr.thumbnail(bytes);
      if (t?.byteLength) thumbnail = new Blob([new Uint8Array(t)], { type: 'image/jpeg' });
    } catch {
      thumbnail = null;
    }
    return { groups, thumbnail, json: toJson(groups) };
  },
};

expose(api);
