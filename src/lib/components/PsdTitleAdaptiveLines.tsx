import { useLayoutEffect, useRef, useState } from 'react';
import type { PsdTitleHairline } from '../psdTitles';

interface ScreenGrid {
  left: number;
  top: number;
  scaleX: number;
  scaleY: number;
  density: number;
}

function alignStroke(line: PsdTitleHairline, grid: ScreenGrid) {
  const [x1, y1, x2, y2, , sourceWidth, sourceOpacity] = line;
  const horizontal = y1 === y2;
  const crossScale = horizontal ? grid.scaleY : grid.scaleX;
  const lengthPixels = horizontal ? Math.abs(x2 - x1) * grid.scaleX : Math.abs(y2 - y1) * grid.scaleY;
  const physicalWidth = sourceWidth * crossScale * grid.density;
  if (crossScale >= 0.95 || physicalWidth >= 1.5 || lengthPixels * grid.density < 4) return;

  const origin = horizontal ? grid.top : grid.left;
  const coordinate = horizontal ? y1 : x1;
  const center = (origin + coordinate * crossScale) * grid.density;
  const pixel = Math.floor(center);
  const offset = center - pixel;
  const halfWidth = physicalWidth / 2;
  const coverage = Math.min(1, offset + halfWidth) - Math.max(0, offset - halfWidth);
  const target = Math.min(0.88, Math.sqrt(physicalWidth));
  if (target <= coverage) return;
  const extra = sourceOpacity * (target - coverage) / (1 - sourceOpacity * coverage);
  const opacity = Math.min(0.32, extra);
  if (opacity < 0.025) return;

  const snapped = ((pixel + 0.5) / grid.density - origin) / crossScale;
  return {
    x1: horizontal ? x1 : snapped,
    x2: horizontal ? x2 : snapped,
    y1: horizontal ? snapped : y1,
    y2: horizontal ? snapped : y2,
    opacity,
  };
}

export function PsdTitleAdaptiveLines({ lines, width, height, fillFor }: {
  lines: readonly PsdTitleHairline[];
  width: number;
  height: number;
  fillFor: (color: string) => string;
}) {
  const layer = useRef<SVGGElement>(null);
  const [grid, setGrid] = useState<ScreenGrid>();
  useLayoutEffect(() => {
    const svg = layer.current?.ownerSVGElement;
    if (!svg) return;
    const measure = () => {
      const rect = svg.getBoundingClientRect();
      const transform = svg.getScreenCTM();
      if (!rect.width || !rect.height || !transform || Math.abs(transform.b) + Math.abs(transform.c) > 0.001) {
        setGrid(undefined);
        return;
      }
      const density = window.devicePixelRatio || 1;
      setGrid({
        left: rect.left,
        top: rect.top,
        scaleX: rect.width / width,
        scaleY: rect.height / height,
        density,
      });
    };
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : undefined;
    observer?.observe(svg);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [width, height]);

  return (
    <g ref={layer} data-adaptive-title-lines="" aria-hidden="true" pointerEvents="none">
      {grid && lines.map((line, index) => {
        const stroke = alignStroke(line, grid);
        if (!stroke) return null;
        const { opacity, ...coordinates } = stroke;
        return (
          <line
            key={index}
            {...coordinates}
            stroke={fillFor(line[4])}
            strokeWidth={1 / grid.density}
            strokeOpacity={opacity}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </g>
  );
}
