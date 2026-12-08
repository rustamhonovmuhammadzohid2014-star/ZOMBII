import { KeyRound, LockOpen, ShieldAlert, X } from 'lucide-react';
import { useState } from 'react';
import type { SecretInteractKind } from '../game/physics';

interface SecretCodeModalProps {
  kind: SecretInteractKind;
  onCancel: () => void;
  onSubmitCode: (code: string) => { ok: boolean; error?: string };
}

export function SecretCodeModal({
  kind,
  onCancel,
  onSubmitCode,
}: SecretCodeModalProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const copyMap: Record<SecretInteractKind, { title: string; subtitle: string }> = {
    hatchery_roof: {
      title: 'Tuxumxona Tomi · Kod Kiriting',
      subtitle: 'Pushti tuxumli uy tomiga chiqish uchun Creator kodini kiriting.',
    },
    shop_roof: {
      title: 'Do‘kon Tomi · Kod Kiriting',
      subtitle: 'Blockshop binosi tomiga chiqish uchun Creator kodini kiriting.',
    },
    timber_lodge_roof: {
      title: 'O‘rmon Minora Tomi · Kod Kiriting',
      subtitle: 'Emerald Timberlands yashirin minora tomiga chiqish uchun kodni kiriting.',
    },
    citadel_shrine_top: {
      title: 'Qal’a Cho‘qqisi · Kod Kiriting',
      subtitle: 'Crystal Citadel muqaddas cho‘qqisiga chiqish uchun kodni kiriting.',
    },
    pink_border: {
      title: 'Chegaradan O‘tish · Kod Kiriting',
      subtitle: 'Pushti chegaradan o‘tish uchun Creator kodini kiriting (zombilar o‘ta olmaydi).',
    },
  };
  const { title, subtitle } = copyMap[kind];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onSubmitCode(code);
    if (!res.ok) {
      setError(res.error ?? 'Kod noto‘g‘ri!');
    } else {
      setError(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-40 bg-slate-950/82 flex items-center justify-center p-4"
    >
      <div className="bv-hell-frame rounded-2xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-slate-700/80 pb-3">
          <div className="flex items-center gap-3">
            <div className="bv-slot-frame w-11 h-11 rounded-xl border-pink-400/60 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5 text-pink-300" />
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-pink-300">
                [E] MAXSUS KIRISH
              </p>
              <h2 className="font-display text-lg font-extrabold text-white">
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close Passcode Dialog"
            className="bv-btn-3d bv-forged-btn rounded-xl bg-slate-900 hover:bg-slate-800 p-2 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">{subtitle}</p>

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-3.5 select-none">
          <label className="block space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Maxfiy Kod (Saqlanmaydi · Nusxalanmaydi)
            </span>
            <input
              type="text"
              name="bv_zone_passcode_nocache"
              autoComplete="off"
              data-lpignore="true"
              data-form-type="other"
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              inputMode="numeric"
              autoFocus
              draggable={false}
              data-secret-code-input="true"
              placeholder="Kodni kiriting..."
              value={code}
              onCopy={(e) => e.preventDefault()}
              onCut={(e) => e.preventDefault()}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              onChange={(e) => {
                setCode(e.target.value);
                if (error) setError(null);
              }}
              className="bv-secret-input w-full rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-pink-400 focus:outline-none px-4 py-3 text-white font-mono-num font-bold text-base tracking-widest"
            />
          </label>

          {error && (
            <p
              className="text-xs font-bold text-rose-400 flex items-center gap-1.5"
              role="alert"
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="bv-forged-btn flex-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold text-xs py-3 cursor-pointer"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              data-secret-code-submit="true"
              className="bv-btn-3d bv-btn-animated bv-forged-btn flex-1 rounded-xl bg-pink-500 hover:bg-pink-400 text-slate-950 font-display font-extrabold text-sm py-3 flex items-center justify-center gap-1.5 cursor-pointer border-pink-200"
            >
              <LockOpen className="w-4 h-4" />
              <span>Tasdiqlash</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
