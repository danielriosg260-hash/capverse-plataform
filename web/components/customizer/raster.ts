const MB = 1024 * 1024;
const MAX_SIDE = 4096;

function readHeader(bytes: Uint8Array) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (offset: number) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
  if (bytes.length < 24) throw Error("La imagen está incompleta.");
  if (v.getUint32(0) === 0x89504e47 && v.getUint32(4) === 0x0d0a1a0a && tag(12) === "IHDR") {
    return [v.getUint32(16), v.getUint32(20)];
  }
  if (tag(0) === "RIFF" && tag(8) === "WEBP" && bytes.length >= 30) {
    if (tag(12) === "VP8X") {
      if (bytes[20] & 2) throw Error("Usa una imagen WebP sin animación.");
      return [1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16), 1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16)];
    }
    if (tag(12) === "VP8L" && bytes[20] === 47) {
      const data = v.getUint32(21, true);
      return [1 + (data & 0x3fff), 1 + ((data >>> 14) & 0x3fff)];
    }
    if (tag(12) === "VP8 " && bytes[23] === 157 && bytes[24] === 1 && bytes[25] === 42) {
      return [v.getUint16(26, true) & 0x3fff, v.getUint16(28, true) & 0x3fff];
    }
  }
  if (bytes[0] === 255 && bytes[1] === 216) {
    let i = 2;
    while (i + 8 < bytes.length && bytes[i] === 255) {
      while (bytes[i] === 255) i++;
      const marker = bytes[i++];
      if ([192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207].includes(marker)) {
        return [v.getUint16(i + 5), v.getUint16(i + 3)];
      }
      if (marker === 217 || marker === 218 || i + 2 > bytes.length) break;
      const length = v.getUint16(i);
      if (length < 2) break;
      i += length;
    }
  }
  throw Error("El archivo no contiene una imagen PNG, JPEG o WebP válida.");
}

export async function normalizeRaster(file: Blob) {
  if (!file.size || file.size > 4 * MB) throw Error("El tamaño de la imagen debe ser de 4 MB o menos.");
  const [width, height] = readHeader(new Uint8Array(await file.arrayBuffer()));
  if (!width || !height || width > MAX_SIDE || height > MAX_SIDE || width * height > 12_000_000) {
    throw Error("La resolución debe ser menor o igual a 4096 px por lado y 12 megapíxeles.");
  }
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw Error("No se pudo decodificar la imagen."); }
  try {
    const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw Error("No se pudo preparar la imagen.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const src = canvas.toDataURL("image/webp", .83);
    if (src.length > 310_000) throw Error("La imagen resultante supera el límite local.");
    return src;
  } finally { bitmap.close(); }
}
