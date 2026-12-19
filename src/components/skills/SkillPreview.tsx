import { useLayoutEffect, useRef, useState } from 'react';
import { examplePanelData } from '../../lib/skills/panelData';
import { DvChartFrame } from '../../lib/components/ChartFrames';
import { DvDecoration } from '../../lib/components/Decorations';
import { DvHeaderFrame } from '../../lib/components/HeaderFrames';
import { DvDataChart } from '../../lib/components/DvDataChart';
import { sceneDecorationLabels, ornamentBox, ornamentSpec } from '../../lib/components/ornaments/catalog';
import { DvThemeProvider } from '../../lib/DvThemeProvider';
import { COMPONENT_REGISTRY } from '../../lib/registry';
import type { SkillExecutionResult } from '../../lib/skills/skillsEngine';
import { ComponentPreview } from '../ComponentPreview';

// The miniature keeps the same six modules and variants as the generated
// screen. Never compile or execute source supplied through a recipe.
function Screen({ result }: { result: SkillExecutionResult }) {
  const host = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const box = host.current!;
    const resize = () => setScale(box.clientWidth / 1220);
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    resize();
    return () => observer.disconnect();
  }, []);
  const { scenario: s, theme, targetConfigPatch: patch } = result;
  const colors = {
    primaryColor: theme.primaryColor,
    secondaryColor: theme.secondaryColor,
    backgroundColor: theme.backgroundColor,
    animationSpeed: s.animationSpeed,
    glowIntensity: Number(patch.glowIntensity),
  };
  const map = s.modules.findIndex((m) => m.chartType === 'radar-map');
  const art = ornamentSpec(s.decorationVariant);
  const box = art && ornamentBox(art.variant);
  const labels = sceneDecorationLabels(
    s.decorationVariant,
    s.modules[map]?.badge ?? s.name,
    Math.max(1, map + 1),
  );
  return (
    <div className="sk-screen" ref={host} style={{ background: theme.backgroundColor }}>
      <div style={{ transform: 'scale(' + scale + ')' }}>
        <DvHeaderFrame
          variant={s.headerVariant}
          config={{
            ...colors,
            title: s.headerTitle,
            subtitle: s.headerSubtitle,
            height: 80,
            titleSize: 24,
            leftText: s.leftText,
            rightText: s.rightText,
            statusText: s.statusText,
          }}
        />
        <div className="sk-screen-deco" style={{ color: theme.primaryColor }}>
          <div style={{ width: box ? Math.floor((64 * box.width) / box.height) : 396 }}>
            <DvDecoration variant={s.decorationVariant} config={{ ...colors, ...labels, scale: 1 }} />
          </div>
        </div>
        <div className="sk-panes">
          {s.modules.map((m) => (
            <DvChartFrame
              key={m.id}
              variant={m.frameVariant}
              headingHeight={50}
              style={{ minWidth: 0, height: 240 }}
              config={{
                ...colors,
                padding: 14,
                strokeWidth: 1,
                title: m.title,
                subtitle: m.subtitle,
                badge: m.badge,
                showScanline: Boolean(patch.showScanline),
                loadingVariant: s.loadingVariant,
              }}
            >
              <DvDataChart
                {...examplePanelData(s.id, m.chartType)}
                variant={m.chartType}
                config={{ ...colors, metricValue: m.metricValue, metricUnit: m.metricUnit, trend: m.trend }}
              />
            </DvChartFrame>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SkillPreview({ result }: { result: SkillExecutionResult }) {
  const target = COMPONENT_REGISTRY.find((m) => m.id === result.targetComponentId)!;
  return (
    <DvThemeProvider theme={null}>
      {result.outputKind === 'screen' ? (
        <Screen result={result} />
      ) : (
        <div
          className="sk-single"
          data-category={target.category}
          style={{ backgroundColor: result.theme.backgroundColor }}
        >
          <ComponentPreview
            meta={target}
            width={640}
            height={300}
            chart={result.exampleChart}
            config={{ ...target.defaultConfig, ...result.targetConfigPatch }}
          />
        </div>
      )}
    </DvThemeProvider>
  );
}
