// Every ornament is self-contained: preserve local gradients, motion styles
// and SVG text, but let the exported width and height define its natural size.
export function downloadOrnament(container: Element | null) {
  const svg = container?.querySelector<SVGSVGElement>('svg[data-ornament]');
  if (!svg) return;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.removeAttribute('style');
  const source = new XMLSerializer().serializeToString(clone);
  const link = document.createElement('a');
  const url = URL.createObjectURL(new Blob([source],{type:'image/svg+xml;charset=utf-8'}));
  link.href=url;
  link.download=svg.dataset.ornament+'.svg';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 1500);
}
