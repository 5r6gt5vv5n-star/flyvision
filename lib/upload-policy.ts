const imageExtensions: Record<string, string[]> = {
  "image/jpeg": ["jpg", "jpeg", "jfif"], "image/png": ["png"], "image/webp": ["webp"],
};
const extensions: Record<string, string[]> = {
  ...imageExtensions, "audio/mpeg": ["mp3"], "audio/wav": ["wav"], "audio/x-wav": ["wav"],
  "audio/mp4": ["m4a", "mp4"], "video/mp4": ["mp4", "m4v"], "video/quicktime": ["mov", "qt"],
  "application/pdf": ["pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": ["pptx"],
};

type Description = { name: string; mimeType: string; bytes: number };
export const isPhoto = (type: string) => Object.hasOwn(imageExtensions, type);

export function allowed(info: Description, kind: "media" | "material") {
  const { name, mimeType, bytes } = info;
  if (!Object.hasOwn(extensions, mimeType) || (kind === "media" && !isPhoto(mimeType))) return false;
  if (!Number.isSafeInteger(bytes) || bytes < 1 || bytes > (isPhoto(mimeType) ? 5 : 100) * 1024 * 1024) return false;
  if (!name || name.length > 200 || /[\\/:<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(name)) return false;
  const dot = name.lastIndexOf(".");
  return dot > 0 && !!name.slice(0, dot).trim() && extensions[mimeType].includes(name.slice(dot+1).toLowerCase());
}

// Inspect the ZIP directory without inflating private documents.
function office(tail: Buffer, size: number, entry: string) {
  const end = tail.lastIndexOf(Buffer.from([80,75,5,6]));
  if (end < 0 || end + 22 > tail.length || end + 22 + tail.readUInt16LE(end+20) !== tail.length) return false;
  const count = tail.readUInt16LE(end+10);
  let pos = tail.readUInt32LE(end+16) - (size - tail.length);
  if (pos < 0 || pos + tail.readUInt32LE(end+12) !== end) return false;
  const names = new Set<string>();
  for (let i=0; i<count; i++) {
    if (pos + 46 > end || tail.readUInt32LE(pos) !== 0x02014b50 || (tail.readUInt16LE(pos+8) & 1)) return false;
    const length = tail.readUInt16LE(pos+28);
    const name = tail.toString("utf8", pos+46, pos+46+length);
    if (name.includes("..") || /(^\/|\\|vbaProject\.bin$)/i.test(name)) return false;
    names.add(name);
    pos += 46 + length + tail.readUInt16LE(pos+30) + tail.readUInt16LE(pos+32);
  }
  return pos === end && names.has("[Content_Types].xml") && names.has(entry);
}

export const sampleSize = 512 * 1024;

export function matches(type: string, size: number, start: Uint8Array, end: Uint8Array = start) {
  const head = Buffer.from(start.buffer, start.byteOffset, Math.min(start.byteLength, sampleSize));
  const tail = Buffer.from(end.buffer, end.byteOffset + Math.max(0, end.byteLength - sampleSize), Math.min(end.byteLength, sampleSize));
  const at = (offset: number, value: string) => head.toString("latin1",offset,offset+value.length) === value;
  if (head.length < 12 || !Object.hasOwn(extensions,type)) return false;
  switch (type) {
    case "image/jpeg":
      return at(0,"\xff\xd8\xff") && tail.subarray(-2).equals(Buffer.from([255,217]));
    case "image/png":
      return at(0,"\x89PNG\r\n\x1a\n") && at(12,"IHDR") && tail.subarray(-8).equals(Buffer.from("49454e44ae426082","hex"));
    case "image/webp":
      return at(0,"RIFF") && head.readUInt32LE(4)+8 === size && at(8,"WEBP") && at(12,"VP8");
    case "audio/mpeg":
      return at(0,"ID3") || (head[0] === 255 && (head[1] & 0xe6) === 0xe2);
    case "audio/wav": case "audio/x-wav":
      return at(0,"RIFF") && at(8,"WAVE");
    case "audio/mp4": case "video/mp4": case "video/quicktime":
      return (at(4,"ftyp") && head.readUInt32BE(0) >= 16 && head.readUInt32BE(0) <= size) ||
        (type === "video/quicktime" && (at(4,"moov") || at(4,"mdat")));
    case "application/pdf":
      return at(0,"%PDF-") && tail.subarray(-1024).includes("%%EOF");
    default:
      return at(0,"PK\x03\x04") && office(tail,size,extensions[type][0] === "docx" ? "word/document.xml" : "ppt/presentation.xml");
  }
}
