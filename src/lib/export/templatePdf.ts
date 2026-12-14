// Draws the page template into the PDF as live text and vector shapes, so it stays editable
// in Acrobat / Illustrator.
import fontkit from '@pdf-lib/fontkit';
import { rgb, type PDFDocument, type PDFFont, type PDFPage } from 'pdf-lib';
import type { PaperSize } from '../../types/domain';
import { hexToRgb01, type MarkerColors } from '../map/markerColors';
import { buildTemplateItems, type FontWeight, type PrintTemplate } from './template';

export interface TemplateAssets {
  fonts: Record<FontWeight, Uint8Array>;
  logoSvg: string;
}

const FONT_FILES: Record<FontWeight, string> = {
  300: '/fonts/OpenSans-Light.ttf',
  400: '/fonts/OpenSans-Regular.ttf',
  600: '/fonts/OpenSans-SemiBold.ttf',
  700: '/fonts/OpenSans-Bold.ttf',
};

async function fetchOk(path: string): Promise<Response> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Could not load ${path}`);
  return res;
}

export async function loadTemplateAssets(): Promise<TemplateAssets> {
  const bytes = async (w: FontWeight) => new Uint8Array(await (await fetchOk(FONT_FILES[w])).arrayBuffer());
  const [light, regular, semibold, bold, logoSvg] = await Promise.all([
    bytes(300),
    bytes(400),
    bytes(600),
    bytes(700),
    fetchOk('/colliers-logo.svg').then((r) => r.text()),
  ]);
  return { fonts: { 300: light, 400: regular, 600: semibold, 700: bold }, logoSvg };
}

function toRgb(hex: string) {
  const { r, g, b } = hexToRgb01(hex);
  return rgb(r, g, b);
}

/** Pulls `d` + `fill` from each <path>; the logo uses only plain filled paths. */
export function parseSvgPaths(svg: string): { d: string; fill: string }[] {
  return [...svg.matchAll(/<path\b[^>]*>/g)].flatMap(([tag]) => {
    const d = /\sd="([^"]+)"/.exec(tag)?.[1];
    const fill = /fill:\s*(#[0-9a-fA-F]{3,6})/.exec(tag)?.[1] ?? '#000000';
    return d ? [{ d, fill }] : [];
  });
}

function drawLogo(page: PDFPage, svg: string, x: number, top: number, width: number) {
  const [minX, minY, boxW] = (/viewBox="([^"]+)"/.exec(svg)?.[1] ?? '0 0 1 1').split(/\s+/).map(Number);
  const scale = width / boxW;
  for (const { d, fill } of parseSvgPaths(svg)) {
    page.drawSvgPath(d, {
      x: x - minX * scale,
      y: page.getHeight() - top + minY * scale,
      scale,
      color: toRgb(fill),
      borderWidth: 0,
    });
  }
}

export async function drawTemplate(
  doc: PDFDocument,
  page: PDFPage,
  paper: PaperSize,
  template: PrintTemplate,
  markerColors: MarkerColors,
  assets: TemplateAssets,
): Promise<void> {
  doc.registerFontkit(fontkit);
  const fonts = {} as Record<FontWeight, PDFFont>;
  // Embedded whole (no subsetting) so any character can be typed when editing the PDF.
  const used = new Set<FontWeight>([400, template.titleWeight, template.subtitleWeight]);
  for (const weight of used) fonts[weight] = await doc.embedFont(assets.fonts[weight], { subset: false });

  const items = buildTemplateItems(paper, template, markerColors, (text, weight, size) =>
    fonts[weight].widthOfTextAtSize(text, size),
  );
  const pageH = page.getHeight();

  for (const item of items) {
    if (item.kind === 'rect') {
      page.drawRectangle({
        x: item.x,
        y: pageH - item.y - item.height,
        width: item.width,
        height: item.height,
        color: toRgb(item.color),
        opacity: item.opacity ?? 1,
      });
    } else if (item.kind === 'circle') {
      page.drawCircle({ x: item.cx, y: pageH - item.cy, size: item.r, color: toRgb(item.color) });
    } else if (item.kind === 'text') {
      page.drawText(item.text, {
        x: item.x,
        y: pageH - item.baseline,
        size: item.size,
        font: fonts[item.weight],
        color: toRgb(item.color),
      });
    } else {
      drawLogo(page, assets.logoSvg, item.x, item.y, item.width);
    }
  }
}
