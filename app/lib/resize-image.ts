// Runs in the browser before upload. An iPhone photo is 3-5MB and usually HEIC,
// which the image pipeline can't reliably decode - re-encoding to JPEG here
// fixes both the size and the format at the source.

const MAX_EDGE = 1600;
const QUALITY = 0.82;

export type ResizedImage = {
  blob: Blob;
  type: string;
  width: number;
  height: number;
};

async function decode(file: File): Promise<CanvasImageSource & { width: number; height: number }> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file);
    } catch {
      // Fall through to the <img> path below.
    }
  }

  let url = URL.createObjectURL(file);
  try {
    let image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    // Revoking immediately is safe: the bitmap is already drawn to canvas by
    // the time the caller needs it.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

export async function resizeImage(file: File): Promise<ResizedImage> {
  let source: CanvasImageSource & { width: number; height: number };
  try {
    source = await decode(file);
  } catch {
    throw new Error(
      `${file.name || 'That image'} is in a format this browser can't read. Use a JPEG or PNG.`
    );
  }

  let scale = Math.min(1, MAX_EDGE / Math.max(source.width, source.height));
  let width = Math.round(source.width * scale);
  let height = Math.round(source.height * scale);

  let canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  let context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Could not process that image.');
  }
  context.drawImage(source, 0, 0, width, height);

  let blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', QUALITY)
  );

  if (!blob) {
    throw new Error('Could not process that image.');
  }

  return { blob, type: 'image/jpeg', width, height };
}
