/** OrbitControls owns pointer capture. Observe a primary tap without claiming
 * the gesture, moving the camera, or converting pan / pinch into a selection. */
export function watchTaps(canvas: HTMLCanvasElement, onTap: (u: number, v: number) => void) {
  let start: { id: number; x: number; y: number; tolerance: number; time: number } | undefined;
  const controller = new AbortController();
  const options = { capture: true, passive: true, signal: controller.signal };
  function cancel() {
    start = undefined;
  }
  function moved(event: PointerEvent) {
    if (!start || start.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > start.tolerance) cancel();
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (start || !e.isPrimary || e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey)
        return cancel();
      start = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        tolerance: e.pointerType === 'touch' ? 8 : 4,
        time: e.timeStamp,
      };
    },
    options,
  );
  canvas.addEventListener('pointermove', moved, options);
  canvas.addEventListener(
    'pointerup',
    (e) => {
      moved(e);
      if (!start || start.id !== e.pointerId) return;
      const duration = e.timeStamp - start.time;
      cancel();
      if (duration > 650 || e.button !== 0) return;
      const bounds = canvas.getBoundingClientRect();
      if (bounds.width && bounds.height)
        onTap((e.clientX - bounds.left) / bounds.width, (bounds.bottom - e.clientY) / bounds.height);
    },
    options,
  );
  for (const name of ['pointercancel', 'lostpointercapture', 'wheel', 'contextmenu']) {
    canvas.addEventListener(name, cancel, options);
  }
  return { cancel, dispose: () => controller.abort() };
}
