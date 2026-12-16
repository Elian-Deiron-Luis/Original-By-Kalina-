export type ImageResizeOptions = {
  maxWidth: number;
  maxHeight: number;
  mimeType: 'image/jpeg' | 'image/png';
  quality?: number;
};

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_SVG_BYTES = 200 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('We could not read that image. Try a JPG or PNG file.'));
      }
    };
    reader.onerror = () => reject(new Error('We could not read that image. Try a JPG or PNG file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error('We could not open that image. Try a JPG or PNG file.'));
    image.src = src;
  });
}

/**
 * Reads a photo chosen by the owner and shrinks it so it fits comfortably in
 * browser localStorage. SVG logos are kept as they are when they are small.
 */
export async function fileToResizedDataUrl(
  file: File,
  options: ImageResizeOptions,
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, WebP or SVG).');
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new Error('That image is larger than 10 MB. Please choose a smaller one.');
  }

  const source = await readFileAsDataUrl(file);

  if (file.type === 'image/svg+xml') {
    if (file.size <= MAX_SVG_BYTES) return source;
    throw new Error('That SVG is too large. Please choose a smaller file.');
  }

  const image = await loadImage(source);
  const naturalWidth = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;

  if (!naturalWidth || !naturalHeight) {
    throw new Error('We could not open that image. Try a JPG or PNG file.');
  }

  const scale = Math.min(1, options.maxWidth / naturalWidth, options.maxHeight / naturalHeight);
  const width = Math.max(1, Math.round(naturalWidth * scale));
  const height = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) return source;

  if (options.mimeType === 'image/jpeg') {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
  }

  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL(options.mimeType, options.quality ?? 0.82);
}
