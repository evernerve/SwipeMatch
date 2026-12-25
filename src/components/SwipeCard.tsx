import { forwardRef, ReactNode, useImperativeHandle, useRef } from 'react';
import { animated, to, useSpring } from '@react-spring/web';

export type SwipeDirection = 'left' | 'right';
export interface SwipeCardHandle {
  swipe: (direction: SwipeDirection) => void;
}

interface SwipeCardProps {
  /** 0 is the top card, 1 the one behind it. Negative once it has been thrown. */
  depth: number;
  onSwipe: (direction: SwipeDirection) => void;
  children: ReactNode;
}

const DISTANCE = 96; // px that count as a decision
const SPEED = 0.55; // px/ms that count as a flick

const SwipeCard = forwardRef<SwipeCardHandle, SwipeCardProps>(({ depth, onSwipe, children }, ref) => {
  const drag = useRef<{ x: number; y: number; moving: boolean; lastX: number; lastTime: number; speed: number } | null>(null);
  const gone = useRef(false);
  const [{ x, y }, api] = useSpring(() => ({ x: 0, y: 0 }));
  const level = Math.max(depth, 0);
  const { behind } = useSpring({ behind: level, config: { tension: 260, friction: 24 } });

  const leave = (direction: SwipeDirection, speed = 0) => {
    if (gone.current) return;
    gone.current = true;
    const sign = direction === 'right' ? 1 : -1;
    api.start({
      x: sign * (window.innerWidth / 2 + 420),
      y: y.get() + 40,
      config: { tension: 120, friction: 26, velocity: sign * Math.max(Math.abs(speed), 1.6), clamp: true },
    });
    onSwipe(direction);
  };

  useImperativeHandle(ref, () => ({ swipe: leave }));

  const onPointerDown = (e: React.PointerEvent) => {
    if (depth !== 0 || !e.isPrimary) return;
    drag.current = { x: e.clientX, y: e.clientY, moving: false, lastX: e.clientX, lastTime: e.timeStamp, speed: 0 };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || gone.current) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moving) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
      d.moving = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const elapsed = e.timeStamp - d.lastTime;
    if (elapsed > 0) d.speed = (e.clientX - d.lastX) / elapsed;
    d.lastX = e.clientX;
    d.lastTime = e.timeStamp;
    api.start({ x: dx, y: dy * 0.4, immediate: true });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moving || gone.current) return;
    const dx = e.clientX - d.x;
    const flicked = Math.abs(d.speed) > SPEED && Math.sign(d.speed) === Math.sign(dx);
    if (Math.abs(dx) > DISTANCE || flicked) leave(dx > 0 ? 'right' : 'left', d.speed);
    else api.start({ x: 0, y: 0, config: { tension: 420, friction: 28 } });
  };

  const onPointerCancel = () => {
    drag.current = null;
    if (!gone.current) api.start({ x: 0, y: 0 });
  };

  return (
    <animated.div
      className="absolute inset-0 origin-bottom"
      style={{
        touchAction: 'pan-y',
        pointerEvents: depth === 0 ? 'auto' : 'none',
        transform: to([x, y, behind], (x, y, b) => `translate3d(${x}px, ${y + b * 14}px, 0) rotate(${x / 22}deg) scale(${1 - b * 0.055})`),
        opacity: behind.to((b) => Math.min(1, 2.4 - b)),
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      {children}
      <animated.div
        className="pointer-events-none absolute left-5 top-5 -rotate-12 rounded-2xl bg-primary-500 px-4 py-1.5 text-2xl font-extrabold tracking-tight text-white shadow-lift"
        style={{ opacity: x.to((v) => Math.min(Math.max((v - 16) / 60, 0), 1)) }}
      >
        Like
      </animated.div>
      <animated.div
        className="pointer-events-none absolute right-5 top-5 rotate-12 rounded-2xl bg-ink px-4 py-1.5 text-2xl font-extrabold tracking-tight text-white shadow-lift"
        style={{ opacity: x.to((v) => Math.min(Math.max((-v - 16) / 60, 0), 1)) }}
      >
        Pass
      </animated.div>
    </animated.div>
  );
});

export default SwipeCard;
