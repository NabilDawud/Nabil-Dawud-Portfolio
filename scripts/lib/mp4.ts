/**
 * The facts inside an mp4 video, read from its table of contents ("moov"), so
 * a finished file can be checked without ffmpeg.
 */
import fs from "node:fs";
import path from "node:path";

export interface FilmFacts {
  seconds: number;
  width: number;
  height: number;
  sound: boolean;
  /** The table of contents comes first, so playing starts before the end is loaded. */
  startsFast: boolean;
}

interface Box {
  type: string;
  body: Buffer;
}

/** An mp4 is a row of boxes: 4 bytes of size, 4 letters of type, then the content. */
function boxes(bytes: Buffer): Box[] {
  const found: Box[] = [];
  for (let at = 0; at + 8 <= bytes.length; ) {
    const size = bytes.readUInt32BE(at);
    if (size < 8) break;
    found.push({ type: bytes.toString("latin1", at + 4, at + 8), body: bytes.subarray(at + 8, at + size) });
    at += size;
  }
  return found;
}

export function readFilm(file: string): FilmFacts {
  const find = (type: string, list: Box[]): Buffer => {
    const box = list.find((b) => b.type === type);
    if (!box) throw new Error(`${path.basename(file)} is not a complete mp4 video`);
    return box.body;
  };

  const all = boxes(fs.readFileSync(file));
  const moov = boxes(find("moov", all));
  const times = find("mvhd", moov);
  // Version 1 stores the times in 8 bytes instead of 4.
  const [scale, length] =
    times[0] === 1
      ? [times.readUInt32BE(20), Number(times.readBigUInt64BE(24))]
      : [times.readUInt32BE(12), times.readUInt32BE(16)];

  const tracks = moov
    .filter((b) => b.type === "trak")
    .map((b) => {
      const track = boxes(b.body);
      const size = find("tkhd", track);
      return {
        kind: find("hdlr", boxes(find("mdia", track))).toString("latin1", 8, 12),
        width: size.readUInt32BE(size.length - 8) / 65536,
        height: size.readUInt32BE(size.length - 4) / 65536,
      };
    });
  const picture = tracks.find((t) => t.kind === "vide");
  const order = all.map((b) => b.type);
  return {
    seconds: length / scale,
    width: picture?.width ?? 0,
    height: picture?.height ?? 0,
    sound: tracks.some((t) => t.kind === "soun"),
    startsFast: order.indexOf("moov") < order.indexOf("mdat"),
  };
}
