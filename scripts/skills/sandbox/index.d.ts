import type { CSSProperties, ForwardRefExoticComponent, ReactNode, RefAttributes } from 'react';
import type { ThemePreset } from '../index.js';

export type SandboxSceneId = __SCENE_IDS__;
export type SandboxMode = 'physical' | 'hologram';
export const SANDBOX_SCENES: readonly { id: SandboxSceneId; name: string; accent: string }[];

export interface DvSandboxHandle {
  /** A multiplier above 1 zooms in. */
  zoom(factor: number): void;
  /** Angles in radians. */
  rotate(yaw: number, pitch: number): void;
  /** Cycle through the three close-up cameras in physical mode. */
  closeUp(): void;
  reset(top?: boolean): void;
}

export interface DvSandboxProps {
  /** Defaults to the first scene in this export. */
  scene?: SandboxSceneId;
  /** Initial mode. Changing this prop updates the viewport. */
  mode?: SandboxMode;
  /** Inherit DvThemeProvider by default, or pass null for original colors. */
  theme?: string | Pick<ThemePreset, 'primaryColor' | 'secondaryColor' | 'backgroundColor'> | null;
  controls?: boolean;
  autoRotate?: boolean;
  /** A world-space hit on the city, plant, compute cluster or campus hologram. */
  onInspect?: (hit: { scene: SandboxSceneId; point: [number, number, number] }) => void;
  onModeChange?: (mode: SandboxMode) => void;
  onError?: (error: Error) => void;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export const DvSandbox: ForwardRefExoticComponent<DvSandboxProps & RefAttributes<DvSandboxHandle>>;
