// Values are mapped to a normalized SVG viewport. HTML overlays use the
// same coordinates as percentages, so focus rings stay round at any ratio.
export function seriesGeometry(values: readonly number[], columns: boolean) {
  let low = values[0];
  let high = values[0];
  for (const value of values) {
    low = Math.min(value, low);
    high = Math.max(value, high);
  }
  if (columns) {
    low = Math.min(0, low);
    high = Math.max(0, high);
    if (low === high) high = 1;
  } else {
    const padding = (high - low || Math.abs(high) || 1) * .25;
    low = low >= 0 ? Math.max(0, low - padding) : low - padding;
    high += padding * .35;
  }

  // Use round scale limits without altering the samples shown by the cursor.
  const unit = 10 ** Math.floor(Math.log10((high - low) / 4));
  if (unit > 0) {
    low = Math.floor(low / unit) * unit;
    high = Math.ceil(high / unit) * unit;
  }
  const scale = (value: number) => (high - value) / (high - low) * 100;
  const points = values.map((value, i) => ({
    x: columns ? (i + .5) / values.length * 100 : values.length === 1 ? 50 : i / (values.length - 1) * 100,
    y: scale(value),
    value,
  }));
  const baseline = scale(Math.min(high, Math.max(low, 0)));
  return { points, baseline, low, high };
}

// Cubic Hermite segments with a horizontal tangent at each local extremum.
// No overshoot between samples, including flat runs and isolated spikes.
export function curve(points: readonly {x: number; y: number}[]) {
  if (points.length === 1) return `M0,${points[0].y}H100`;
  const slopes = points.map(({y}, i) => {
    if (!i) return points[1].y - y;
    if (i === points.length - 1) return y - points[i - 1].y;
    const a = y - points[i - 1].y;
    const b = points[i + 1].y - y;
    return a * b > 0 ? 2 * a * b / (a + b) : 0;
  });
  let d = `M0,${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const {x, y} = points[i];
    const prev = points[i-1];
    const handle = (x - prev.x) / 3;
    d += ` C${prev.x + handle},${prev.y + slopes[i-1]/3} ${x - handle},${y - slopes[i]/3} ${x},${y}`;
  }
  return d;
}

export function polar(radius: number, degrees: number) {
  const a = degrees * Math.PI / 180;
  return {x: radius * Math.cos(a), y: radius * Math.sin(a)};
}

export function dialArc(radius: number, fraction: number) {
  const start = polar(radius, 140);
  const sweep = fraction * 260;
  const end = polar(radius, 140 + sweep);
  return `M${start.x},${start.y} A${radius} ${radius} 0 ${sweep > 180 ? 1 : 0} 1 ${end.x},${end.y}`;
}
