import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, CircleAlert, Copy, Download, FileUp, X } from 'lucide-react';
import { parseRecipe, recipeLimit, type SkillRecipe } from '../../lib/skills/recipe';

export function download(file: string, data: Blob | string) {
  const blob =
    typeof data === 'string'
      ? new Blob([data], {
          type: file.endsWith('.json') ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8',
        })
      : data;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function CopyButton({ text, label = '复制' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  const [manual, setManual] = useState(false);
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(timer);
  }, [done]);
  return (
    <>
      <button
        className="sk-btn sk-quiet"
        type="button"
        aria-label={label}
        title={label}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setDone(true);
          } catch {
            setManual(true);
          }
        }}
      >
        {done ? <Check /> : <Copy />}
        {done ? '已复制' : label}
      </button>
      {manual && (
        <Modal title="请选择并复制以下内容" close={() => setManual(false)}>
          <textarea readOnly ref={(node) => node?.select()} value={text} aria-label="复制内容" />
        </Modal>
      )}
    </>
  );
}

export function DownloadButton({
  name,
  contents,
  children,
}: {
  name: string;
  contents: string;
  children: ReactNode;
}) {
  return (
    <button className="sk-btn" onClick={() => download(name, contents)}>
      <Download />
      {children}
    </button>
  );
}

export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dlg = ref.current!;
    dlg.showModal();
    return () => dlg.close();
  }, []);
  return (
    <dialog ref={ref} className={'sk-modal' + (wide ? ' wide' : '')} aria-label={title} onCancel={close}>
      <header>
        <strong>{title}</strong>
        <button className="sk-square" onClick={close} aria-label="关闭">
          <X />
        </button>
      </header>
      {children}
    </dialog>
  );
}

export function Importer({ close, apply }: { close: () => void; apply: (data: SkillRecipe) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [raw, setRaw] = useState('');
  const [error, setError] = useState('');
  async function read(file?: File) {
    if (!file) return;
    setRaw('');
    if (file.size > recipeLimit) {
      setError('配方不能超过 64 KB。');
      return;
    }
    try {
      const value = await file.text();
      setRaw(value);
      parseRecipe(value);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取失败，请重新选择文件。');
    }
  }
  return (
    <Modal title="导入配方" close={close}>
      <p>选择或粘贴 recipe.json。只读取技能 ID 与需求文本，使用当前版本重新生成。</p>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          void read(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <button
        className="sk-drop"
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void read(e.dataTransfer.files[0]);
        }}
      >
        <FileUp />
        选择文件或拖放到这里 <small>JSON · 64 KB 以内</small>
      </button>
      <textarea
        spellCheck={false}
        aria-label="配方 JSON"
        value={raw}
        onChange={(e) => {
          setRaw(e.target.value);
          setError('');
        }}
        placeholder={
          '{\n  "schemaVersion": "1.0",\n  "skillId": "aether-data-chart",\n  "prompt": "/dv-chart 进度仪表 83%"\n}'
        }
      />
      {error && (
        <p className="sk-error" role="alert">
          <CircleAlert />
          {error}
        </p>
      )}
      <footer>
        <button className="sk-btn" onClick={close}>
          取消
        </button>
        <button
          className="sk-btn sk-main"
          disabled={!raw.trim()}
          onClick={() => {
            try {
              apply(parseRecipe(raw));
            } catch (e) {
              setError(e instanceof Error ? e.message : '导入失败');
            }
          }}
        >
          导入并运行
        </button>
      </footer>
    </Modal>
  );
}
