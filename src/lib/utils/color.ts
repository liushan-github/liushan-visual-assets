export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  let r = 0;
  let g = 240;
  let b = 255;

  if (clean.length === 3) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (clean.length >= 6) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  }

  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(0, 240, 255, ${alpha})`;
  }

  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function getGlowFilter(color: string, intensity: number): string {
  if (intensity <= 0) return 'none';
  const ratio = Math.max(0, Math.min(1, intensity / 100));
  const blur1 = (4 * ratio).toFixed(1);
  const blur2 = (12 * ratio).toFixed(1);
  return `drop-shadow(0 0 ${blur1}px ${hexToRgba(color, 0.7 * ratio)}) drop-shadow(0 0 ${blur2}px ${hexToRgba(color, 0.35 * ratio)})`;
}

export function dur(baseSeconds: number, speed: number): string {
  const safeSpeed = Math.max(0.2, Math.min(4, speed || 1));
  return `${(baseSeconds / safeSpeed).toFixed(2)}s`;
}
