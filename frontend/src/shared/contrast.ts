export type Rgb = { r: number; g: number; b: number };

type Hsl = { h: number; s: number; l: number };

const SAMPLE_SIZE = 24;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const delta = max - min;

  if (delta === 0) return { h: 0, s: 0, l: lightness };

  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue = 0;
  if (max === red) hue = ((green - blue) / delta) % 6;
  else if (max === green) hue = (blue - red) / delta + 2;
  else hue = (red - green) / delta + 4;

  return { h: (hue * 60 + 360) % 360, s: saturation, l: lightness };
}

function hslToRgb({ h, s, l }: Hsl): Rgb {
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const hue = h / 60;
  const x = chroma * (1 - Math.abs((hue % 2) - 1));
  let red = 0;
  let green = 0;
  let blue = 0;

  if (hue < 1) [red, green] = [chroma, x];
  else if (hue < 2) [red, green] = [x, chroma];
  else if (hue < 3) [green, blue] = [chroma, x];
  else if (hue < 4) [green, blue] = [x, chroma];
  else if (hue < 5) [red, blue] = [x, chroma];
  else [red, blue] = [chroma, x];

  const match = l - chroma / 2;
  return {
    r: Math.round((red + match) * 255),
    g: Math.round((green + match) * 255),
    b: Math.round((blue + match) * 255),
  };
}

/**
 * Averages the visible pixels of an image or a video frame.
 * Returns null when the source cannot be read (for example a broken file).
 */
export function averageColor(source: CanvasImageSource, width: number, height: number): Rgb | null {
  if (!width || !height) return null;

  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE_SIZE;
  canvas.height = SAMPLE_SIZE;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;

  try {
    context.drawImage(source, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    const data = context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;
    let red = 0;
    let green = 0;
    let blue = 0;
    let count = 0;

    for (let index = 0; index < data.length; index += 4) {
      if (data[index + 3] < 24) continue;
      red += data[index];
      green += data[index + 1];
      blue += data[index + 2];
      count += 1;
    }

    if (count === 0) return null;
    return {
      r: Math.round(red / count),
      g: Math.round(green / count),
      b: Math.round(blue / count),
    };
  } catch {
    return null;
  }
}

/**
 * Builds light cream-like layers whose hue is opposite to the wallpaper.
 * They keep dark text readable while standing apart from the wallpaper.
 */
export function wallpaperTint(color: Rgb): { wash: string; surface: string } {
  const { h, s } = rgbToHsl(color);
  const hue = (h + 180) % 360;
  const saturation = clamp(s * 1.1, 0.24, 0.52);

  const wash = hslToRgb({ h: hue, s: saturation, l: 0.86 });
  const surface = hslToRgb({ h: hue, s: saturation * 0.5, l: 0.95 });

  return {
    wash: `rgba(${wash.r}, ${wash.g}, ${wash.b}, 0.82)`,
    surface: `rgba(${surface.r}, ${surface.g}, ${surface.b}, 0.95)`,
  };
}
