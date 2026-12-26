"use client";

import { useEffect, useRef } from "react";

export default function MouseGradient() {
  const rootRef = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 50, y: 50 });
  const current = useRef({ x: 50, y: 50 });
  const rAF = useRef<number | null>(null);

  const c1 = "#114ec1";
  const c2 = "#8645a1";
  const c3 = "#cd408f";
  const smooth = 0.12;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    root.style.setProperty("--c1", c1);
    root.style.setProperty("--c2", c2);
    root.style.setProperty("--c3", c3);

    const onPointerMove = (e: MouseEvent) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      target.current.x = (e.clientX / w) * 100;
      target.current.y = (e.clientY / h) * 100;
    };

    const onTouchMove = (e: TouchEvent) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (e.touches.length === 0) return;
      target.current.x = (e.touches[0].clientX / w) * 100;
      target.current.y = (e.touches[0].clientY / h) * 100;
    };

    const onMouseLeave = () => {
      target.current = { x: 50, y: 50 };
    };

    window.addEventListener("mousemove", onPointerMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("mouseleave", onMouseLeave);

    const loop = () => {
      current.current.x += (target.current.x - current.current.x) * smooth;
      current.current.y += (target.current.y - current.current.y) * smooth;

      root.style.setProperty("--gx", current.current.x + "%");
      root.style.setProperty("--gy", current.current.y + "%");

      rAF.current = requestAnimationFrame(loop);
    };

    rAF.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("mousemove", onPointerMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("mouseleave", onMouseLeave);
      if (rAF.current !== null) {
        cancelAnimationFrame(rAF.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={rootRef}
      className="fixed w-screen min-h-screen -z-10 pointer-events-none"
      style={{
        background:
          "radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), var(--c1) 0%, var(--c2) 40%, var(--c3) 100%)",
        transition: "background 300ms linear",
      }}
    >
      <div
        className="absolute w-screen min-h-screen"
        style={{
          mixBlendMode: "soft-light",
          background:
            "radial-gradient(circle at 20% 30%, rgba(255,255,255,0.05), transparent 20%), radial-gradient(circle at 80% 70%, rgba(0,0,0,0.05), transparent 25%)",
          animation: "slowShift 10s infinite linear",
        }}
      />
    </div>
  );
}
