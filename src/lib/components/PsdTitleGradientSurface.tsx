import type { PsdTitleGradientSurface as Surface } from '../psdTitles';

const gray = (opacity: number) => {
  const channel = Math.round(opacity * 255).toString(16).padStart(2, '0');
  return '#' + channel.repeat(3);
};

export function PsdTitleGradientSurface({ surface, id, x = 0, width, height, fillFor, alphaOnly = false }: {
  surface: Surface;
  id: string;
  x?: number;
  width: number;
  height: number;
  fillFor: (color: string) => string;
  alphaOnly?: boolean;
}) {
  const { rows, clip } = surface;
  if (surface.interpolation === 'premultiplied' && !alphaOnly) {
    // Each section has a triangular weight. The two contributing colours
    // must be added in premultiplied space, including their alpha coverage.
    // Source-over blending would darken the join and shift translucent hues.
    const extents = rows.map(({ y }, i) => {
      const lo = rows[i - 1]?.y ?? 0;
      const hi = rows[i + 1]?.y ?? height;
      return { lo, hi, at: (y - lo) / (hi - lo) };
    });
    return (
      <>
        <defs>
          {clip && <clipPath id={id + '-shape'} clipPathUnits="userSpaceOnUse">
            <path d={clip} clipRule="evenodd" />
          </clipPath>}
          {rows.map(({ y, stops }, i) => {
            const { lo, hi, at } = extents[i];
            return <g key={y}>
              <linearGradient id={id + '-paint-' + i} gradientUnits="userSpaceOnUse"
                x1={x} y1="0" x2={x + width} y2="0" colorInterpolation="sRGB">
                {stops.map(([offset, color, opacity]) =>
                  <stop key={offset} offset={offset} stopColor={fillFor(color)} stopOpacity={opacity} />)}
              </linearGradient>
              <linearGradient id={id + '-ramp-' + i} gradientUnits="userSpaceOnUse"
                x1="0" y1={lo} x2="0" y2={hi}>
                <stop offset="0" stopColor="#fff" stopOpacity={i === 0 ? 1 : 0} />
                <stop offset={at} stopColor="#fff" />
                <stop offset="1" stopColor="#fff" stopOpacity={i === rows.length - 1 ? 1 : 0} />
              </linearGradient>
              <mask id={id + '-weight-' + i} maskUnits="userSpaceOnUse" x={x} y={lo}
                width={width} height={hi - lo} style={{ maskType: 'alpha' }}>
                <rect x={x} y={lo} width={width} height={hi - lo}
                  shapeRendering="crispEdges" fill={`url(#${id}-ramp-${i})`} />
              </mask>
            </g>;
          })}
        </defs>
        <g style={{ isolation: 'isolate' }} clipPath={clip ? `url(#${id}-shape)` : undefined}>
          {extents.map(({ lo, hi }, i) => (
            <rect key={i} x={x} y={lo} width={width} height={hi - lo} shapeRendering="crispEdges"
              fill={`url(#${id}-paint-${i})`} mask={`url(#${id}-weight-${i})`} style={{ mixBlendMode: 'plus-lighter' }} />
          ))}
        </g>
      </>
    );
  }
  const bands = rows.slice(0, -1);

  function paint(layer: 'color' | 'alpha') {
    return bands.map(({ y }, i) => {
      const bandHeight = rows[i + 1].y - y;
      // Snap only the internal band joins. The outer clip keeps its antialiased outline.
      return (
        <g key={y}>
          <rect x={x} y={y} width={width} height={bandHeight} shapeRendering="crispEdges"
            fill={`url(#${id}-${layer}-${i})`} />
          <rect x={x} y={y} width={width} height={bandHeight} fill={`url(#${id}-${layer}-${i + 1})`}
            shapeRendering="crispEdges" mask={`url(#${id}-fade-${i})`} />
        </g>
      );
    });
  }

  return (
    <>
      <defs>
        {rows.map(({ y, stops }, i) => (
          <g key={y}>
            {!alphaOnly && <linearGradient id={`${id}-color-${i}`} gradientUnits="userSpaceOnUse" x1={x} y1="0" x2={x + width} y2="0">
              {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={fillFor(color)} />)}
            </linearGradient>}
            <linearGradient id={`${id}-alpha-${i}`} gradientUnits="userSpaceOnUse" x1={x} y1="0" x2={x + width} y2="0">
              {stops.map(([offset, , opacity]) => <stop key={offset} offset={offset} stopColor={gray(opacity)} />)}
            </linearGradient>
          </g>
        ))}
        {bands.map(({ y }, i) => (
          <g key={y}>
            <linearGradient id={`${id}-ramp-${i}`} gradientUnits="userSpaceOnUse" x1="0" y1={y} x2="0" y2={rows[i + 1].y}>
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="1" stopColor="#fff" />
            </linearGradient>
            <mask id={`${id}-fade-${i}`} maskUnits="userSpaceOnUse" x={x}
              y={y} width={width} height={rows[i + 1].y - y} style={{ maskType: 'alpha' }}>
              <rect x={x} y={y} width={width} height={rows[i + 1].y - y} shapeRendering="crispEdges"
                fill={`url(#${id}-ramp-${i})`} />
            </mask>
          </g>
        ))}
        {!alphaOnly && <mask id={id + '-opacity'} maskUnits="userSpaceOnUse" x={x} y="0" width={width} height={height}
          style={{ maskType: 'luminance' }}>
          {paint('alpha')}
        </mask>}
        {clip && <clipPath id={id + '-shape'} clipPathUnits="userSpaceOnUse"><path d={clip} clipRule="evenodd" /></clipPath>}
      </defs>
      <g clipPath={clip ? `url(#${id}-shape)` : undefined} mask={alphaOnly ? undefined : `url(#${id}-opacity)`}>
        {paint(alphaOnly ? 'alpha' : 'color')}
      </g>
    </>
  );
}
