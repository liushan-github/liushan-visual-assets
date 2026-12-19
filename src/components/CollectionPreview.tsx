import { Check, Copy, Download } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import { useDvTheme } from '../lib/DvThemeProvider';
import { DvChartFrame } from '../lib/components/ChartFrames';
import { DvDataChart } from '../lib/components/DvDataChart';
import { DvDecoration } from '../lib/components/Decorations';
import { DvHeaderFrame } from '../lib/components/HeaderFrames';
import { ornamentBox, type OrnamentVariant } from '../lib/components/ornaments/catalog';
import type { DesignCollection as Family } from '../lib/showcaseCollections';
import { DvRingLoader } from '../lib/components/ReferenceMotion';
import { DvEmptyState } from '../lib/components/EmptyStates';
import type { ChartFrameVariant, DecorationVariant } from '../lib/types';
import { hexToRgba } from '../lib/utils/color';
import './collection-preview.css';

const states = { ready:'数据图表', loading:'加载中', empty:'空状态' };
type Stage = keyof typeof states;

// Keep all layout styles in the TSX export, including the narrow-screen wrap.
function composition(family: Family, paused: boolean, theme: ReturnType<typeof useDvTheme>) {
  const { primaryColor, secondaryColor } = theme ?? family;
  const config = { animated: !paused, ...(theme && { primaryColor, secondaryColor, backgroundColor: theme.backgroundColor }) };
  const box = ornamentBox(family.art as OrnamentVariant);
  const grid = hexToRgba(primaryColor, .032);
  const wash = hexToRgba(secondaryColor, .14);
  const layout = {
    stage: {
      padding: '8px clamp(10px, 2%, 24px) 18px', overflow: 'hidden',
      background: `radial-gradient(ellipse at 50% 0%, ${wash}, transparent 68%), linear-gradient(${grid} 1px, transparent 1px) center / 28px 28px, linear-gradient(90deg, ${grid} 1px, transparent 1px) center / 28px 28px, ${theme?.backgroundColor ?? '#030913'}`,
    },
    row: { display: 'flex', flexWrap: 'wrap', gap: 16, margin: '12px auto 0', maxWidth: 1280 },
    frame: { minWidth: 0, flex: '1.14 1 316px', height: 246 },
    right: { minWidth: 0, flex: '1 1 280px', display: 'flex', flexDirection: 'column' },
    field: {
      display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', placeItems: 'center',
      flex: 1, minHeight: 136, padding: '6px 0',
      background: `radial-gradient(ellipse closest-side, ${wash}, transparent)`,
      borderBottom: '1px solid ' + hexToRgba(primaryColor, .16),
    },
    art: { width: '100%', maxWidth: Math.min(box.width, Math.floor(174 * box.width / box.height)) },
  } satisfies Record<string, CSSProperties>;
  const statusDemo = 'loading' in family;
  const chart = `<DvDataChart variant="${family.chart}" config={config} />`;
  const content = statusDemo ? `{status === 'loading'
            ? <DvRingLoader variant="${family.loading}" config={config} style={{margin:'auto'}} />
            : status === 'empty'
            ? <DvEmptyState variant="${family.empty}" config={{...config, size:144}} />
            : ${chart}}` : chart;
  const code = `import { DvHeaderFrame, DvChartFrame, DvDataChart, DvDecoration${statusDemo ? ', DvRingLoader, DvEmptyState' : ''} } from '@aether-dv/ui';

const config = ${JSON.stringify(config, null, 2)};
const layout = ${JSON.stringify(layout, null, 2)} as const;

export function NeonDashboard(${statusDemo ? "{status='ready'}: {status?: 'ready' | 'loading' | 'empty'}" : ''}) {
  return (
    <div style={layout.stage}>
      <DvHeaderFrame variant="${family.header}" config={config} />
      <div style={layout.row}>
        <DvChartFrame variant="${family.frame}" config={config} style={layout.frame}>
          ${content}
        </DvChartFrame>
        <div style={layout.right}>
          <DvDecoration variant="${family.section}" config={config} />
          <div style={layout.field}>
            <div style={layout.art}>
              <DvDecoration variant="${family.art}" config={config} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
`;
  return { layout, config, code, primaryColor, secondaryColor };
}

export function CollectionPreview({ family, paused }: { family: Family; paused: boolean }) {
  const { layout, config, code, primaryColor, secondaryColor } = composition(family, paused, useDvTheme());
  const [stage, setStage] = useState<Stage>('ready');
  const [feedback, setFeedback] = useState<{ code: string; copied: boolean }>();
  const current = feedback?.code === code ? feedback : undefined;
  useEffect(() => {
    if (!feedback?.copied) return;
    const id = window.setTimeout(() => setFeedback(undefined), 1800);
    return () => window.clearTimeout(id);
  }, [feedback]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setFeedback({ code, copied: true });
    } catch {
      setFeedback({ code, copied: false });
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `aether-${family.id}.tsx`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <section className="collection-preview" aria-label={family.name + '套系预览'}>
    <div style={layout.stage} key={family.id}>
      <DvHeaderFrame variant={family.header} config={config} />
      <div style={layout.row}>
        <DvChartFrame variant={family.frame as ChartFrameVariant} config={config} style={layout.frame}>
          {stage==='loading' && 'loading' in family
            ? <DvRingLoader variant={family.loading} config={config} style={{margin:'auto'}}/>
            : stage==='empty' && 'empty' in family
            ? <DvEmptyState variant={family.empty} config={{...config,size:144}}/>
            : <DvDataChart variant={family.chart} config={config}/>}
        </DvChartFrame>
        <div style={layout.right}>
          <DvDecoration variant={family.section as DecorationVariant} config={config} />
          <div style={layout.field}>
            <div style={layout.art}>
              <DvDecoration variant={family.art as DecorationVariant} config={config} />
            </div>
          </div>
        </div>
      </div>
    </div>
    <div className="collection-actions">
      <strong><i style={{ background: `linear-gradient(115deg, ${primaryColor} 48%, ${secondaryColor} 52%)` }} />{family.name}</strong>
      {'loading' in family && <div role="group" aria-label="切换图表状态" className="collection-states">
        {(Object.keys(states) as Stage[]).map(key=>
          <button type="button" key={key} aria-pressed={stage===key} onClick={()=>setStage(key)}>{states[key]}</button>)}
      </div>}
      <button type="button" onClick={copy} aria-live="polite">
        {current?.copied ? <><Check size={14} />已复制</> : <><Copy size={14} />复制整套 TSX</>}
      </button>
      <button type="button" onClick={download}><Download size={14} />下载 TSX</button>
    </div>
    {current && !current.copied && <textarea readOnly aria-label="整套 TSX，手动复制" rows={5}
      value={code} autoFocus onFocus={e => e.currentTarget.select()} />}
  </section>;
}
