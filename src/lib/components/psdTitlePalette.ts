import type { PsdTitleVector } from '../psdTitles';

type Hsl = { hue: number; saturation: number; lightness: number };
const normalizeHue = (hue: number) => ((hue % 360) + 360) % 360;
const hueDifference = (from: number, to: number) => normalizeHue(to - from + 180) - 180;
const unit = (value: number) => Math.min(1, Math.max(0, value));
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

function remapTone(value: number, source: number, target: number) {
  if (value === source) return target;
  return value < source
    ? value * target / source
    : mix(target, 1, (value - source) / (1 - source));
}

function parseHex(hex: string | undefined): Hsl | undefined {
  const value = hex?.trim().match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1];
  if (!value) return;
  const channels = value.length === 3 ? Array.from(value, digit => digit + digit) : value.match(/../g)!;
  const [r, g, b] = channels.map(channel => parseInt(channel, 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const range = max - min;
  if (range === 0) return { hue: 0, saturation: 0, lightness };
  const sector = max === r ? (g - b) / range : max === g ? 2 + (b - r) / range : 4 + (r - g) / range;
  return {
    hue: normalizeHue(sector * 60),
    saturation: unit(range / (1 - Math.abs(2 * lightness - 1))),
    lightness,
  };
}

export function resolveTitleFills(
  vector: PsdTitleVector,
  primaryColor?: string,
  secondaryColor?: string,
): (fill: string) => string {
  const [first, second] = vector.palette.map(parseHex);
  if (!first || !second) return fill => fill;
  const primaryInput = parseHex(primaryColor);
  const secondaryInput = parseHex(secondaryColor);
  const isOriginal = (input: Hsl | undefined, source: Hsl) =>
    input?.hue === source.hue && input.saturation === source.saturation && input.lightness === source.lightness;
  const primary = isOriginal(primaryInput, first) ? undefined : primaryInput;
  const secondary = isOriginal(secondaryInput, second) ? undefined : secondaryInput;
  if (!primary && !secondary) return fill => fill;
  const targetFirst = primary ?? first;
  const targetSecond = secondary ?? second;
  const separation = Math.abs(hueDifference(first.hue, second.hue));
  const lightnessRange = first.lightness - second.lightness;
  const fills = new Map<string, string>();

  return (fill) => {
    const cached = fills.get(fill);
    if (cached) return cached;
    const source = parseHex(fill);
    if (!source || source.lightness < 0.012 || source.lightness > 0.98) return fill;

    // Distinct source hues select a theme color. For one-hue artwork, brightness
    // separates the illuminated edge from the darker panel and glow.
    const firstDistance = Math.abs(hueDifference(source.hue, first.hue));
    const secondDistance = Math.abs(hueDifference(source.hue, second.hue));
    const blend = separation > 24 && source.saturation > 0.12
      ? unit(0.5 + (secondDistance - firstDistance) / separation)
      : Math.abs(lightnessRange) > 0.08
        ? unit((source.lightness - second.lightness) / lightnessRange)
        : unit(source.lightness * 1.4);
    const strength = (primary ? blend : 0) + (secondary ? 1 - blend : 0);
    if (!strength) return fill;
    const sourceHue = second.hue + blend * hueDifference(second.hue, first.hue);
    const targetHue = targetSecond.hue + blend * hueDifference(targetSecond.hue, targetFirst.hue);
    const hue = normalizeHue(targetHue + (source.saturation >= 0.2 ? hueDifference(sourceHue, source.hue) * 0.4 : 0));
    const lights = remapTone(source.lightness,
      mix(second.lightness, first.lightness, blend),
      mix(targetSecond.lightness, targetFirst.lightness, blend));
    const saturation = remapTone(source.saturation,
      mix(second.saturation, first.saturation, blend),
      mix(targetSecond.saturation, targetFirst.saturation, blend));
    const tint = `hsl(${hue.toFixed(1)}, ${(saturation * 100).toFixed(1)}%, ${(lights * 100).toFixed(1)}%)`;
    fills.set(fill, tint);
    return tint;
  };
}
