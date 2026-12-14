// Page template (title, subtitle bar, legend, logo) drawn over the print map. This is the single
// source of truth for both the on-screen preview and the PDF, so the two cannot drift.
// Units are PDF points with a top-left origin; geometry was measured from the Letter mockup.
import { PAPER_SIZE_PT, type PaperSize } from '../../types/domain';
import { colorForTier, type MarkerColors, type TransactionTier } from '../map/markerColors';

export type FontWeight = 300 | 400 | 600 | 700;

export const FONT_WEIGHTS: { value: FontWeight; label: string }[] = [
  { value: 300, label: 'Light' },
  { value: 400, label: 'Regular' },
  { value: 600, label: 'Semibold' },
  { value: 700, label: 'Bold' },
];

/** Colliers Deep Blue — default subtitle bar color. */
export const DEFAULT_BAR_COLOR = '#000759';

export interface PrintTemplate {
  enabled: boolean;
  /** Line breaks are kept as typed. */
  title: string;
  titleWeight: FontWeight;
  subtitle: string;
  subtitleWeight: FontWeight;
  barColor: string;
}

export type TemplateItem =
  | { kind: 'rect'; x: number; y: number; width: number; height: number; color: string; opacity?: number }
  | { kind: 'circle'; cx: number; cy: number; r: number; color: string }
  | { kind: 'text'; x: number; baseline: number; text: string; size: number; weight: FontWeight; color: string }
  | { kind: 'logo'; x: number; y: number; width: number; height: number };

export type MeasureText = (text: string, weight: FontWeight, size: number) => number;

/** The mockup is drawn on Letter; larger paper scales by width. */
const BASE_WIDTH = 612;
export const MARGIN_PT = 18;
/** Aspect ratio of public/colliers-logo.svg's viewBox (385 × 218). */
const LOGO_ASPECT = 385 / 218;

export function templateScale(paper: PaperSize): number {
  return PAPER_SIZE_PT[paper].width / BASE_WIDTH;
}

/** Shrinks `size` until `text` fits `maxWidth`. */
function fitSize(text: string, weight: FontWeight, size: number, maxWidth: number, measure: MeasureText): number {
  const width = measure(text, weight, size);
  return width > maxWidth ? (size * maxWidth) / width : size;
}

export function buildTemplateItems(
  paper: PaperSize,
  template: PrintTemplate,
  markerColors: MarkerColors,
  measure: MeasureText,
): TemplateItem[] {
  const { width: pageW, height: pageH } = PAPER_SIZE_PT[paper];
  const s = templateScale(paper);
  const items: TemplateItem[] = [];
  const textX = 20 * s;
  const maxTextWidth = pageW - textX - MARGIN_PT * s;

  // Title
  const titleLines = template.title.split('\n').map((l) => l.trimEnd()).filter(Boolean);
  const titleSize = Math.min(
    40 * s,
    ...titleLines.map((l) => fitSize(l, template.titleWeight, 40 * s, maxTextWidth, measure)),
  );
  titleLines.forEach((text, i) => {
    items.push({
      kind: 'text',
      x: textX,
      baseline: 47.5 * s + i * titleSize * 1.025,
      text,
      size: titleSize,
      weight: template.titleWeight,
      color: '#ffffff',
    });
  });

  // Subtitle bar: sits under the title and grows with its line count.
  const subtitle = template.subtitle.trim().toUpperCase();
  if (subtitle) {
    const size = fitSize(subtitle, template.subtitleWeight, 10 * s, maxTextWidth - 16 * s, measure);
    const top = titleLines.length ? 47.5 * s + (titleLines.length - 1) * titleSize * 1.025 + 11 * s : MARGIN_PT * s;
    const height = 31 * s;
    items.push({
      kind: 'rect',
      x: 0,
      y: top,
      width: textX + measure(subtitle, template.subtitleWeight, size) + 16 * s,
      height,
      color: template.barColor,
    });
    items.push({
      kind: 'text',
      x: textX,
      // Center the capitals (Open Sans cap height ≈ 0.714em) in the bar.
      baseline: top + height / 2 + size * 0.357,
      text: subtitle,
      size,
      weight: template.subtitleWeight,
      color: '#ffffff',
    });
  }

  // Legend band
  const bandTop = pageH - 55 * s;
  const centerY = bandTop + 17 * s;
  items.push({ kind: 'rect', x: 0, y: bandTop, width: pageW, height: 31 * s, color: '#ffffff', opacity: 0.85 });
  const label = '# of Transactions';
  const labelSize = 12 * s;
  items.push({
    kind: 'text',
    x: textX,
    baseline: centerY + labelSize * 0.357,
    text: label,
    size: labelSize,
    weight: 400,
    color: '#111111',
  });
  const firstCx = textX + measure(label, 400, labelSize) + 20 * s;
  (['1', '2', '3', '4+'] as const).forEach((text, i) => {
    const cx = firstCx + i * 22.5 * s;
    const size = 10 * s;
    items.push({ kind: 'circle', cx, cy: centerY, r: 9 * s, color: colorForTier(markerColors, (i + 1) as TransactionTier) });
    items.push({
      kind: 'text',
      x: cx - measure(text, 400, size) / 2,
      baseline: centerY + size * 0.357,
      text,
      size,
      weight: 400,
      color: '#111111',
    });
  });

  // Logo, bottom-right on the margin
  const logoW = 87 * s;
  const logoH = logoW / LOGO_ASPECT;
  items.push({ kind: 'logo', x: pageW - MARGIN_PT * s - logoW, y: pageH - MARGIN_PT * s - logoH, width: logoW, height: logoH });

  return items;
}
