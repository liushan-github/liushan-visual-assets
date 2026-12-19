import data from './land.json';

export const coastSource = { source: data.source, license: data.license };

// Longitude/latitude are kept in millidegrees. The antimeridian is split into
// separate closed rings to avoid edges spanning the whole security map.
type Point = [number, number];
export function coastlines(globe: boolean) {
  const outline = new Path2D();
  const rings: Point[][] = [];
  for (const values of data.rings) {
    if (!globe && values[1] < -60000) continue;
    const points: Point[] = [];
    for (let i = 0; i < values.length; i += 2) {
      const lon = values[i] * 0.001,
        lat = values[i + 1] * 0.001;
      // On the relief, the poles are stretched to fit the existing map frame.
      const x = 320 + lon * (globe ? 640 / 360 : 1.548);
      const y = globe ? 160 - (lat * 320) / 180 : 178 - 1.495 * lat - 0.000037 * lat * lat * lat;
      points.push([x, y]);
      if (!i) outline.moveTo(x, y);
      else outline.lineTo(x, y);
    }
    outline.closePath();
    rings.push(points);
  }
  return { outline, rings };
}
