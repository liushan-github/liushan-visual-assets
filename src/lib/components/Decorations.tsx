import type React from 'react';
import { Ornament } from './ornaments/Ornament';
import { ornamentSpec } from './ornaments/catalog';
import { DecorationConfig, DecorationVariant } from '../types';
import { resolveThemedConfig, useDvTheme } from '../DvThemeProvider';
import { SectionTitle } from './TitleRails';
import { ADVANCED_SECTIONS, AdvancedSection } from './AdvancedSections';

export const DEFAULT_DECORATION_CONFIG: DecorationConfig = {
  primaryColor: '#00F0FF',
  secondaryColor: '#3B82F6',
  animated: true,
  animationSpeed: 1,
  glowIntensity: 60,
  text: 'CORE TELEMETRY',
  subtext: 'SYS.04 // ACTIVE',
  strokeWidth: 1.5,
  count: 14,
  reverse: false,
  scale: 1,
};

export interface DvDecorationProps {
  variant?: DecorationVariant;
  config?: Partial<DecorationConfig>;
  className?: string;
  children?: React.ReactNode;
}

export const DvDecoration: React.FC<DvDecorationProps> = ({
  variant = 'title-wing',
  config,
  className = '',
  children,
}) => {
  const section = ADVANCED_SECTIONS.find(item => item.variant === variant);
  const art = ornamentSpec(variant);
  const defaults = art ? {...DEFAULT_DECORATION_CONFIG, strokeWidth:1, showText:true, ...art.config}
    : { ...DEFAULT_DECORATION_CONFIG, ...section?.config };
  const cfg = resolveThemedConfig(defaults, config, useDvTheme());
  if (art) return <Ornament variant={art.variant} config={cfg} className={className}>{children}</Ornament>;
  if (section) return <AdvancedSection variant={section.variant} config={cfg} className={className}>{children}</AdvancedSection>;
  if (variant === 'section-rail' || variant === 'section-tab')
    return <SectionTitle {...cfg} variant={variant} title={children ?? cfg.text} subtitle={cfg.subtext} className={className}/>;
  return null;
};
