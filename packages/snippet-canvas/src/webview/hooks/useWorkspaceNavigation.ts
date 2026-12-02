import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  type WheelEvent as ReactWheelEvent,
} from "react";
const clamp = (v: number) => Math.min(2, Math.max(0.1, v));
export function useWorkspaceNavigation(
  stageRef: RefObject<HTMLElement>,
  zoom: number,
  onZoom: (v: number) => void,
  onFit: () => void,
) {
  const space = useRef(false),
    point = useRef({ x: 0, y: 0, left: 0, top: 0 }),
    [panning, setPanning] = useState(false);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
        if (
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLSelectElement
        )
          return;
        if (e.code === "Space") {
          space.current = true;
          e.preventDefault();
        }
        if (e.key === "+" || e.key === "=") onZoom(clamp(zoom + 0.1));
        if (e.key === "-") onZoom(clamp(zoom - 0.1));
        if (e.key === "0") onFit();
        if (e.key === "1") onZoom(1);
      },
      up = (e: KeyboardEvent) => {
        if (e.code === "Space") space.current = false;
      };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [zoom, onZoom, onFit]);
  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
      const stage = stageRef.current;
      if (!stage || (e.button !== 1 && !space.current)) return;
      e.preventDefault();
      stage.setPointerCapture(e.pointerId);
      point.current = {
        x: e.clientX,
        y: e.clientY,
        left: stage.scrollLeft,
        top: stage.scrollTop,
      };
      setPanning(true);
    },
    onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
      const stage = stageRef.current;
      if (!stage || !panning) return;
      stage.scrollLeft = point.current.left - (e.clientX - point.current.x);
      stage.scrollTop = point.current.top - (e.clientY - point.current.y);
    },
    stop = (e: ReactPointerEvent<HTMLElement>) => {
      if (stageRef.current?.hasPointerCapture(e.pointerId))
        stageRef.current.releasePointerCapture(e.pointerId);
      setPanning(false);
    },
    onWheel = (e: ReactWheelEvent<HTMLElement>) => {
      if (!e.ctrlKey && !e.metaKey) return;
      const stage = stageRef.current;
      if (!stage) return;
      e.preventDefault();
      const rect = stage.getBoundingClientRect(),
        x = e.clientX - rect.left,
        y = e.clientY - rect.top,
        next = clamp(zoom * (e.deltaY < 0 ? 1.1 : 0.9)),
        contentX = (stage.scrollLeft + x) / zoom,
        contentY = (stage.scrollTop + y) / zoom;
      onZoom(next);
      requestAnimationFrame(() =>
        stage.scrollTo({ left: contentX * next - x, top: contentY * next - y }),
      );
    };
  return {
    panning,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: stop,
      onPointerCancel: stop,
      onWheel,
    },
  };
}
