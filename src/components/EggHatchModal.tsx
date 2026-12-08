import { Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { RARITY_STYLES } from '../game/catalog';
import type { EggDefinition, PetDefinition } from '../game/types';

interface EggHatchModalProps {
  egg: EggDefinition;
  pet: PetDefinition;
  onClose: () => void;
}

export function EggHatchModal({ egg, pet, onClose }: EggHatchModalProps) {
  const [stage, setStage] = useState<'shaking' | 'revealed'>('shaking');
  const rarityStyle = RARITY_STYLES[pet.rarity];

  useEffect(() => {
    const timer = window.setTimeout(() => setStage('revealed'), 950);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pet Hatching Result"
      className="fixed inset-0 z-40 bg-slate-950/75 flex items-center justify-center p-4"
    >
      <div className="bv-cyan-frame rounded-3xl p-7 max-w-sm w-full text-center space-y-5">
        {stage === 'shaking' ? (
          <>
            <div className="bv-slot-frame rounded-2xl mx-auto w-28 h-32 flex items-center justify-center animate-bounce">
              <svg viewBox="0 0 100 120" className="w-24 h-28">
                <ellipse
                  cx="50"
                  cy="65"
                  rx="36"
                  ry="45"
                  fill={egg.shellColor}
                  stroke="#0f172a"
                  strokeWidth="5"
                />
                <circle cx="38" cy="52" r="7" fill={egg.spotColor} />
                <circle cx="62" cy="74" r="9" fill={egg.spotColor} />
                <circle cx="48" cy="88" r="5" fill={egg.spotColor} />
              </svg>
            </div>
            <h2 className="font-display text-2xl font-extrabold text-white">
              Hatching {egg.name}...
            </h2>
            <p className="text-sm text-slate-300">
              Your new companion is breaking out!
            </p>
          </>
        ) : (
          <>
            <div
              className="bv-slot-frame mx-auto w-24 h-24 rounded-2xl flex items-center justify-center border-2"
              style={{
                backgroundColor: rarityStyle.bg,
                borderColor: rarityStyle.border,
              }}
            >
              <Sparkles className="w-11 h-11" style={{ color: rarityStyle.color }} />
            </div>

            <div className="space-y-1">
              <div
                className="text-xs font-bold tracking-wider uppercase"
                style={{ color: rarityStyle.color }}
              >
                {pet.rarity} Pet Unlocked
              </div>
              <h2 className="font-display text-3xl font-extrabold text-white">
                {pet.name}
              </h2>
              <p className="text-sm text-slate-300">{pet.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm bv-forged-card rounded-xl p-3">
              <div>
                <div className="text-[11px] text-slate-400">Coin Bonus</div>
                <div className="font-mono-num font-bold text-yellow-300 tabular-nums">
                  +{Math.round(pet.coinMultiplier * 100)}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">XP Bonus</div>
                <div className="font-mono-num font-bold text-sky-300 tabular-nums">
                  +{Math.round(pet.xpMultiplier * 100)}%
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="bv-btn-3d bv-btn-animated bv-forged-btn w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold py-3 text-base cursor-pointer border-emerald-200"
            >
              Awesome!
            </button>
          </>
        )}
      </div>
    </div>
  );
}
