import type { DashboardModuleSpec, DashboardScenario } from '../types';

type Preset = Omit<DashboardScenario, 'modules'> & {
  modules: Omit<DashboardModuleSpec, 'frameVariant'>[];
};

// Keep per-module metadata for consumers that render the modules separately.
// The dashboard is the only place a preset chooses its frame.
export function scenarioPreset(preset: Preset): DashboardScenario {
  return {
    ...preset,
    modules: preset.modules.map(module => ({ ...module, frameVariant: preset.defaultFrameVariant })),
  };
}
