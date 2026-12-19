import { BarcodeFormat } from '../formats';
import { matrixToSVG } from '../svg';
import type { BarcodeMatrix } from '../svg';

/** Builds a matrix from an ASCII drawing, '#' dark and '.' light. */
function matrix(rows: string[]): BarcodeMatrix {
  const width = rows[0].length;
  rows.forEach((r, i) => {
    if (r.length !== width) {
      throw new Error(`row ${i} is ${r.length} wide, expected ${width}`);
    }
  });
  return {
    width,
    height: rows.length,
    data: rows.join('').replace(/#/g, '1').replace(/\./g, '0'),
  };
}

const viewBox = (svg: string) => /viewBox="([^"]+)"/.exec(svg)?.[1];
const pathData = (svg: string) => /<path d="([^"]*)"/.exec(svg)?.[1] ?? '';

describe('matrixToSVG', () => {
  it('emits a well-formed standalone document', () => {
    const svg = matrixToSVG(matrix(['#.', '.#']), BarcodeFormat.QR);

    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(
      true
    );
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg).toContain('shape-rendering="crispEdges"');
  });

  it('applies the spec quiet zone for the format', () => {
    // QR requires 4 modules, so a 2x2 symbol becomes a 10x10 viewBox.
    expect(viewBox(matrixToSVG(matrix(['#.', '.#']), BarcodeFormat.QR))).toBe(
      '0 0 10 10'
    );
    // Aztec requires 2.
    expect(
      viewBox(matrixToSVG(matrix(['#.', '.#']), BarcodeFormat.AZTEC))
    ).toBe('0 0 6 6');
  });

  it('honours an explicit quiet zone, including zero', () => {
    expect(
      viewBox(
        matrixToSVG(matrix(['#.', '.#']), BarcodeFormat.QR, { quietZone: 0 })
      )
    ).toBe('0 0 2 2');
    expect(
      viewBox(
        matrixToSVG(matrix(['#.', '.#']), BarcodeFormat.QR, { quietZone: 7 })
      )
    ).toBe('0 0 16 16');
  });

  it('rejects a negative quiet zone', () => {
    expect(() =>
      matrixToSVG(matrix(['#.', '.#']), BarcodeFormat.QR, { quietZone: -1 })
    ).toThrow(/quietZone/);
  });

  it('trims the border the native encoder added before applying its own', () => {
    // CIQRCodeGenerator wraps the symbol in a 1-module border; the result
    // must not depend on that.
    const bare = matrix(['#.', '.#']);
    const bordered = matrix(['....', '.#..', '..#.', '....']);

    expect(matrixToSVG(bare, BarcodeFormat.QR)).toBe(
      matrixToSVG(bordered, BarcodeFormat.QR)
    );
  });

  it('merges horizontal runs into a single rectangle', () => {
    const svg = matrixToSVG(matrix(['####']), BarcodeFormat.QR, {
      quietZone: 0,
      barHeight: 1,
    });
    expect(pathData(svg)).toBe('M0 0h4v1h-4z');
  });

  it('merges a solid block vertically as well', () => {
    const svg = matrixToSVG(matrix(['##.', '##.', '..#']), BarcodeFormat.QR, {
      quietZone: 0,
    });
    expect(pathData(svg)).toBe('M0 0h2v2h-2zM2 2h1v1h-1z');
  });

  it('never stretches a 2D symbol, even when every row happens to match', () => {
    const svg = matrixToSVG(matrix(['##', '##']), BarcodeFormat.QR, {
      quietZone: 0,
      barHeight: 40,
    });
    expect(viewBox(svg)).toBe('0 0 2 2');
    expect(pathData(svg)).toBe('M0 0h2v2h-2z');
  });

  it('does not merge a run into a wider run below it', () => {
    const svg = matrixToSVG(matrix(['##.', '###']), BarcodeFormat.QR, {
      quietZone: 0,
    });
    // Two separate rectangles, never one that swallows the third cell.
    expect(pathData(svg)).toBe('M0 0h2v1h-2zM0 1h3v1h-3z');
  });

  it('normalises 1D symbols to the requested bar height', () => {
    // Code128 arrives 32 rows tall; the height carries no information.
    const tall = matrix(Array.from({ length: 32 }, () => '#.#'));
    const short = matrix(['#.#']);

    const a = matrixToSVG(tall, BarcodeFormat.CODE128, { barHeight: 10 });
    const b = matrixToSVG(short, BarcodeFormat.CODE128, { barHeight: 10 });

    expect(a).toBe(b);
    // 3 modules wide + 10 quiet each side, 10 tall + 10 each side.
    expect(viewBox(a)).toBe('0 0 23 30');
  });

  it('keeps vertical detail in 2D symbols', () => {
    const svg = matrixToSVG(matrix(['##', '.#']), BarcodeFormat.QR, {
      quietZone: 0,
      barHeight: 99,
    });
    expect(viewBox(svg)).toBe('0 0 2 2');
  });

  it('omits the backdrop when the background is none', () => {
    const svg = matrixToSVG(matrix(['#']), BarcodeFormat.QR, {
      background: 'none',
    });
    expect(svg).not.toContain('<rect');
  });

  it('escapes colours and size attributes', () => {
    const svg = matrixToSVG(matrix(['#']), BarcodeFormat.QR, {
      foregroundColor: '"><script>',
      width: '100%',
    });
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('&quot;&gt;&lt;script&gt;');
    expect(svg).toContain('width="100%"');
  });

  it('leaves size attributes off when unset, so the symbol stays fluid', () => {
    const svg = matrixToSVG(matrix(['#']), BarcodeFormat.QR);
    expect(svg).not.toMatch(/<svg[^>]*\swidth=/);
    expect(svg).not.toMatch(/<svg[^>]*\sheight=/);
  });

  it('rejects a matrix whose data does not match its dimensions', () => {
    expect(() =>
      matrixToSVG({ width: 3, height: 3, data: '101' }, BarcodeFormat.QR)
    ).toThrow(/does not match/);
  });

  it('rejects an entirely blank matrix', () => {
    expect(() =>
      matrixToSVG({ width: 2, height: 2, data: '0000' }, BarcodeFormat.QR)
    ).toThrow(/no dark modules/);
  });
});
