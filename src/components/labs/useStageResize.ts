import { useEffect, type RefObject } from "react";

/**
 * Astro islands can mount after the initial layout pass, and R3F may measure
 * a zero-size parent on the first frame. Once the stage has a real size, ask
 * the renderer to recompute its frustum.
 */
export function useStageResize(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const stage = ref.current;
    if (!stage) return;

    let done = false;
    const trigger = () => {
      if (done || stage.clientWidth === 0 || stage.clientHeight === 0) return;
      done = true;
      window.requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
    };

    const observer = new ResizeObserver(trigger);
    observer.observe(stage);
    trigger();
    return () => observer.disconnect();
  }, [ref]);
}
