import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useDvTheme } from '../DvThemeProvider';
import {
  getPsdTitleImage,
  getPsdTitleStyle,
  getPsdTitleVector,
  type PsdTextBox,
  type PsdTitleCategory,
  type PsdTitleConfig,
  type PsdTitleGradient,
  type PsdTitleRenderMode,
  type PsdTitleStyle,
  type PsdTitleVector,
} from '../psdTitles';
import { PsdTitleAdaptiveLines } from './PsdTitleAdaptiveLines';
import { PsdTitleGradientSurface } from './PsdTitleGradientSurface';
import { resolveTitleFills } from './psdTitlePalette';

interface TitleProps {
  variant: string;
  title?: string;
  renderMode?: PsdTitleRenderMode;
  config?: PsdTitleConfig;
  /** Show the original sheet lettering for comparison. */
  original?: boolean;
  className?: string;
  style?: CSSProperties;
}

export type DvMainTitleProps = TitleProps;
export type DvSectionTitleProps = TitleProps;
export interface DvFramedTitleProps extends TitleProps {
  children?: ReactNode;
  contentStyle?: CSSProperties;
}

// PSDs identify individual faces by PostScript name. CSS local() can resolve
// those names even when the operating system exposes a different family name.
const localFaces = new Map<string, Promise<boolean>>();
const fallbackFonts = "'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif";
function loadLocalFace(name: string, weight: number): Promise<boolean> {
  const key = JSON.stringify([name, weight]);
  const existing = localFaces.get(key);
  if (existing) return existing;
  const ready = new FontFace('Aether PSD ' + name, `local(${JSON.stringify(name)})`, {
    weight: String(weight),
    style: /italic|oblique|[-_]it$/i.test(name) ? 'italic' : 'normal',
  })
    .load()
    .then(
      (face) => {
        document.fonts.add(face);
        return true;
      },
      () => false,
    );
  localFaces.set(key, ready);
  return ready;
}

function ReplacementText({
  box,
  title,
}: {
  box: PsdTextBox;
  title: string;
}) {
  const text = useRef<SVGTextElement>(null);
  const size = box.fontSize ?? (box.vertical ? box.width : box.height) * 0.88;
  const weight = box.fontWeight ?? 600;
  const italic = box.italic ?? false;
  const [fontSize, setFontSize] = useState(size);
  useLayoutEffect(() => {
    const element = text.current;
    if (!element) return;
    function fit(node: SVGTextElement) {
      node.setAttribute('font-size', String(size));
      const length = node.getComputedTextLength();
      const limit = box.vertical ? box.height : box.width;
      const fitted = length > limit && length > 0 ? (size * limit) / length : size;
      node.setAttribute('font-size', String(fitted));
      setFontSize(fitted);
    }
    fit(element);
    let active = true;
    if (box.fontFamily && typeof FontFace !== 'undefined' && document.fonts) {
      loadLocalFace(box.fontFamily, weight).then((loaded) => {
        if (active && loaded) fit(element);
      });
    }
    return () => {
      active = false;
    };
  }, [title, box, size, weight, italic]);
  const align = box.align ?? 'center';
  const x =
    box.vertical || align === 'center'
      ? box.x + box.width / 2
      : align === 'left'
        ? box.x
        : box.x + box.width;
  return (
    <text
      ref={text}
      x={x}
      y={box.y + box.height / 2}
      fill={box.color || '#ECFAFF'}
      fontSize={fontSize}
      fontWeight={weight}
      fontStyle={italic ? 'italic' : 'normal'}
      dominantBaseline="central"
      textAnchor={box.vertical || align === 'center' ? 'middle' : align === 'left' ? 'start' : 'end'}
      style={{
        pointerEvents: 'none',
        writingMode: box.vertical ? 'vertical-rl' : 'horizontal-tb',
        textOrientation: 'upright',
        fontFamily: box.fontFamily
          ? [
              JSON.stringify('Aether PSD ' + box.fontFamily),
              JSON.stringify(box.fontFamily),
              fallbackFonts,
            ].join(', ')
          : fallbackFonts,
      }}
    >
      {title}
    </text>
  );
}

const artworkStyle = { position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%' } as const;

function VectorTitle({ vector, entry, config, label, lettering }: {
  vector: PsdTitleVector;
  entry: PsdTitleStyle;
  config?: PsdTitleConfig;
  label?: string;
  lettering?: ReactNode;
}) {
  const inherited = useDvTheme();
  const theme = config?.followTheme !== false ? inherited : null;
  const primary = config?.primaryColor ?? theme?.primaryColor;
  const secondary = config?.secondaryColor ?? theme?.secondaryColor;
  const gradientId = 'dv-title-' + useId().replace(/[^a-z0-9_-]/gi, '');
  const mask = vector.mask;
  const maskId = gradientId + '-mask';
  const fillFor = useMemo(() => resolveTitleFills(vector, primary, secondary), [vector, primary, secondary]);
  const artwork = useMemo(() => {
    const definitions: ReactNode[] = [];
    function gradientPaint(gradient: PsdTitleGradient, id: string, alphaOnly = false) {
      const stops = ('type' in gradient ? gradient.stops : gradient[4]).map(([offset, tint, alpha], stop) => (
        <stop key={stop} offset={offset} stopColor={alphaOnly ? '#fff' : fillFor(tint)} stopOpacity={alpha} />
      ));
      if ('type' in gradient) {
        const { cx, cy, rx, ry, rotation = 0 } = gradient;
        definitions.push(
          <radialGradient id={id} key={id} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
            gradientTransform={`translate(${cx} ${cy}) rotate(${rotation}) scale(${rx} ${ry})`}>
            {stops}
          </radialGradient>,
        );
      } else {
        const [x1, y1, x2, y2] = gradient;
        definitions.push(
          <linearGradient id={id} key={id} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
            {stops}
          </linearGradient>,
        );
      }
      return `url(#${id})`;
    }
    const details = vector.details;
    const paints = details ? [...vector.paths, ...details.paths] : vector.paths;
    const paths = paints.map(([d, color, opacity, gradient, style], index) => {
      const id = `${gradientId}-${index}`;
      const fill = gradient ? gradientPaint(gradient, id) : fillFor(color);
      const fillRule = style?.fillRule ?? 'evenodd';
      const stroke = style?.stroke;
      const glow = style?.innerGlow;
      const outer = style?.outerGlow;
      const effectId = id + '-effect';
      if (outer) {
        definitions.push(
          <filter id={effectId} key={effectId} filterUnits="userSpaceOnUse" x="0" y="0"
            width={entry.width} height={entry.height} colorInterpolationFilters="sRGB">
            {outer.spread ? <feMorphology in="SourceAlpha" operator="dilate" radius={outer.spread} result="spread" /> : null}
            <feGaussianBlur in={outer.spread ? 'spread' : 'SourceAlpha'} stdDeviation={outer.radius / 2.25} result="feathered" />
            <feOffset in="feathered" dx={outer.dx ?? 0} dy={outer.dy ?? 0} result="shifted" />
            <feFlood floodColor={fillFor(outer.color)} floodOpacity={outer.opacity} result="tint" />
            <feComposite in="tint" in2="shifted" operator="in" result="glow" />
            <feMerge>
              <feMergeNode in="glow" />
              {!outer.effectOnly && <feMergeNode in="SourceGraphic" />}
            </feMerge>
          </filter>,
        );
      } else if (glow) {
        definitions.push(
          <filter id={effectId} key={effectId} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
            {glow.spread ? <feMorphology in="SourceAlpha" operator="erode" radius={glow.spread} result="spread" /> : null}
            <feGaussianBlur in={glow.spread ? 'spread' : 'SourceAlpha'} stdDeviation={glow.radius / 2.25} result="feathered" />
            <feOffset in="feathered" dx={glow.dx ?? 0} dy={glow.dy ?? 0} result="shifted" />
            <feComposite in="SourceAlpha" in2="shifted" operator="out" result="inner-edge" />
            <feComponentTransfer in="inner-edge" result="glow-alpha">
              <feFuncA type="table" tableValues="0 1 1" />
            </feComponentTransfer>
            <feFlood floodColor={fillFor(glow.color)} floodOpacity={glow.opacity} result="tint" />
            <feComposite in="tint" in2="glow-alpha" operator="in" result="glow" />
            <feMerge>
              {!glow.effectOnly && <feMergeNode in="SourceGraphic" />}
              <feMergeNode in="glow" />
            </feMerge>
          </filter>,
        );
      }

      const alignment = stroke?.align ?? 'center';
      const strokeId = id + '-stroke';
      if (alignment === 'inside') {
        definitions.push(
          <clipPath id={strokeId} key={strokeId} clipPathUnits="userSpaceOnUse">
            <path d={d} clipRule={fillRule} />
          </clipPath>,
        );
      } else if (alignment === 'outside') {
        definitions.push(
          <mask id={strokeId} key={strokeId} maskUnits="userSpaceOnUse" x="0" y="0" width={entry.width} height={entry.height}>
            <rect width={entry.width} height={entry.height} fill="#fff" />
            <path d={d} fill="#000" fillRule={fillRule} />
          </mask>,
        );
      }
      const shape = stroke ? (
        <path
          key={index}
          d={d}
          fill="none"
          stroke={fill}
          strokeOpacity={opacity}
          strokeWidth={stroke.width * (alignment === 'center' ? 1 : 2)}
          strokeLinecap={stroke.cap}
          strokeLinejoin={stroke.join}
          strokeDasharray={stroke.dash?.join(' ')}
          strokeDashoffset={stroke.dashOffset}
          strokeMiterlimit={stroke.miterLimit}
          clipPath={alignment === 'inside' ? `url(#${strokeId})` : undefined}
          mask={alignment === 'outside' ? `url(#${strokeId})` : undefined}
        />
      ) : <path key={index} d={d} fill={fill} fillOpacity={glow ? undefined : opacity} fillRule={fillRule} />;
      const { paintMask, paintClip, blendMode } = style ?? {};
      let painted = shape;
      if (outer || glow) {
        painted = <g key={index} opacity={glow ? opacity : undefined} filter={`url(#${effectId})`}>{painted}</g>;
      }
      const maskName = id + '-paint-mask';
      if (paintMask) {
        const surface = 'type' in paintMask && paintMask.type === 'surface' ? paintMask : null;
        const paint = surface ? undefined : gradientPaint(paintMask as PsdTitleGradient, maskName + '-gradient', true);
        definitions.push(
          <mask id={maskName} key={maskName} maskUnits="userSpaceOnUse" x="0" y="0"
            width={entry.width} height={entry.height} style={{ maskType: surface ? 'luminance' : 'alpha' }}>
            {surface ? (
              <PsdTitleGradientSurface surface={surface} id={maskName + '-surface'} x={surface.x}
                width={surface.width} height={entry.height} fillFor={fillFor} alphaOnly />
            ) : <rect width={entry.width} height={entry.height} fill={paint} />}
          </mask>,
        );
      }
      const clipName = id + '-paint-clip';
      if (paintClip) {
        definitions.push(
          <clipPath id={clipName} key={clipName} clipPathUnits="userSpaceOnUse">
            <path d={paintClip.d} clipRule={paintClip.fillRule ?? 'evenodd'} />
          </clipPath>,
        );
      }
      if (!paintMask && !paintClip && !blendMode) return painted;
      return (
        <g key={index} mask={paintMask ? `url(#${maskName})` : undefined}
          clipPath={paintClip ? `url(#${clipName})` : undefined}
          style={blendMode ? { mixBlendMode: blendMode } : undefined}>
          {painted}
        </g>
      );
    });
    const pathGroups: ReactNode[] = [];
    let cursor = 0;
    for (const group of vector.pathGroups ?? []) {
      pathGroups.push(...paths.slice(cursor, group.from));
      pathGroups.push(<g key={`group-${group.from}`} opacity={group.opacity}>
        {paths.slice(group.from, group.to)}
      </g>);
      cursor = group.to;
    }
    const contourId = gradientId + '-contours';
    if (vector.contourClip) definitions.push(
      <clipPath key={contourId} id={contourId} clipPathUnits="userSpaceOnUse">
        <path d={vector.contourClip} clipRule="evenodd" />
      </clipPath>,
    );
    const contours = <>{pathGroups}{paths.slice(cursor, vector.paths.length)}</>;
    const layers = <>
      {vector.surfaces?.map((surface, index) => (
        <PsdTitleGradientSurface key={index} surface={surface} id={`${gradientId}-surface-${index}`}
          width={entry.width} height={entry.height} fillFor={fillFor} />
      ))}
      {vector.contourClip ? <g clipPath={`url(#${contourId})`}>{contours}</g> : contours}
    </>;
    const sharedGlass = vector.edgeFinish && !vector.edgeFinish.surface;
    if (sharedGlass) {
      definitions.push(<g key="glass" id={gradientId + '-glass'}>{layers}</g>);
    }
    let artwork = sharedGlass ? <use href={'#' + gradientId + '-glass'} /> : layers;
    if (vector.edgeBands?.length) {
      const bandId = gradientId + '-diagonals';
      const holes = vector.edgeBands.map(({ d }) => d).join('');
      definitions.push(
        <clipPath key={bandId} id={bandId} clipPathUnits="userSpaceOnUse">
          <path d={`M0 0H${entry.width}V${entry.height}H0Z${holes}`} clipRule="evenodd" />
        </clipPath>,
      );
      // Add the complementary subpixel coverage at the shared boundary.
      // Source-over alone would leave a dark hairline along opaque trims.
      artwork = (
        <g style={{ isolation: 'isolate' }}>
          <g clipPath={`url(#${bandId})`}>{layers}</g>
          <g style={{ mixBlendMode: 'plus-lighter' }}>
            {vector.edgeBands.map(({ d, profiles, tangent }, i) => profiles.map((profile, j) => {
              const name = `${bandId}-${i}-${j}`;
              const fill = gradientPaint(profile, name);
              if (!tangent) return <path key={name} d={d} fill={fill} />;
              const maskName = name + '-fade';
              const fade = gradientPaint([...tangent, profiles.map((_, k) =>
                [k / (profiles.length - 1), '#ffffff', k === j ? 1 : 0] as const,
              )], name + '-ramp', true);
              definitions.push(
                <mask key={maskName} id={maskName} style={{ maskType: 'alpha' }}>
                  <rect width={entry.width} height={entry.height} fill={fade} />
                </mask>,
              );
              return <path key={name} d={d} fill={fill} mask={`url(#${maskName})`}
                style={{ mixBlendMode: 'plus-lighter' }} />;
            }))}
          </g>
        </g>
      );
    }
    if (!details) return <>{definitions.length > 0 && <defs>{definitions}</defs>}{artwork}</>;
    const retainedId = gradientId + '-retained';
    return (
      <>
        <defs>
          {definitions}
          <clipPath id={retainedId} clipPathUnits="userSpaceOnUse">
            <path d={details.retained} clipRule="evenodd" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${retainedId})`}>{artwork}</g>
        <g data-title-precision="">{paths.slice(vector.paths.length)}</g>
      </>
    );
  }, [entry.height, entry.width, gradientId, fillFor, vector]);
  const base = mask ? (
    <>
      <defs>
        <linearGradient id={maskId + '-stops'} gradientUnits="userSpaceOnUse"
          x1={mask[0]} y1={mask[1]} x2={mask[2]} y2={mask[3]}>
          {mask[4].map(([offset, color, opacity], index) => (
            <stop key={index} offset={offset} stopColor={color} stopOpacity={opacity} />
          ))}
        </linearGradient>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={entry.width}
          height={entry.height} style={{ maskType: 'alpha' }}>
          <rect width={entry.width} height={entry.height} fill={`url(#${maskId}-stops)`} />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>{artwork}</g>
    </>
  ) : artwork;
  const painted = <>
    {vector.details?.surfaces?.map((surface, index) => (
      <PsdTitleGradientSurface key={index} surface={surface} id={`${gradientId}-detail-surface-${index}`}
        width={entry.width} height={entry.height} fillFor={fillFor} />
    ))}
    {base}
  </>;
  const finish = vector.edgeFinish;
  const inside = gradientId + '-edge';
  const outside = gradientId + '-body';
  const bounds = { x: 0, y: 0, width: entry.width, height: entry.height };
  return (
    <svg
      data-title-vector={entry.id}
      data-title-native={vector.authoredGeometry || undefined}
      data-title-contour-fit={vector.contourFit}
      width={entry.width}
      height={entry.height}
      viewBox={`0 0 ${entry.width} ${entry.height}`}
      preserveAspectRatio="none"
      aria-hidden={!label || undefined}
      role={label ? 'img' : undefined}
      aria-label={label}
      style={vector.paths.some((path) => path[4]?.blendMode) ? { ...artworkStyle, isolation: 'isolate' } : artworkStyle}
    >
      {finish ? (
        <g style={{ isolation: 'isolate' }} data-title-coverage="">
          <defs>
            {/* Use one edge shape and exactly complementary weights. Two
                independently antialiased clips can leave a bright seam.
                Only the join is feathered, not the artwork. */}
            <path id={inside + '-extent'} fill="currentColor" d={finish.clip} fillRule="evenodd" />
            <filter id={inside + '-join'} filterUnits="userSpaceOnUse" {...bounds}
              colorInterpolationFilters="sRGB">
              <feGaussianBlur stdDeviation="0.68" />
            </filter>
            {[inside, outside].map(name => (
              <mask key={name} id={name} maskUnits="userSpaceOnUse" {...bounds} style={{ maskType: 'luminance' }}>
                {name === outside && <rect {...bounds} fill="white" />}
                <use href={'#' + inside + '-extent'} color={name === outside ? 'black' : 'white'}
                  filter={`url(#${inside}-join)`} />
              </mask>
            ))}
          </defs>
          <g mask={`url(#${outside})`}>{painted}</g>
          <g mask={`url(#${inside})`} style={{ mixBlendMode: 'plus-lighter' }}>
            {finish.surface ? (
              <PsdTitleGradientSurface surface={finish.surface} id={inside + '-paint'}
                width={entry.width} height={entry.height} fillFor={fillFor} />
            ) : <use href={'#' + gradientId + '-glass'} />}
          </g>
        </g>
      ) : painted}
      {vector.hairlines?.length ? (
        <PsdTitleAdaptiveLines lines={vector.hairlines} width={entry.width} height={entry.height} fillFor={fillFor} />
      ) : null}
      {lettering}
    </svg>
  );
}

function contentInsets(entry: PsdTitleStyle): CSSProperties {
  const box = entry.textBox;
  const pad = { top: '16%', right: '5%', bottom: '6%', left: '5%' };
  if (!box) return pad;
  if (box.vertical) {
    pad.top = '6%';
    if (box.x < entry.width / 2) pad.left = `${(100 * (box.x + box.width)) / entry.width + 3}%`;
    else pad.right = `${(100 * (entry.width - box.x)) / entry.width + 3}%`;
  } else if (box.y < entry.height / 2) {
    pad.top = `${(100 * (box.y + box.height)) / entry.height + 3}%`;
  } else {
    pad.top = '6%';
    pad.bottom = `${(100 * (entry.height - box.y)) / entry.height + 3}%`;
  }
  return pad;
}

export function PsdTitleArtwork({
  entry,
  title,
  className,
  style,
  children,
  contentStyle,
  decorative = false,
  original = false,
  renderMode = 'code',
  config,
}: {
  entry: PsdTitleStyle;
  decorative?: boolean;
} & Omit<DvFramedTitleProps, 'variant'>) {
  // Also lock direct component calls and standalone Skill exports to SVG
  // unless the private build explicitly enables the source images.
  const local = import.meta.env.VITE_LOCAL_CUTOUTS === 'true';
  const layer = local ? (original ? 'original' : renderMode) : 'code';
  const hasLayer = layer === 'code' || Boolean(layer === 'original' ? entry.image : entry.cutout);
  const key = `${entry.id}/${layer}`;
  const [asset, setAsset] = useState<{ key: string; data?: string | PsdTitleVector }>();
  useEffect(() => {
    if (!hasLayer) return;
    let current = true;
    const request = local && layer !== 'code' ? getPsdTitleImage(entry, layer) : getPsdTitleVector(entry);
    request.then(
      (data) => {
        if (current) setAsset({ key, data });
      },
      () => {
        if (current) setAsset({ key });
      },
    );
    return () => {
      current = false;
    };
  }, [entry, layer, key, hasLayer, local]);
  const ready = asset?.key === key;
  const data = ready ? asset.data : undefined;
  const label = layer === 'original' ? entry.textBox?.text || entry.name : title || entry.name;
  const failure = local && !hasLayer ? '该款暂无无字切图' : ready && !data ? '素材读取失败' : undefined;
  const lettering = layer !== 'original' && entry.textBox && title
    ? <ReplacementText box={entry.textBox} title={title} />
    : undefined;
  return (
    <div
      className={className}
      data-layer={layer}
      role={!decorative && failure ? 'img' : undefined}
      aria-label={!decorative && failure ? entry.name + ' · ' + failure : undefined}
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: '100%',
        aspectRatio: `${entry.width} / ${entry.height}`,
        ...style,
      }}
    >
      {typeof data === 'string' ? local && (
        <>
          <img src={data} width={entry.width} height={entry.height} alt={decorative ? '' : label} draggable={false} style={artworkStyle} />
          {lettering && (
            <svg aria-hidden="true" viewBox={`0 0 ${entry.width} ${entry.height}`} preserveAspectRatio="none" style={artworkStyle}>
              {lettering}
            </svg>
          )}
        </>
      ) : data && (
        <VectorTitle vector={data} entry={entry} config={config} label={decorative ? undefined : label} lettering={lettering} />
      )}
      {hasLayer && children != null && entry.category === 'framed' && entry.role !== 'cover' && (
        <div
          style={{
            position: 'absolute',
            ...contentInsets(entry),
            minWidth: 0,
            minHeight: 0,
            ...contentStyle,
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

function renderTitle(category: PsdTitleCategory, { variant, ...props }: DvFramedTitleProps) {
  const entry = getPsdTitleStyle(variant);
  return entry?.category === category ? <PsdTitleArtwork entry={entry} {...props} /> : null;
}

export function DvMainTitle(props: DvMainTitleProps) {
  return renderTitle('main', props);
}
export function DvSectionTitle(props: DvSectionTitleProps) {
  return renderTitle('section', props);
}
export function DvFramedTitle(props: DvFramedTitleProps) {
  return renderTitle('framed', props);
}
