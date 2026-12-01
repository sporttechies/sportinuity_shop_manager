/** Shrinks a chosen photo to at most 1400px and returns a WebP (or JPEG) data URL under ~1.4 MB. */
export async function photoToDataUrl(file: File): Promise<string> {
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) throw new Error("Choose a PNG, JPEG or WebP photo.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't process photos.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.86, 0.72, 0.58, 0.45]) {
    const url = canvas.toDataURL("image/webp", quality);
    // Roughly 3/4 of the base64 length is the file size.
    if (url.startsWith("data:image/webp") && url.length * 0.75 < 1.4 * 1024 * 1024) return url;
    const jpeg = canvas.toDataURL("image/jpeg", quality);
    if (jpeg.length * 0.75 < 1.4 * 1024 * 1024) return jpeg;
  }
  throw new Error("That photo is too large even after shrinking. Try a smaller one.");
}
