import { ArrowUp, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { useRef, useState } from 'react';
import type { MobileInputState } from '../three/BlockverseCanvas';

interface MobileControlsProps {
  mobileInputRef: React.MutableRefObject<MobileInputState>;
  visible: boolean;
}

export function MobileControls({ mobileInputRef, visible }: MobileControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [runOn, setRunOn] = useState(false);
  const [blockOn, setBlockOn] = useState(false);

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    mobileInputRef.current.moveX = dx / maxR;
    mobileInputRef.current.moveZ = dy / maxR;
  };

  const resetStick = () => {
    setKnobOffset({ x: 0, y: 0 });
    mobileInputRef.current.moveX = 0;
    mobileInputRef.current.moveZ = 0;
  };

  return (
    <div
      data-touch-controls="true"
      className="fixed inset-x-0 bottom-5 z-20 pointer-events-none flex items-end justify-between px-4 sm:px-6"
    >
      {/* Left Framed Virtual Touch Joystick */}
      <div
        ref={padRef}
        role="application"
        aria-label="Movement Joystick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="bv-cyan-frame pointer-events-auto relative w-28 h-28 md:w-32 md:h-32 rounded-full flex items-center justify-center touch-none"
      >
        <div
          className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-amber-400 border-2 border-slate-950 shadow-md"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right Framed Combat + Shield + Sprint + Jump Cluster */}
      <div className="pointer-events-auto flex items-end gap-2.5 md:gap-3">
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !runOn;
              setRunOn(next);
              mobileInputRef.current.runActive = next;
            }}
            aria-label="Toggle Sprint"
            className={`bv-btn-3d bv-forged-btn w-12 h-12 md:w-14 md:h-14 rounded-2xl border-2 font-bold flex items-center justify-center cursor-pointer ${
              runOn
                ? 'bg-cyan-400 border-white text-slate-950'
                : 'bg-slate-900/95 border-cyan-500/50 text-cyan-200'
            }`}
          >
            <Zap className="w-5 h-5" />
          </button>

          <button
            type="button"
            onPointerDown={() => {
              setBlockOn(true);
              mobileInputRef.current.blockActive = true;
            }}
            onPointerUp={() => {
              setBlockOn(false);
              mobileInputRef.current.blockActive = false;
            }}
            onPointerCancel={() => {
              setBlockOn(false);
              mobileInputRef.current.blockActive = false;
            }}
            aria-label="Shield Block"
            className={`bv-btn-3d bv-forged-btn w-12 h-12 md:w-14 md:h-14 rounded-2xl border-2 font-bold flex items-center justify-center cursor-pointer ${
              blockOn
                ? 'bg-cyan-400 border-white text-slate-950'
                : 'bg-slate-900/95 border-sky-400/65 text-sky-300'
            }`}
          >
            <Shield className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onPointerDown={() => {
              mobileInputRef.current.abilityQueued = true;
            }}
            aria-label="Weapon Ability"
            className="bv-btn-3d bv-btn-animated bv-forged-btn w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-amber-400 active:bg-amber-300 border-2 border-amber-200 text-slate-950 font-bold flex items-center justify-center cursor-pointer"
          >
            <Sparkles className="w-5 h-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => {
              mobileInputRef.current.attackQueued = true;
              mobileInputRef.current.attackHeld = true;
            }}
            onPointerUp={() => {
              mobileInputRef.current.attackHeld = false;
            }}
            onPointerCancel={() => {
              mobileInputRef.current.attackHeld = false;
            }}
            aria-label="Attack or Shoot"
            className="bv-btn-3d bv-btn-animated bv-forged-btn w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-rose-600 active:bg-rose-500 border-2 border-rose-300/70 text-white font-bold flex items-center justify-center cursor-pointer"
          >
            <Swords className="w-6 h-6" />
          </button>
        </div>

        <button
          type="button"
          onPointerDown={() => {
            mobileInputRef.current.jumpQueued = true;
          }}
          aria-label="Jump"
          className="bv-btn-3d bv-btn-animated bv-forged-btn w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-emerald-500 active:bg-emerald-400 border-2 border-emerald-200 text-slate-950 font-display font-extrabold flex items-center justify-center cursor-pointer"
        >
          <ArrowUp className="w-7 h-7 stroke-[3]" />
        </button>
      </div>
    </div>
  );
}
