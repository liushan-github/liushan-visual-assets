import type { Group, PerspectiveCamera, Vector3 } from 'three';

import type { SceneStyle, ScenePalette } from './optics';

export type XYZ = [number, number, number];
export interface LensPose {
  yaw: number;
  pitch: number;
  zoom: number;
  pan: XYZ;
  aspect: number;
  plan: boolean;
}

export interface Model {
  root: Group;
  camera: { eye: XYZ; target: XYZ; fov: number; aspect: number; orthographicHeight?: number };
  anchors: XYZ[];
  /** Hologram interaction in model space, on the same clock as update(). */
  inspection?: { tap(point: Vector3, time: number): void; clear(): void };
  physicalView?: {
    anchors: XYZ[];
    lens?: (pose: LensPose) => PerspectiveCamera;
    planet?: { center: XYZ; radius: number };
  };
  background: string;
  fog?: { color: string; near: number; far: number };
  /** Apply material and lighting changes in place, preserving camera and animation time. */
  setStyle?: (palette: ScenePalette | null, style: SceneStyle, invalidate?: () => void) => void;
  update?: (elapsed: number, delta: number) => void;
}
