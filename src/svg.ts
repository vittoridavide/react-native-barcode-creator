import { BarcodeFormat } from './formats';
import type { BarcodeFormatValue } from './formats';

/**
 * A rendered barcode as a binary grid, row-major, one character per cell:
 * '1' dark, '0' light.
 *
 * This is what the native side hands back: the encoder's own output at its
 * natural resolution. It is deliberately *not* normalised — quiet zones and
 * cell heights vary by format and platform, and `matrixToSVG` is responsible for
 * reconciling that.
 */
export type BarcodeMatrix = {
  width: number;
  height: number;
  data: string;
};

export type SvgOptions = {
  /**
   * Margin around the symbol, in modules. Defaults to the value the format's
   * specification requires, which is usually larger than what the native
   * encoders emit. Undersized quiet zones are a common cause of printed codes
   * failing to scan, so only lower this deliberately.
   */
  quietZone?: number;
  /** Any CSS colour. Default '#000000'. */
  foregroundColor?: string;
  /** Any CSS colour, or 'none' for a transparent background. Default '#FFFFFF'. */
  background?: string;
  /** `width` attribute on the root <svg>. Omitted when unset, leaving it fluid. */
  width?: number | string;
  /** `height` attribute on the root <svg>. Omitted when unset. */
  height?: number | string;
  /**
   * For 1D formats only: how many modules tall the bars should be. The native
   * encoders pick an arbitrary height which carries no information, so it is
   * normalised away and replaced with this. Default 40.
   */
  barHeight?: number;
};

/**
 * Quiet zones required by each symbology, in modules.
 *
 * QR and Aztec are specified in modules; the 1D formats are specified as a
 * multiple of the narrow bar width, which is one module here.
 */
const SPEC_QUIET_ZONE: Record<BarcodeFormatValue, number> = {
  [BarcodeFormat.QR]: 4,
  [BarcodeFormat.AZTEC]: 2,
  [BarcodeFormat.PDF417]: 2,
  [BarcodeFormat.CODE128]: 10,
  [BarcodeFormat.EAN13]: 9,
  [BarcodeFormat.UPCA]: 9,
};

const DEFAULT_BAR_HEIGHT = 40;

type Grid = { width: number; height: number; cells: boolean[] };

function parse(matrix: BarcodeMatrix): Grid {
  const { width, height, data } = matrix;
  if (width <= 0 || height <= 0) {
    throw new Error(
      `[BarcodeCreator] invalid matrix dimensions ${width}x${height}.`
    );
  }
  if (data.length !== width * height) {
    throw new Error(
      `[BarcodeCreator] matrix data length ${data.length} does not match ${width}x${height}.`
    );
  }
  const cells = new Array<boolean>(width * height);
  for (let i = 0; i < data.length; i++) {
    cells[i] = data.charCodeAt(i) === 49; // '1'
  }
  return { width, height, cells };
}

/** Drops any fully-light border, so we can impose a known quiet zone instead. */
function trim(grid: Grid): Grid {
  const { width, height, cells } = grid;
  const dark = (x: number, y: number) => cells[y * width + x] === true;

  let top = 0;
  let bottom = height - 1;
  let left = 0;
  let right = width - 1;

  const rowHasDark = (y: number) => {
    for (let x = 0; x < width; x++) {
      if (dark(x, y)) return true;
    }
    return false;
  };
  const colHasDark = (x: number) => {
    for (let y = 0; y < height; y++) {
      if (dark(x, y)) return true;
    }
    return false;
  };

  while (top <= bottom && !rowHasDark(top)) top++;
  while (bottom >= top && !rowHasDark(bottom)) bottom--;
  while (left <= right && !colHasDark(left)) left++;
  while (right >= left && !colHasDark(right)) right--;

  if (top > bottom || left > right) {
    throw new Error('[BarcodeCreator] matrix contains no dark modules.');
  }

  const w = right - left + 1;
  const h = bottom - top + 1;
  const out = new Array<boolean>(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      out[y * w + x] = dark(left + x, top + y);
    }
  }
  return { width: w, height: h, cells: out };
}

/**
 * Formats that encode nothing vertically, so the height the native encoder
 * picked is arbitrary and gets replaced by `barHeight`.
 *
 * Decided by format rather than by inspecting the grid: "every row is
 * identical" looks like a tempting shortcut, but it is also true of some
 * legitimate 2D symbols, and silently stretching one of those would be a
 * corruption that is hard to spot.
 */
const ONE_DIMENSIONAL: ReadonlySet<string> = new Set([
  BarcodeFormat.CODE128,
  BarcodeFormat.EAN13,
  BarcodeFormat.UPCA,
]);

/** Merges runs of dark cells into rectangles, growing them down where possible. */
function rects(grid: Grid): { x: number; y: number; w: number; h: number }[] {
  const { width, height } = grid;
  const cells = grid.cells.slice();
  const out: { x: number; y: number; w: number; h: number }[] = [];

  for (let y = 0; y < height; y++) {
    let x = 0;
    while (x < width) {
      if (!cells[y * width + x]) {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < width && cells[y * width + x + w]) w++;

      // Extend downwards while the identical run repeats, then consume it.
      let h = 1;
      let extend = true;
      while (y + h < height && extend) {
        for (let i = 0; i < w; i++) {
          if (!cells[(y + h) * width + x + i]) {
            extend = false;
            break;
          }
        }
        // Only merge when the run below is exactly this wide, so we never
        // swallow cells belonging to a wider neighbouring run.
        if (extend && x + w < width && cells[(y + h) * width + x + w]) {
          extend = false;
        }
        if (extend) h++;
      }
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) {
          cells[(y + j) * width + x + i] = false;
        }
      }
      out.push({ x, y, w, h });
      x += w;
    }
  }
  return out;
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Turns a matrix from `getMatrix` into a standalone SVG document.
 *
 * The result is resolution independent, so it scales cleanly to any print or
 * large-format size.
 */
export function matrixToSVG(
  matrix: BarcodeMatrix,
  format: BarcodeFormatValue,
  options: SvgOptions = {}
): string {
  const {
    foregroundColor = '#000000',
    background = '#FFFFFF',
    barHeight = DEFAULT_BAR_HEIGHT,
    width,
    height,
  } = options;

  const quietZone = options.quietZone ?? SPEC_QUIET_ZONE[format] ?? 4;
  if (quietZone < 0) {
    throw new Error('[BarcodeCreator] quietZone must not be negative.');
  }

  let grid = trim(parse(matrix));

  if (ONE_DIMENSIONAL.has(format)) {
    const row = grid.cells.slice(0, grid.width);
    const h = Math.max(1, Math.round(barHeight));
    const cells = new Array<boolean>(grid.width * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < grid.width; x++) {
        cells[y * grid.width + x] = row[x];
      }
    }
    grid = { width: grid.width, height: h, cells };
  }

  const vbWidth = grid.width + quietZone * 2;
  const vbHeight = grid.height + quietZone * 2;

  const path = rects(grid)
    .map((r) => `M${r.x + quietZone} ${r.y + quietZone}h${r.w}v${r.h}h${-r.w}z`)
    .join('');

  const sizeAttrs = [
    width === undefined ? '' : ` width="${escapeAttr(String(width))}"`,
    height === undefined ? '' : ` height="${escapeAttr(String(height))}"`,
  ].join('');

  const backdrop =
    background === 'none'
      ? ''
      : `<rect width="${vbWidth}" height="${vbHeight}" fill="${escapeAttr(
          background
        )}"/>`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg"${sizeAttrs} viewBox="0 0 ${vbWidth} ${vbHeight}" shape-rendering="crispEdges">` +
    backdrop +
    `<path d="${path}" fill="${escapeAttr(foregroundColor)}"/>` +
    `</svg>`
  );
}
