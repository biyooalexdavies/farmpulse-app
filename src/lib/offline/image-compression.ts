export const ALLOWED_IMAGE_MIME_TYPES = ["image/png", "image/webp", "image/jpeg"] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const MAX_IMAGE_WIDTH_PX = 2000;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const QUALITY_STEPS = [0.86, 0.72, 0.58, 0.44] as const;
const MIN_SCALE_WIDTH_PX = 640;

export interface CompressedCropImage {
  mimeType: AllowedImageMimeType;
  dataBase64: string;
  previewUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
  originalName: string;
}

export type ImageCompressionResult =
  { ok: true; data: CompressedCropImage } | { ok: false; error: string };

const EXTENSION_TO_MIME: Readonly<Record<string, AllowedImageMimeType>> = {
  png: "image/png",
  webp: "image/webp",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};

export function resolveAllowedImageMime(
  file: Pick<File, "type" | "name">,
): AllowedImageMimeType | null {
  const mime = file.type.trim().toLowerCase();
  if (ALLOWED_IMAGE_MIME_TYPES.includes(mime as AllowedImageMimeType)) {
    return mime as AllowedImageMimeType;
  }
  const ext = file.name.split(".").pop()?.trim().toLowerCase() ?? "";
  return EXTENSION_TO_MIME[ext] ?? null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIndex = result.indexOf(",");
      resolve(commaIndex === -1 ? result : result.slice(commaIndex + 1));
    };
    reader.onerror = () => reject(new Error("Could not read image data."));
    reader.readAsDataURL(blob);
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: AllowedImageMimeType,
  quality?: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function decodeImageDimensions(file: File): Promise<{
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    return {
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      width: bitmap.width,
      height: bitmap.height,
      cleanup: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image."));
      el.src = objectUrl;
    });
    return {
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      width: img.naturalWidth,
      height: img.naturalHeight,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

async function encodeWithinBudget(
  canvas: HTMLCanvasElement,
  preferredMime: AllowedImageMimeType,
): Promise<{ blob: Blob; mimeType: AllowedImageMimeType } | null> {
  // Keep original PNG if it already fits; otherwise fall back to WebP/JPEG to hit 2 MB cleanly.
  if (preferredMime === "image/png") {
    const pngBlob = await canvasToBlob(canvas, "image/png");
    if (pngBlob && pngBlob.size <= MAX_IMAGE_BYTES) {
      return { blob: pngBlob, mimeType: "image/png" };
    }
  }

  const candidates: AllowedImageMimeType[] =
    preferredMime === "image/jpeg" ? ["image/jpeg", "image/webp"] : ["image/webp", "image/jpeg"];

  for (const mime of candidates) {
    for (const quality of QUALITY_STEPS) {
      const blob = await canvasToBlob(canvas, mime, quality);
      if (blob && blob.size <= MAX_IMAGE_BYTES) {
        return { blob, mimeType: mime };
      }
    }
  }
  return null;
}

export async function compressCropImage(file: File): Promise<ImageCompressionResult> {
  const originalMime = resolveAllowedImageMime(file);
  if (!originalMime) {
    return { ok: false, error: "Upload a PNG, WEBP, or JPG crop photo." };
  }

  let source: Awaited<ReturnType<typeof decodeImageDimensions>>;
  try {
    source = await decodeImageDimensions(file);
  } catch {
    return { ok: false, error: "Could not read this image. Try another PNG, WEBP, or JPG photo." };
  }

  try {
    if (source.width <= 0 || source.height <= 0) {
      return { ok: false, error: "This image appears empty. Choose another crop photo." };
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { ok: false, error: "Your browser could not shrink this photo. Please try again." };
    }

    let targetWidth = Math.min(source.width, MAX_IMAGE_WIDTH_PX);
    let targetHeight = Math.max(1, Math.round((source.height * targetWidth) / source.width));

    while (
      targetWidth >= MIN_SCALE_WIDTH_PX ||
      targetWidth === Math.min(source.width, MAX_IMAGE_WIDTH_PX)
    ) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      ctx.clearRect(0, 0, targetWidth, targetHeight);
      source.draw(ctx, targetWidth, targetHeight);

      const encoded = await encodeWithinBudget(canvas, originalMime);
      if (encoded) {
        const dataBase64 = await blobToBase64(encoded.blob);
        return {
          ok: true,
          data: {
            mimeType: encoded.mimeType,
            dataBase64,
            previewUrl: `data:${encoded.mimeType};base64,${dataBase64}`,
            sizeBytes: encoded.blob.size,
            width: targetWidth,
            height: targetHeight,
            originalName: file.name.trim() || "crop-photo",
          },
        };
      }

      if (targetWidth <= MIN_SCALE_WIDTH_PX) break;
      targetWidth = Math.max(MIN_SCALE_WIDTH_PX, Math.round(targetWidth * 0.8));
      targetHeight = Math.max(1, Math.round((source.height * targetWidth) / source.width));
    }

    return {
      ok: false,
      error: "Could not shrink this photo under 2 MB. Try a smaller PNG, WEBP, or JPG photo.",
    };
  } catch {
    return { ok: false, error: "Could not process this photo. Please try again." };
  } finally {
    source.cleanup();
  }
}
