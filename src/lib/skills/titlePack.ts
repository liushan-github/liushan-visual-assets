import { getPsdTitleStyle, getPsdTitleVector, type PsdTitleStyle } from '../psdTitles';
import runtime from '../../../scripts/skills/titles/runtime.txt?raw';
import declarations from '../../../scripts/skills/titles/index.d.ts?raw';

const utf8 = new TextEncoder();

// Export the same SVG data in both editions. A local viewer may have other
// files, so copy only the required properties and omit the original lettering.
function metadata({ id, category, name, width, height, role, textBox }: PsdTitleStyle) {
  return { id, category, name, width, height, role, textBox: textBox && { ...textBox, text: undefined } };
}

// Literal imports survive Vite's node_modules pre-bundle, where relative
// import.meta.url references would point at the optimizer cache instead.
function catalog(entries: PsdTitleStyle[]) {
  const vectors = entries.map(({ id }) => `  "${id}": () => import("./vectors/${id}.js")`);
  return `export const titleFormat = "code";
export const PSD_TITLE_STYLES = ${JSON.stringify(entries.map(metadata))};
const byId = new Map(PSD_TITLE_STYLES.map(style => [style.id, style]));
export const getPsdTitleStyle = id => byId.get(id);
export const getPsdTitleStyles = category => PSD_TITLE_STYLES.filter(style => style.category === category);
const vectors = {
${vectors.join(',\n')}
};
export async function getPsdTitleVector({ id }) { return (await vectors[id]()).default; }
`;
}

export async function addTitles(
  files: Record<string, Uint8Array>,
  ids: string[],
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  if (!ids.length) return;
  const entries = [...new Set(ids)].map((id) => {
    const entry = getPsdTitleStyle(id);
    if (!entry || !/^[a-z0-9-]+$/.test(id)) throw new Error(`未知标题款式 ${id}`);
    return entry;
  });
  files['titles/index.js'] = utf8.encode(runtime);
  files['titles/index.d.ts'] = utf8.encode(declarations);
  files['titles/catalog.js'] = utf8.encode(catalog(entries));
  // Encode one style at a time. Large gradient surfaces stay out of consumer
  // JS syntax trees and are parsed only on first use of that particular style.
  let done = 0;
  for (const entry of entries) {
    const json = JSON.stringify(await getPsdTitleVector(entry));
    if (/data:image\/|<image\b|\.(?:png|webp|jpe?g|psd)\b/i.test(json)) {
      throw new Error(`标题 ${entry.id} 含有非矢量资源`);
    }
    files[`titles/vectors/${entry.id}.js`] = utf8.encode(
      `export default JSON.parse(${JSON.stringify(json)});\n`,
    );
    done++;
    onProgress?.(done, entries.length);
    if (done % 8 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
  }
}
