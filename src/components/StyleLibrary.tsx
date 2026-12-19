import { Check, Copy, Palette, ArrowUpRight } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { THEME_PRESETS, type ThemePreset, type ChartFrameVariant, type HeaderFrameVariant, type DecorationVariant, type EmptyVariant } from '../lib/types';
import { getMatchingThemePreset, getThemeTokens } from '../lib/theme';
import { COMPONENT_REGISTRY, isSectionHeading } from '../lib/registry';
import { DvChartFrame } from '../lib/components/ChartFrames';
import { exampleTsx, type ChartChoice } from '../lib/chartExamples';
import { FrameOptions, frameOptions, ExampleOptions } from './FrameOptions';
import { FrameSampleChart } from './FrameSampleChart';
import { DvHeaderFrame } from '../lib/components/HeaderFrames';
import { DvEmptyIcon } from '../lib/components/EmptyIcons';
import { DvLoading } from '../lib/components/Loaders';
import { DvDecoration } from '../lib/components/Decorations';

const TOKEN_NAMES = {
  '--dv-accent': '主强调色', '--dv-secondary': '辅助色', '--dv-surface': '容器底色',
  '--dv-text': '主要文字', '--dv-muted': '次要文字', '--dv-border': '分隔描边',
};

const palettes = [null, ...THEME_PRESETS.slice(-2), ...THEME_PRESETS.slice(0, -2)];
const originalSample = (id: string) => COMPONENT_REGISTRY.find(item => item.id === id)!.defaultConfig;
const headerOptions = COMPONENT_REGISTRY.filter(item => item.category === 'header-frame');
const sectionOptions = COMPONENT_REGISTRY.filter(isSectionHeading);
const emptyOptions = COMPONENT_REGISTRY.filter(item => item.category === 'empty');
const ring = originalSample('load-segmented-ring');
const rail = originalSample('load-stripe-rail');
const iconSize = 116;

// Keep the preview and copied code on the same config. For a named or custom
// palette the provider supplies the colors, including future theme switches.
function sampleConfig(defaults: Record<string, unknown>, original: boolean) {
  if (original) return defaults;
  const { primaryColor, secondaryColor, backgroundColor, ...rest } = defaults;
  return rest;
}

export function StyleLibrary({ activeTheme, isOriginalPalette, onApply, onCatalog }: {
  activeTheme: ThemePreset;
  isOriginalPalette: boolean;
  onApply: (theme: ThemePreset | null) => void;
  onCatalog: () => void;
}) {
  const [headerId, setHeaderId] = useState('header-aurora-crown');
  const [sectionId, setSectionId] = useState('deco-section-prism');
  const [chart,setChart] = useState<ChartChoice>('auto');
  const [frameId, setFrameId] = useState('frame-crystal-wings');
  const [emptyId, setEmptyId] = useState('empty-no-data');
  const header = headerOptions.find(item => item.id === headerId)!;
  const section = sectionOptions.find(item => item.id === sectionId)!;
  const frame = frameOptions.find(item => item.id === frameId)!;
  const empty = emptyOptions.find(item => item.id === emptyId)!;
  const [format, setFormat] = useState<'css' | 'json' | 'react'>('css');
  const [feedback, setFeedback] = useState<{ code: string; message: string }>();
  const tokens = getThemeTokens(activeTheme);
  const headerConfig = sampleConfig(header.defaultConfig, isOriginalPalette);
  const sectionConfig = sampleConfig(section.defaultConfig, isOriginalPalette);
  const frameConfig = sampleConfig(frame.defaultConfig, isOriginalPalette);
  const sampleTheme = isOriginalPalette ? {} : activeTheme;
  const preset = getMatchingThemePreset(activeTheme);
  const customTheme = !isOriginalPalette && !preset ? activeTheme : undefined;
  const choices = customTheme ? [customTheme, ...palettes] : palettes;
  const selectedId = isOriginalPalette ? 'original' : preset?.id ?? 'custom';
  const themeProp = isOriginalPalette ? '{null}' : customTheme ? '{theme}' : JSON.stringify(activeTheme.id);
  const themeDeclaration = customTheme ? `const theme = ${JSON.stringify(customTheme, null, 2)};\n\n` : '';
  const snippets = {
    css: [':root {', ...Object.entries(tokens).map(([key, value]) => `  ${key}: ${value};`), '}'].join('\n'),
    json: JSON.stringify(tokens, null, 2),
    react: `import { DvThemeProvider, DvHeaderFrame, DvDecoration, DvChartFrame, ${chart==='none'?'':'DvDataChart, '}DvEmptyIcon } from '@aether-dv/ui';

${themeDeclaration}const headerConfig = ${JSON.stringify(headerConfig, null, 2)};
const sectionConfig = ${JSON.stringify(sectionConfig, null, 2)};
const frameConfig = ${JSON.stringify(frameConfig, null, 2)} as const;

export function Dashboard() {
  return (
    <DvThemeProvider theme=${themeProp}>
      <DvHeaderFrame variant="${header.variant}" config={headerConfig} />
      <DvDecoration variant="${section.variant}" config={sectionConfig} />
      <DvChartFrame variant="${frame.variant}" config={frameConfig} style={{ height: 230 }}>
        ${exampleTsx(frame.variant, chart, 'frameConfig')}
      </DvChartFrame>
      <DvEmptyIcon variant="${empty.variant}" config={{ size: ${iconSize} }} />
    </DvThemeProvider>
  );
}`,
  };
  const code = snippets[format];
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setFeedback({ code, message: format === 'react' ? 'React 调用已复制' : '主题变量已复制' });
    } catch { setFeedback({ code, message: '可选中下方代码手动复制' }); }
  }
  return <main className="library-page style-page">
    <div className="page-title"><Palette size={24}/><h1>视觉样式库</h1></div>
    <p className="page-description">点选色板，即可同步切换代码组件与沙盘的配色。</p>
    <div className="section-title"><span className="title-mark"/><h2>主题色板</h2><span className="result-count">{choices.length}</span></div>
    <div className="palette-list" role="group" aria-label="主题色板">{choices.map(theme => {
      const id = theme === customTheme ? 'custom' : theme?.id ?? 'original';
      const current = id === selectedId;
      return <button type="button" aria-pressed={current} className={`palette-choice ${current ? 'selected' : ''}`} key={id} onClick={() => onApply(theme)}>
        <span className={`swatch-strip ${theme ? '' : 'original-palette-strip'}`} aria-hidden="true">
          {theme && [theme.primaryColor, theme.secondaryColor, theme.backgroundColor].map((color, index) => <i key={index} style={{ background: color }}/>)}
        </span>
        <strong>{id === 'custom' ? '自定义配色' : theme?.cnName ?? '组件原色'}{current && <Check size={14} aria-hidden="true"/>}</strong>
        <small>{theme?.name ?? '各款默认配色'}</small>
      </button>;
    })}</div>
    <div className="style-sample" style={tokens as CSSProperties}>
      <header><div><h2>{isOriginalPalette ? '组件原色' : preset?.cnName ?? '自定义配色'}</h2><p>{isOriginalPalette ? '每款组件使用自己的默认配色。' : customTheme ? '使用当前配置的主色、辅助色和底色。' : activeTheme.accentDesc}</p></div></header>
      <div className="style-selectors">
        <label>大标题<select value={headerId} onChange={e => setHeaderId(e.target.value)}>
          {headerOptions.map(item => <option key={item.id} value={item.id}>{item.cnName}</option>)}
        </select></label>
        <label>小标题<select value={sectionId} onChange={e => setSectionId(e.target.value)}>
          {sectionOptions.map(item => <option key={item.id} value={item.id}>{item.cnName}</option>)}
        </select></label>
        <label>图表容器<select value={frameId} onChange={e => setFrameId(e.target.value)}><FrameOptions/></select></label>
        <label>图表内容<select value={chart} onChange={e=>setChart(e.target.value as ChartChoice)}>
          <option value="auto">推荐图表</option><ExampleOptions/>
        </select></label>
        <label>空状态<select value={emptyId} onChange={e => setEmptyId(e.target.value)}>
          {emptyOptions.map(item => <option key={item.id} value={item.id}>{item.cnName}</option>)}
        </select></label>
      </div>
      <div className="style-examples">
        <div className="style-title-sample">
          <DvHeaderFrame variant={header.variant as HeaderFrameVariant} config={headerConfig}/>
        </div>
        <DvChartFrame className="style-frame-sample" variant={frame.variant as ChartFrameVariant} config={frameConfig} style={{height: 230}}>
          <FrameSampleChart variant={frame.variant} chart={chart} config={frameConfig} />
        </DvChartFrame>
        <div className="style-section-sample"><DvDecoration variant={section.variant as DecorationVariant} config={sectionConfig}/></div>
        <DvEmptyIcon variant={empty.variant as EmptyVariant} config={{ size: iconSize }}/>

        <DvLoading variant="segmented-ring" config={{ ...ring, ...sampleTheme, size: 92, showText: false }}/>
        <DvLoading variant="stripe-rail" config={{ ...rail, ...sampleTheme, size: 96, showText: false }}/>
      </div>
    </div>
    <div className="section-toolbar"><div className="section-title"><span className="title-mark"/><h2>{isOriginalPalette ? '工作区基础变量' : '样式变量'}</h2></div><button className="text-button" onClick={onCatalog}>查看组件 <ArrowUpRight size={14}/></button></div>
    <div className="token-cards">{(Object.keys(tokens) as Array<keyof typeof tokens>).map(key => <div className="token-card" key={key}><i style={{background:tokens[key]}}/><div><strong>{TOKEN_NAMES[key]}</strong><code>{key}</code></div><span>{tokens[key]}</span></div>)}</div>
    <div className="token-code"><header><div>{(['css', 'json', 'react'] as const).map(tab => <button key={tab} aria-pressed={format === tab} onClick={() => setFormat(tab)}>{tab === 'react' ? 'React' : tab.toUpperCase()}</button>)}</div><button className="text-button" onClick={copy}><Copy size={13}/> {format === 'react' ? '复制调用' : '复制变量'}</button></header><pre tabIndex={0}>{code}</pre></div>
    <div aria-live="polite" className="style-feedback">{feedback?.code === code && feedback.message}</div>
  </main>;
}
