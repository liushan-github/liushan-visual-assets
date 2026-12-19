import { DvDataChart } from '../lib/components/DvDataChart';
import type { DataChartVariant } from '../lib/types';
import { DvChartFrame } from '../lib/components/ChartFrames';
import { DvDecoration } from '../lib/components/Decorations';
import { DvEmptyState } from '../lib/components/EmptyStates';
import { DvHeaderFrame } from '../lib/components/HeaderFrames';
import { DvLoading } from '../lib/components/Loaders';
import type { ChartFrameVariant, ComponentMeta, DecorationVariant, EmptyVariant, HeaderFrameVariant, LoadingVariant } from '../lib/types';
import type { SampleChartType } from './SampleCharts';
import { FrameSampleChart } from './FrameSampleChart';

interface PreviewProps {
  meta: ComponentMeta;
  config: Record<string, unknown>;
  thumbnail?: boolean;
  width?: number;
  height?: number;
  chart?: SampleChartType | 'none';
  onAction?: () => void;
}

export function ComponentPreview({ meta, config, thumbnail = false, width = 540, height = 300, chart, onAction }: PreviewProps) {
  const cfg = thumbnail ? { ...config, showTime: false } : config;
  switch (meta.category) {
    case 'data-chart':
      return <DvDataChart variant={meta.variant as DataChartVariant} config={cfg}
        style={{width:thumbnail?'100%':width, height:thumbnail?'100%':height,maxWidth:'100%'}}/>;
    case 'chart-frame':
      return <DvChartFrame variant={meta.variant as ChartFrameVariant} config={thumbnail ? {
          ...cfg, padding: 15, ...(chart === 'none' && {showHeader: false, loading: false, empty: false}),
        } : cfg}
        style={{ width: thumbnail ? '100%' : width, height: thumbnail ? 206 : height, maxWidth: '100%' }}>
        <FrameSampleChart chart={chart} config={cfg} variant={meta.variant}/>
      </DvChartFrame>;
    case 'header-frame':
      return <div className={thumbnail ? 'thumb-header' : 'full-header'}><DvHeaderFrame variant={meta.variant as HeaderFrameVariant} config={cfg}/></div>;
    case 'decoration':
      return <div className={thumbnail ? 'thumb-deco' : 'full-deco'}><DvDecoration variant={meta.variant as DecorationVariant} config={cfg}/></div>;
    case 'empty':
      return <div style={{ width: thumbnail ? '100%' : width, height: thumbnail ? 150 : height, maxWidth: '100%' }}><DvEmptyState variant={meta.variant as EmptyVariant} config={thumbnail ? {...cfg, compact: true, size: 146, showAction: false} : cfg} onAction={onAction}/></div>;
    case 'loading':
      return <DvLoading variant={meta.variant as LoadingVariant} config={cfg}/>;
  }
}
