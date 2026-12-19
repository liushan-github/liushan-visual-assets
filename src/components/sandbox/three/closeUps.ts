import type { XYZ } from './model';

// Outdoor cameras dolly towards a world-space subject. Scene-specific lenses
// use the same orbit input units as dragging, panning and turning the wheel.
type Shot = { eye: XYZ; target: XYZ } | { yaw: number; pitch: number; zoom: number; pan?: XYZ };

function city(yaw: number, elevation: number, x: number, z: number, distance: number, h: number): Shot {
  const run = distance * Math.cos(elevation);
  return {
    eye: [x + run * Math.sin(yaw), h + distance * Math.sin(elevation), z + run * Math.cos(yaw)],
    target: [x, h, z],
  };
}

export const closeUps: Record<string, Shot[]> = {
  'smart-city': [
    city(-1.12, 0.39, 1.68, 4.1, 16, 0.4),
    city(0.08, 0.24, 4.2, 1, 11, 1.24),
    city(0.22, 0.78, 3.3, 5.1, 14, 1.06),
  ],
  'smart-park': [
    { eye: [-46.5, 6, 103], target: [-42.8, 3.1, 38] },
    { eye: [-121, 38, 311], target: [-145, 9, 255] },
    { eye: [-33, 47, 113], target: [-55, 24, 50] },
  ],
  'smart-energy': [
    { eye: [11.7, 5.3, 24.2], target: [8.9, 3.23, 20.1] },
    { eye: [41.6, 6.42, 8], target: [30.63, 2.27, 1.79] },
    { eye: [-1.4, 7.6, 3.9], target: [-5.56, 4.69, 6.69] },
  ],
  'aerospace-ops': [
    { yaw: 0.04, pitch: -0.01, zoom: 2.48, pan: [38, -7, 0] },
    { yaw: 0.182, pitch: -0.023, zoom: 7.6 },
    { yaw: 0.11, pitch: 0.135, zoom: 6.6, pan: [18, -0.4, 0] },
  ],
  'ai-compute': [
    { yaw: -0.491, pitch: -0.047, zoom: 3.14 },
    { yaw: -1.23, pitch: 0.011, zoom: 4.73 },
    { yaw: 0.888, pitch: -0.14, zoom: 2.68 },
  ],
  'cyber-sec': [
    { yaw: -0.35, pitch: -0.08, zoom: 5.7, pan: [-27, 0, -136] },
    { yaw: 0.51, pitch: -0.04, zoom: 7.64, pan: [52, 0, -67] },
    { yaw: -0.64, pitch: -0.26, zoom: 5.56, pan: [256, 0, -52] },
  ],
};

export function closestRange(id: string) {
  if (id === 'smart-park') return 0.054;
  if (id === 'smart-city') return 0.037;
  if (id === 'smart-energy') return 0.041;
  return 0.19;
}
