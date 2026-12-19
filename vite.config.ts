import path from "path";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Share identical image data between the layer exports and title cutouts.
function reusePhotoshopCutouts(): Plugin {
  const photoshopDir = path.join(__dirname, 'Photoshop无字切图');
  const hierarchyDir = path.join(__dirname, 'Photoshop按层级切图');
  const matchingCutouts = new Map<string, string>();
  const checksum = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
  return {
    name: 'reuse-photoshop-cutouts',
    apply: 'build',
    enforce: 'pre',
    buildStart() {
      matchingCutouts.clear();
      if (!existsSync(photoshopDir)) return;
      const byChecksum = new Map<string, string>();
      for (const name of readdirSync(photoshopDir, { recursive: true, encoding: 'utf8' })) {
        const match = /__([^/]+)\.png$/.exec(name);
        if (!match) continue;
        const file = path.join(photoshopDir, name);
        byChecksum.set(checksum(file), file);
      }
      if (!existsSync(hierarchyDir)) return;
      for (const name of readdirSync(hierarchyDir, { recursive: true, encoding: 'utf8' })) {
        if (!name.endsWith('.png')) continue;
        const file = byChecksum.get(checksum(path.join(hierarchyDir, name)));
        if (file) matchingCutouts.set(name, file);
      }
    },
    resolveId(source) {
      const [filePath, query] = source.split('?', 2);
      const root = '/Photoshop按层级切图/';
      const start = filePath.indexOf(root);
      if (start >= 0) {
        const file = matchingCutouts.get(filePath.slice(start + root.length));
        if (file) return file + (query ? '?' + query : '');
      }
    },
  };
}

// Catalogs produced by the local design tools may still list source bitmaps.
// Never expose those paths to a browser running the SVG-only build.
function svgCatalogs(): Plugin {
  return {
    name: 'svg-title-catalogs',
    enforce: 'pre',
    load(id) {
      if (!/\/assets\/psd-titles\/[^/]+\/[^/]*catalog\.json$/.test(id)) return;
      return JSON.stringify(JSON.parse(readFileSync(id, 'utf8')), (key, value) =>
        key === 'image' || key === 'artwork' ? undefined : value);
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const web = mode === 'web';
  const localModule = path.resolve(__dirname, 'src/lib/localTitleAssets.private.ts');
  const hasLocalFiles = existsSync(localModule) && existsSync(path.join(__dirname, 'Photoshop无字切图'));
  const localCutouts = hasLocalFiles && (mode === 'local-assets' || (command === 'serve' && mode === 'development'));
  if (mode === 'local-assets' && !hasLocalFiles) throw new Error('缺少本机切图，请使用 npm run build 构建 SVG 版。');

  return {
    plugins: [localCutouts ? reusePhotoshopCutouts() : svgCatalogs(), react(), tailwindcss(), !web && viteSingleFile()],
    define: {
      'import.meta.env.VITE_LOCAL_CUTOUTS': JSON.stringify(String(localCutouts)),
    },
    base: web ? './' : '/',
    build: web ? {
      outDir: 'dist-web',
      sourcemap: false,
      reportCompressedSize: false,
      assetsInlineLimit: 8192,
    } : {},
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
        '@aether-dv/ui': path.resolve(__dirname, 'src/lib/index.ts'),
        ...(localCutouts && { './localTitleAssets': localModule }),
      },
    },
  };
});
