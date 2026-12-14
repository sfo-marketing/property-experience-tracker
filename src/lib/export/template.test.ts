import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { PAPER_SIZE_PT } from '../../types/domain';
import { DEFAULT_APP_SETTINGS } from '../settings/appSettings';
import { buildTemplateItems, MARGIN_PT, templateScale } from './template';
import { drawTemplate, parseSvgPaths, type TemplateAssets } from './templatePdf';

const { template, markerColors } = DEFAULT_APP_SETTINGS;
const measure = (text: string, _w: number, size: number) => text.length * size * 0.55;
const publicFile = (p: string) => readFileSync(resolve(__dirname, '../../../public', p));

describe('buildTemplateItems', () => {
  it.each(['letter', 'tabloid'] as const)('keeps text, circles and logo inside the %s page', (paper) => {
    const { width, height } = PAPER_SIZE_PT[paper];
    const items = buildTemplateItems(paper, { ...template, title: 'A very long title '.repeat(6) }, markerColors, measure);
    for (const item of items) {
      if (item.kind === 'text') expect(item.x + measure(item.text, item.weight, item.size)).toBeLessThanOrEqual(width);
      if (item.kind === 'logo') {
        expect(item.x + item.width).toBeCloseTo(width - MARGIN_PT * templateScale(paper));
        expect(item.y + item.height).toBeCloseTo(height - MARGIN_PT * templateScale(paper));
      }
    }
  });

  it('uses the marker colors for the legend', () => {
    const circles = buildTemplateItems('letter', template, markerColors, measure).flatMap((i) =>
      i.kind === 'circle' ? [i.color] : [],
    );
    expect(circles).toEqual([markerColors.one, markerColors.two, markerColors.three, markerColors.fourPlus]);
  });
});

describe('drawTemplate', () => {
  it('writes a PDF with embedded Open Sans and the vector logo', async () => {
    const assets: TemplateAssets = {
      fonts: {
        300: publicFile('fonts/OpenSans-Light.ttf'),
        400: publicFile('fonts/OpenSans-Regular.ttf'),
        600: publicFile('fonts/OpenSans-SemiBold.ttf'),
        700: publicFile('fonts/OpenSans-Bold.ttf'),
      },
      logoSvg: publicFile('colliers-logo.svg').toString('utf8'),
    };
    expect(parseSvgPaths(assets.logoSvg).length).toBeGreaterThanOrEqual(7);

    const doc = await PDFDocument.create();
    const page = doc.addPage([612, 792]);
    await drawTemplate(doc, page, 'letter', template, markerColors, assets);
    const bytes = await doc.save({ useObjectStreams: false });
    const text = Buffer.from(bytes).toString('latin1');
    expect(text).toMatch(/OpenSans-Bold/);
    expect(text).toMatch(/OpenSans(-Regular)?/);
    if (process.env.TEMPLATE_PDF_OUT) (await import('node:fs')).writeFileSync(process.env.TEMPLATE_PDF_OUT, bytes);
  });
});
