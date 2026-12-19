// Shared by the browser's export tab and the local Skill packager. No writes,
// path aliases or host assets end up in the consumer's install.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, transform } from 'esbuild';
import postcss from 'postcss';
import { compile } from 'tailwindcss';
import ts from 'typescript';

const root = fileURLToPath(new URL('../../', import.meta.url));
const src = path.join(root, 'src');
const entry = path.join(src, 'lib/index.ts');
const resolve = createRequire(import.meta.url).resolve;
const read = (file) => readFileSync(file, 'utf8');
const forward = (name) => name.split(path.sep).join('/');
const packageJson = {
  name: '@aether-dv/ui',
  version: '1.0.0',
  private: true,
  type: 'module',
  main: './index.js',
  types: './index.d.ts',
  exports: {
    '.': { types: './index.d.ts', import: './index.js' },
    './style.css': { types: './style.css.d.ts', default: './style.css' },
  },
  sideEffects: ['*.css'],
  peerDependencies: { react: '^18.0.0 || ^19.0.0', 'react-dom': '^18.0.0 || ^19.0.0' },
};

// Keep the public exports in sync with the app, except for the separate PSD
// catalogue and its Vite-only image loaders. JS and declarations use this entry.
function portableEntry() {
  const file = ts.createSourceFile(entry, read(entry), ts.ScriptTarget.Latest);
  const privateModules = new Set(['./psdTitles', './components/PsdTitles']);
  return file.statements
    .filter((node) => !ts.isExportDeclaration(node) || !privateModules.has(node.moduleSpecifier?.text))
    .map((node) => node.getText(file))
    .join('\n');
}

function declarations(source, files) {
  const outDir = path.join(root, '.virtual-aether-types');
  const options = {
    target: ts.ScriptTarget.ES2020,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    rootDir: src,
    outDir,
    types: [],
    strict: true,
    skipLibCheck: true,
    declaration: true,
    emitDeclarationOnly: true,
    noEmitOnError: true,
  };
  const host = ts.createCompilerHost(options);
  const load = host.readFile;
  host.readFile = (file) => (file === entry ? source : load(file));
  const program = ts.createProgram([entry], options, host);
  const output = program.emit(undefined, (file, contents) => {
    const local = forward(path.relative(outDir, file));
    if (local.startsWith('../')) throw new Error('Unexpected UI declaration outside source tree');
    files['types/' + local] = contents
      .replace(/^import ['"][^'"]+\.css['"];\s*/gm, '')
      .replace(/(from |import\()(['"])(\.\.?\/[^'"]+)\2/g, '$1$2$3.js$2');
  });
  if (output.emitSkipped) throw new Error(ts.formatDiagnostics(output.diagnostics, host));
  files['index.d.ts'] = "export * from './types/lib/index.js';\n";
  files['style.css.d.ts'] = 'export {};\n';
  return program;
}

// Add an attribute at build time only to native nodes with a class. This lets
// individual components work without an extra wrapper, custom JSX runtime,
// global Tailwind preflight, or leaking generic selectors into the host page.
function prepareMarkup(program) {
  const entries = new Map();
  const candidates = new Set();
  function collect(value) {
    for (const token of value.match(/[a-zA-Z0-9_./:\[\]-]+/g) ?? []) candidates.add(token);
  }
  for (const file of program.getSourceFiles()) {
    if (file.isDeclarationFile || !file.fileName.endsWith('.tsx')) continue;
    const tags = [];
    function visit(node) {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const attr = node.attributes.properties.find(
          (it) => ts.isJsxAttribute(it) && it.name.text === 'className',
        );
        if (attr) {
          collect(attr.getText(file));
          if (/^[a-z]/.test(node.tagName.getText(file))) tags.push(node.tagName.end);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(file);
    let text = file.text;
    for (const at of tags.reverse()) text = text.slice(0, at) + ' data-aether-el=""' + text.slice(at);
    entries.set(file.fileName, text);
  }
  // Support pre-existing workbench snippets inside a [data-aether-dv]
  // boundary. Current snippets use inline styles for their outer layout.
  collect('min-h-screen space-y-4 p-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3 h-[240px] h-[300px] w-full');
  return { entries, candidates };
}

async function stylesheet(candidates, components) {
  const scope = ':where([data-aether-el],[data-aether-dv],[data-aether-dv] *)';
  const theme = read(resolve('tailwindcss/theme.css'));
  const tw = await compile(theme + '\n@tailwind utilities;');
  const css = postcss.parse(tw.build([...candidates]));
  css.walkRules((rule) => {
    if (rule.selector.includes(':root')) rule.selector = scope;
    else if (rule.selector.startsWith('.')) rule.selector = scope + rule.selector;
    else if (rule.selector.startsWith('*')) rule.selector = scope;
  });
  const utilities = css
    .toString()
    .replaceAll('--tw-', '--aether-tw-')
    .replaceAll('@layer properties', '@layer aether-dv-properties');

  const base = postcss.parse(read(path.join(src, 'index.css')));
  const effects = base.nodes
    .filter(
      (node) =>
        (node.type === 'atrule' && node.name === 'keyframes' && node.params.startsWith('dv-')) ||
        (node.type === 'rule' && /^\.dv-(scanlines|anim-)/.test(node.selector)),
    )
    .join('\n');
  const local = `
    ${scope} { box-sizing: border-box; }
    :where([data-aether-el]:is(p,h1)) { font: inherit; margin: 0; }
    :where([data-aether-el]:is(button)) { font: inherit; }
    :where(svg[data-aether-el]) { display: block; vertical-align: middle; }
    :where([data-aether-dv]) { font: 1rem/1.5 'Inter', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif; color: #e2e8f0; }
    ${scope}.font-display { font-family: 'Rajdhani', 'PingFang SC', 'Inter', sans-serif; }
  `;
  return (
    await transform([local, utilities, effects, components].join('\n'), {
      loader: 'css',
      minify: true,
      supported: { nesting: false },
      legalComments: 'none',
    })
  ).code;
}

function licenses() {
  return ['lucide-react', 'tailwindcss']
    .map((name) => {
      const dir = path.dirname(resolve(name + '/package.json'));
      return name + '\n\n' + read(path.join(dir, 'LICENSE'));
    })
    .join('\n\n');
}

export async function buildUiPackage() {
  const source = portableEntry();
  const files = { 'package.json': JSON.stringify(packageJson, null, 2) + '\n' };
  const { entries, candidates } = prepareMarkup(declarations(source, files));
  const bundle = await build({
    absWorkingDir: root,
    stdin: { contents: source, loader: 'ts', resolveDir: path.dirname(entry) },
    bundle: true,
    write: false,
    minify: true,
    jsx: 'automatic',
    format: 'esm',
    target: 'es2020',
    outfile: 'index.js',
    external: ['react', 'react-dom'],
    banner: { js: '"use client";' },
    legalComments: 'none',
    charset: 'utf8',
    plugins: [
      {
        name: 'scope-ui-utilities',
        setup(builder) {
          builder.onLoad({ filter: /\.tsx$/ }, ({ path }) => {
            const contents = entries.get(path);
            return contents === undefined ? undefined : { contents, loader: 'tsx' };
          });
        },
      },
    ],
  });
  const file = (ext) => bundle.outputFiles.find((item) => item.path.endsWith(ext)).text;
  files['index.js'] = file('.js');
  files['style.css'] = await stylesheet(candidates, file('.css'));
  files['THIRD-PARTY-NOTICES.txt'] = licenses();
  return files;
}
