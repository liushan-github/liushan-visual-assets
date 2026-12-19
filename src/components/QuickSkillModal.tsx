import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Sparkles, Terminal, X } from 'lucide-react';
import {
  AGENT_SKILLS,
  SkillExecutionResult,
  executeAgentSkill,
} from '../lib/skills/skillsEngine';
import { ThemePreset } from '../lib/types';

interface QuickSkillModalProps {
  open: boolean;
  activeTheme: ThemePreset;
  onClose: () => void;
  onExecuteAndApply: (result: SkillExecutionResult, target: 'sandbox' | 'workbench') => void;
}

const QUICK_COMMANDS = [
  '/dv-screen 生成「智慧园区运营中心」，使用园区青碧主题、晶蓝折翼标题栏和导轨数据面板',
  '为「智慧新能源风光储调度中心」生成量子翡翠风大屏，使用棱镜头部栏与蜂巢Loading',
  '生成星舰琥珀色「深空航天卫星测控大厅」，穹顶弧轨顶栏 + 光学准星容器',
  '搭建战术赤红「全域网络安全态势应急舱」，双层舰桥顶栏 + 反应堆Loading',
  '切换为脉冲紫晶主题「万卡AI智算集群调度」，极简精密仪表顶栏 + 量子棱柱Loading',
  '为「智慧城市运行监测」配置数据源离线的空数据容器，并提供重试操作',
];

export const QuickSkillModal: React.FC<QuickSkillModalProps> = ({
  open,
  activeTheme,
  onClose,
  onExecuteAndApply,
}) => {
  const [input, setInput] = useState('');

  const field = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
    return () => { if (element?.open) element.close(); };
  }, [open]);
  if (!open) return null;

  const run = (text: string, target: 'sandbox' | 'workbench' = 'sandbox') => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const res = executeAgentSkill(trimmed);
    onExecuteAndApply(res, target);
    setInput('');
    onClose();
  };

  return (
    <dialog ref={dialog} aria-label="快捷指令" className="quick-dialog"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-sm border bg-[#070C16] shadow-2xl"
        style={{
          borderColor: `${activeTheme.primaryColor}55`,
          boxShadow: `0 0 40px ${activeTheme.primaryColor}22`,
        }}
      >
        <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3">
          <Terminal className="h-4 w-4 shrink-0" style={{ color: activeTheme.primaryColor }} />
          <input
            ref={field} aria-label="Skill 指令"
            autoFocus
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault();
                run(input, e.metaKey || e.ctrlKey ? 'workbench' : 'sandbox');
              }
            }}
            placeholder="输入指令或选择下方示例"
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 outline-none"
          />
          <button
            onClick={onClose}
            aria-label="关闭快捷指令"
            className="cursor-pointer rounded-xs p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-4">
          {/* Skill Triggers */}
          <div>
            <div className="mb-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase">
              可用 Agent Skills
            </div>
            <div className="flex flex-wrap gap-1.5">
              {AGENT_SKILLS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => { setInput(`${s.triggers[0]} ${s.samplePrompts[0]}`); field.current?.focus(); }}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xs border border-slate-800 bg-[#04070D] px-2.5 py-1 text-[11px] text-slate-300 transition-colors hover:border-slate-600 hover:text-white"
                >
                  <span className="font-mono text-[10px]" style={{ color: activeTheme.primaryColor }}>
                    {s.triggers[0]}
                  </span>
                  <span>{s.cnName}</span>
                </button>
              ))}
            </div>
          </div>

          {/* One-click presets */}
          <div>
            <div className="mb-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase">
              一键执行示例
            </div>
            <div className="space-y-1.5">
              {QUICK_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  onClick={() => run(cmd, 'sandbox')}
                  className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xs border border-slate-800/80 bg-[#04070D]/80 px-3 py-2 text-left text-xs text-slate-300 transition-all hover:border-slate-600 hover:bg-slate-900 hover:text-white"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: activeTheme.primaryColor }} />
                    <span>{cmd}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                </button>
              ))}
            </div>
          </div>

          <div className="quick-run flex flex-wrap items-center justify-end gap-2 border-t border-slate-800/80 pt-3">
            <button disabled={!input.trim()} type="button" title="⌘ / Ctrl + Enter"
              onClick={() => run(input,'workbench')} className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800">
              在编辑器打开
            </button>
            <button
              disabled={!input.trim()}
              onClick={() => run(input, 'sandbox')}
              className="flex cursor-pointer items-center gap-1.5 rounded-xs px-3.5 py-1.5 text-xs font-semibold text-slate-950"
              style={{ backgroundColor: activeTheme.primaryColor }}
            >
              <span>应用到沙盘</span><kbd>↵</kbd>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
};
