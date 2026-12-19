import type { ComponentMeta } from '../lib/types';
import { ADVANCED_HEADERS } from '../lib/components/AdvancedHeaders';
import { ADVANCED_SECTIONS } from '../lib/components/AdvancedSections';
import { isShowcaseLoader } from '../lib/components/ShowcaseStates';
import { getFrameSpec } from '../lib/components/frames/catalog';
import { getAnalytics } from '../lib/components/dataCharts/analytics';
import { ornamentSpec } from '../lib/components/ornaments/catalog';
import { downloadOrnament } from '../lib/components/ornaments/download';

export function vectorLabel({variant}:ComponentMeta) {
  if (ornamentSpec(variant) || isShowcaseLoader(variant)) return '下载 SVG';
  if (getFrameSpec(variant)) return '下载边框底图 SVG';
  if (getAnalytics(variant)) return '下载图表 SVG';
  if (ADVANCED_HEADERS.some(h=>h.variant===variant) || ADVANCED_SECTIONS.some(h=>h.variant===variant)) return '下载无字底图 SVG';
  return null;
}

// Headings keep text in HTML for live editing and accessibility. Export just
// the vector artwork at the editor's layout size, independent of canvas zoom.
export function downloadVector(container:Element|null, meta:ComponentMeta) {
  if (ornamentSpec(meta.variant)) return downloadOrnament(container);
  const chart=!!getAnalytics(meta.variant);
  const loader = isShowcaseLoader(meta.variant);
  const selector = loader ? 'svg[data-showcase-loader]' : chart ? '.dv-analytical > svg' : getFrameSpec(meta.variant)
    ? 'svg[data-frame-art]' : '[data-header-variant], [data-section-style] > svg';
  const svg=container?.querySelector<SVGSVGElement>(selector);
  if (!svg) return;
  const clone=svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('width',String(svg.clientWidth||meta.defaultSize.width));
  clone.setAttribute('height',String(svg.clientHeight||meta.defaultSize.height));
  for(const key of ['aria-hidden','aria-label','role','tabindex','class']) clone.removeAttribute(key);
  if(chart) clone.setAttribute('font-family',getComputedStyle(svg).fontFamily);
  for (const element of clone.querySelectorAll<SVGElement>('[style], [class], [data-index]')) {
    element.removeAttribute('class');
    element.removeAttribute('data-index');
    if(!loader) {
      element.style.removeProperty('animation');
      element.style.removeProperty('animation-delay');
    }
    if (!element.style.length) element.removeAttribute('style');
  }
  const data=new XMLSerializer().serializeToString(clone);
  const file=new Blob([data], {type:'image/svg+xml;charset=utf-8'});
  const link=document.createElement('a');
  link.download=meta.variant+(chart||loader?'':'-art')+'.svg';
  link.href=URL.createObjectURL(file);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),1500);
}
