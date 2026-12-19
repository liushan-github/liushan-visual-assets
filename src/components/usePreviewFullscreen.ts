import { useLayoutEffect, useRef, type RefObject } from 'react';

type WebKitDocument = Document & {
  webkitFullscreenElement?: Element;
  webkitExitFullscreen?: () => void;
};
type WebKitElement = HTMLElement & { webkitRequestFullscreen?: () => void };

// Keep the preview mounted while it moves to the browser's top layer. In
// particular, moving a live canvas through a React portal would reset its camera.
export function usePreviewFullscreen<T extends HTMLElement>(
  active: boolean, onExit: () => void, returnFocus: RefObject<HTMLElement | null>,
) {
  const ref = useRef<T>(null);
  const close = useRef(onExit);
  useLayoutEffect(() => { close.current = onExit; });

  useLayoutEffect(() => {
    const panel = ref.current;
    if (!active || !panel) return;
    const doc: WebKitDocument = document;
    const element = () => doc.fullscreenElement ?? doc.webkitFullscreenElement;
    let disposed = false;
    let native = false;
    let popover = false;

    async function release() {
      if (element() !== panel) return;
      if (doc.exitFullscreen) await doc.exitFullscreen().catch(() => {});
      else doc.webkitExitFullscreen?.();
    }

    function fullscreenChanged() {
      if (element() === panel) native = true;
      else if (native) close.current();
    }

    function stageKeys(event: KeyboardEvent) {
      if (!panel || event.defaultPrevented || (CSS.supports('selector(:modal)') && panel.querySelector('dialog:modal'))) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        close.current();
      } else if (event.key === 'Tab') {
        const controls = Array.from(panel.querySelectorAll<HTMLElement>(
          'button:enabled,select:enabled,input:enabled,[tabindex="0"]',
        )).filter(node => !node.closest('[inert]') && node.tabIndex >= 0 && node.getClientRects().length);
        const first = controls[0], last = controls[controls.length - 1];
        if (!panel.contains(doc.activeElement) || doc.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }
    }

    function fallback() {
      if (disposed || !panel || panel.closest('dialog[open]') || !panel.showPopover || popover) return;
      // Manual popovers escape clipping and transforms in embedded workspaces.
      // Older WebViews use the fixed, viewport-sized CSS layout alone.
      panel.popover = 'manual';
      try {
        panel.showPopover();
        popover = true;
      } catch {
        panel.removeAttribute('popover');
      }
    }

    doc.addEventListener('fullscreenchange', fullscreenChanged);
    doc.addEventListener('webkitfullscreenchange', fullscreenChanged);
    window.addEventListener('keydown', stageKeys);
    try {
      const request = panel.requestFullscreen ?? (panel as WebKitElement).webkitRequestFullscreen;
      if (!request || element()) fallback();
      else {
        Promise.resolve(request.call(panel, { navigationUI: 'hide' })).then(() => {
          if (disposed) release();
          else fullscreenChanged();
        }, fallback);
      }
    } catch {
      fallback();
    }

    return () => {
      disposed = true;
      doc.removeEventListener('fullscreenchange', fullscreenChanged);
      doc.removeEventListener('webkitfullscreenchange', fullscreenChanged);
      window.removeEventListener('keydown', stageKeys);
      if (popover) {
        if (panel.matches(':popover-open')) panel.hidePopover();
        panel.removeAttribute('popover');
      }
      // Until the fullscreen transition completes, the trigger is inert.
      void release().then(() => returnFocus.current?.focus({ preventScroll: true }));
    };
  }, [active, returnFocus]);
  return ref;
}
