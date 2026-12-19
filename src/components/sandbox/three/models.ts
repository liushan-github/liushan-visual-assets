import { buildCity } from './city';
import { buildEnergy } from './energy';
import { buildPark } from './park';
import { buildCompute } from './compute';
import { buildNetwork } from './network';
import { buildSpace } from './space';
import type { Model } from './model';

export const factories: Record<string, () => Model> = {
  'smart-city': buildCity,
  'smart-energy': buildEnergy,
  'smart-park': buildPark,
  'aerospace-ops': buildSpace,
  'ai-compute': buildCompute,
  'cyber-sec': buildNetwork,
};
