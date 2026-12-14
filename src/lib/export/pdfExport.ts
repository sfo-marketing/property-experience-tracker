import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { PAPER_SIZE_PT, type GeoBbox, type PaperSize } from '../../types/domain';
import { latLngToPdfPoint } from './projection';
import { colorForTier, DEFAULT_MARKER_COLORS, hexToRgb01, readableTextColor, type MarkerColors, type TransactionTier } from '../map/markerColors';
import { detectImageFormat } from './staticImage';
import type { PrintTemplate } from './template';
import { drawTemplate, type TemplateAssets } from './templatePdf';

export interface ExportableProperty {
  lat: number;
  lng: number;
  current_number: number;
  /** Transaction tier at this address (1, 2, 3, 4+); selects the marker color. */
  tier?: TransactionTier;
}

export interface BuildExportPdfParams {
  properties: ExportableProperty[];
  bbox: GeoBbox;
  paper: PaperSize;
  basemapBytes: Uint8Array;
  markerColors?: MarkerColors;
  /** Page template drawn above the map and markers; omit for a bare map. */
  template?: { settings: PrintTemplate; assets: TemplateAssets };
  onStep?: (step: 'fetching-basemap' | 'placing-points' | 'writing-vector-layer') => void;
}

function markerFill(colors: MarkerColors, tier: TransactionTier) {
  const { r, g, b } = hexToRgb01(colorForTier(colors, tier));
  return rgb(r, g, b);
}

/** Number label color; dark on pale fills such as yellow. */
function textFill(colors: MarkerColors, tier: TransactionTier) {
  const { r, g, b } = hexToRgb01(readableTextColor(colorForTier(colors, tier)));
  return rgb(r, g, b);
}

export function exportErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return 'Export failed';
}

async function embedBasemapImage(doc: PDFDocument, bytes: Uint8Array) {
  const format = detectImageFormat(bytes);
  try {
    if (format === 'png') return await doc.embedPng(bytes);
    if (format === 'jpg') return await doc.embedJpg(bytes);
    throw new Error('Unsupported basemap image format');
  } catch (err) {
    if (typeof err === 'string') throw new Error(err);
    throw err;
  }
}

export async function buildExportPdf(params: BuildExportPdfParams): Promise<Uint8Array> {
  const { properties, bbox, paper, basemapBytes, onStep, markerColors = DEFAULT_MARKER_COLORS, template } = params;
  const { width: pageWidthPt, height: pageHeightPt } = PAPER_SIZE_PT[paper];

  onStep?.('fetching-basemap');

  const doc = await PDFDocument.create();
  const page = doc.addPage([pageWidthPt, pageHeightPt]);

  const image = await embedBasemapImage(doc, basemapBytes);
  page.drawImage(image, { x: 0, y: 0, width: pageWidthPt, height: pageHeightPt });

  const font = await doc.embedFont(StandardFonts.HelveticaBold);

  onStep?.('placing-points');
  const markerRadius = 9;
  for (const property of properties) {
    const { x, y } = latLngToPdfPoint(property, bbox, pageWidthPt, pageHeightPt);
    page.drawCircle({
      x,
      y,
      size: markerRadius,
      color: markerFill(markerColors, property.tier ?? 1),
      borderColor: rgb(1, 1, 1),
      borderWidth: 1.5,
    });
    const label = property.current_number > 0 ? String(property.current_number) : ''; // unnumbered: dot only
    const fontSize = 9;
    const textWidth = font.widthOfTextAtSize(label, fontSize);
    page.drawText(label, {
      x: x - textWidth / 2,
      y: y - fontSize / 2.8,
      size: fontSize,
      font,
      color: textFill(markerColors, property.tier ?? 1),
    });
  }

  onStep?.('writing-vector-layer');
  if (template) await drawTemplate(doc, page, paper, template.settings, markerColors, template.assets);
  return doc.save();
}

export function downloadPdf(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes.slice()], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
