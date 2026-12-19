import { DvDataChart } from '../lib/components/DvDataChart';
import { frameExample, type ChartChoice } from '../lib/chartExamples';

export function FrameSampleChart({ variant, chart, config }: {
  variant: string;
  chart?: ChartChoice;
  config: Record<string, unknown>;
}) {
  const example = frameExample(variant, chart);
  if (!example) return null;
  return <div className="frame-sample-plot" data-example={example.type}>
    <DvDataChart variant={example.type} bars={example.bars} metrics={example.metrics}
      config={{...config, ...example.config}}/>
  </div>;
}
