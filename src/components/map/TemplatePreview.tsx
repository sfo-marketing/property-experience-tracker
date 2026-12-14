import { useEffect, useMemo, useState } from 'react';
import { buildTemplateItems, type FontWeight, type PrintTemplate } from '../../lib/export/template';
import type { MarkerColors } from '../../lib/map/markerColors';
import { PAPER_SIZE_PT, type PaperSize } from '../../types/domain';

interface TemplatePreviewProps {
  paper: PaperSize;
  template: PrintTemplate;
  markerColors: MarkerColors;
}

let canvas: HTMLCanvasElement | null = null;
function measure(text: string, weight: FontWeight, size: number): number {
  canvas ??= document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return text.length * size * 0.55;
  ctx.font = `${weight} 100px "Open Sans"`;
  return (ctx.measureText(text).width * size) / 100;
}

/** Live preview of the page template inside the print bounds box. */
export function TemplatePreview({ paper, template, markerColors }: TemplatePreviewProps) {
  // Text widths are wrong until Open Sans has loaded, so measure again once it has.
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    void Promise.all([300, 400, 600, 700].map((w) => document.fonts.load(`${w} 16px "Open Sans"`))).then(() =>
      setFontsReady(true),
    );
  }, []);

  const items = useMemo(
    () => buildTemplateItems(paper, template, markerColors, measure),
    // fontsReady is a re-measure trigger.
    [paper, template, markerColors, fontsReady],
  );
  const { width, height } = PAPER_SIZE_PT[paper];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'hidden' }}
    >
      {items.map((item, i) => {
        if (item.kind === 'rect') {
          return <rect key={i} x={item.x} y={item.y} width={item.width} height={item.height} fill={item.color} fillOpacity={item.opacity ?? 1} />;
        }
        if (item.kind === 'circle') return <circle key={i} cx={item.cx} cy={item.cy} r={item.r} fill={item.color} />;
        if (item.kind === 'text') {
          return (
            <text key={i} x={item.x} y={item.baseline} fontFamily='"Open Sans"' fontSize={item.size} fontWeight={item.weight} fill={item.color}>
              {item.text}
            </text>
          );
        }
        return <image key={i} href="/colliers-logo.svg" x={item.x} y={item.y} width={item.width} height={item.height} />;
      })}
    </svg>
  );
}
