import { ArrowRight, FastForward, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface IntroStoryModalProps {
  onFinish: () => void;
}

const TOTAL_DURATION_SEC = 15.0;

interface ActMeta {
  index: number;
  startSec: number;
  endSec: number;
  chapter: string;
  caption: string;
}

const ACTS: ActMeta[] = [
  {
    index: 0,
    startSec: 0,
    endSec: 3.5,
    chapter: '01 · Sokin Tun',
    caption:
      'BLOCKVERSE shahrida oddiy aholi osoyishta tunni o‘tkazar, hech kim yaqinlashayotgan falokatdan xabarsiz edi...',
  },
  {
    index: 1,
    startSec: 3.5,
    endSec: 7.2,
    chapter: '02 · Samoviy Zahar',
    caption:
      'To‘satdan osmondan zaharli meteorit qulab, maydondagi bir fuqaroni qorong‘u virus bilan zaharladi!',
  },
  {
    index: 2,
    startSec: 7.2,
    endSec: 11.2,
    chapter: '03 · Zombi Epidemiyasi',
    caption:
      'Zaharlangan odam zombiga aylanib, atrofdagi boshqa aholini ham birin-ketin zombiga aylantira boshladi!',
  },
  {
    index: 3,
    startSec: 11.2,
    endSec: 15.0,
    chapter: '04 · Qahramon Qutqaruvi',
    caption:
      'Halokat avjiga chiqqan pallada maxsus qahramon yetib kelib aholini qutqardi. Endi navbat sizniki!',
  },
];

interface NoirActorOptions {
  x: number;
  y: number;
  scale: number;
  facing: 1 | -1;
  coatColor: string;
  trimColor: string;
  walkPhase: number;
  time: number;
  isZombie: boolean;
  isHero: boolean;
  alpha?: number;
  slashing?: boolean;
}

function drawTacticalSilhouette(
  ctx: CanvasRenderingContext2D,
  opts: NoirActorOptions,
) {
  const {
    x,
    y,
    scale,
    facing,
    coatColor,
    trimColor,
    walkPhase,
    time,
    isZombie,
    isHero,
    alpha = 1,
    slashing = false,
  } = opts;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  // Ground wet-asphalt reflection shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.beginPath();
  ctx.ellipse(0, 44, 18, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const stride = Math.sin(walkPhase) * 6.5;
  const bob = Math.abs(Math.cos(walkPhase)) * 1.6;
  ctx.translate(0, -bob);

  // Flowing heavy tactical coat / cloak for Hero
  if (isHero) {
    const waveA = Math.sin(time * 9.5) * 6;
    const waveB = Math.cos(time * 7.1) * 8;
    const cloakGrad = ctx.createLinearGradient(-46, -24, 0, 34);
    cloakGrad.addColorStop(0, '#7f1d1d');
    cloakGrad.addColorStop(0.6, '#450a0a');
    cloakGrad.addColorStop(1, '#111827');
    ctx.fillStyle = cloakGrad;
    ctx.strokeStyle = '#030712';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.quadraticCurveTo(-24, -14 + waveA * 0.4, -48, -12 + waveA);
    ctx.lineTo(-42, 24 + waveB * 0.5);
    ctx.quadraticCurveTo(-18, 30, -2, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Sharp proportioned legs & tactical boots
  const drawLeg = (hipX: number, swing: number) => {
    ctx.save();
    ctx.translate(hipX, 11);
    ctx.rotate(swing * 0.058);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-3.6, 0);
    ctx.lineTo(3.6, 0);
    ctx.lineTo(3.0, 29);
    ctx.lineTo(-3.2, 29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heavy boot
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.moveTo(-3.6, 22);
    ctx.lineTo(5.8, 22);
    ctx.lineTo(6.4, 31);
    ctx.lineTo(-3.8, 31);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawLeg(-4.5, stride);
  drawLeg(4.5, -stride);

  // Back arm
  ctx.save();
  ctx.translate(-8.5, -15);
  ctx.rotate(isZombie ? -1.1 + Math.sin(time * 6) * 0.1 : -stride * 0.045);
  ctx.fillStyle = isZombie ? '#1c241d' : coatColor;
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-3, 0);
  ctx.lineTo(3, 0);
  ctx.lineTo(2.4, 22);
  ctx.lineTo(-2.6, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Sharp angular torso / trench coat
  ctx.save();
  ctx.rotate(isZombie ? 0.22 : isHero ? -0.08 : 0);
  ctx.fillStyle = isZombie ? '#1b221c' : coatColor;
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-10.5, -20);
  ctx.lineTo(10.5, -20);
  ctx.lineTo(8.5, 16);
  ctx.lineTo(-9, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle metallic rim light along leading shoulder & lapel
  ctx.strokeStyle = isZombie ? '#991b1b' : trimColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(4, -20);
  ctx.lineTo(10.5, -20);
  ctx.lineTo(9, 6);
  ctx.stroke();

  // High collar for Hero
  if (isHero) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-9, -20);
    ctx.lineTo(-12, -28);
    ctx.lineTo(0, -22);
    ctx.lineTo(11, -28);
    ctx.lineTo(9, -20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Front arm + Steel Tactical Blade for Hero
  ctx.save();
  ctx.translate(8.5, -15);
  ctx.rotate(
    isZombie
      ? -1.28 + Math.sin(time * 7.5 + x) * 0.1
      : slashing
      ? 0.55 + Math.sin(time * 26) * 0.65
      : stride * 0.045,
  );
  ctx.fillStyle = isZombie ? '#252f25' : coatColor;
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-3, 0);
  ctx.lineTo(3, 0);
  ctx.lineTo(2.4, 22);
  ctx.lineTo(-2.6, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (isHero) {
    ctx.save();
    ctx.translate(1.5, 20);
    ctx.rotate(-1.08);
    // Guard & Grip
    ctx.fillStyle = '#475569';
    ctx.fillRect(-1.5, -6, 3, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-4.5, -7, 9, 2.2);
    // Razor Katana / Tactical Blade
    const bladeGrad = ctx.createLinearGradient(0, -56, 0, -6);
    bladeGrad.addColorStop(0, '#f8fafc');
    bladeGrad.addColorStop(0.5, '#7dd3fc');
    bladeGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = bladeGrad;
    ctx.beginPath();
    ctx.moveTo(-1.8, -7);
    ctx.lineTo(-1.4, -52);
    ctx.lineTo(2.4, -58);
    ctx.lineTo(1.8, -7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Realistic angular head silhouette (no chibi cheeks/oversized eyes)
  ctx.save();
  ctx.translate(isZombie ? 3.5 : 0, -31);
  ctx.rotate(isZombie ? 0.16 : 0);

  // Face / jaw profile
  ctx.fillStyle = isZombie ? '#3f4a3c' : '#94a3b8';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-7.5, -9);
  ctx.lineTo(7.5, -9);
  ctx.lineTo(8.2, 1.5);
  ctx.lineTo(4.2, 9.5);
  ctx.lineTo(-2.5, 10.5);
  ctx.lineTo(-7.8, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark upper shadow mask / visor mood
  ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
  ctx.beginPath();
  ctx.moveTo(-7.5, -9);
  ctx.lineTo(7.5, -9);
  ctx.lineTo(8, 0.5);
  ctx.lineTo(-7.5, 0.5);
  ctx.closePath();
  ctx.fill();

  // Sharp glowing visor / zombie eye slit (never cartoon ovals)
  if (isZombie) {
    ctx.fillStyle = '#ef4444';
    ctx.shadowColor = '#dc2626';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.moveTo(1.5, -2.5);
    ctx.lineTo(6.2, -3.5);
    ctx.lineTo(5.6, -1.3);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (isHero) {
    ctx.fillStyle = '#38bdf8';
    ctx.shadowColor = '#0ea5e9';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(1.0, -2.4);
    ctx.lineTo(6.8, -3.6);
    ctx.lineTo(6.0, -1.4);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Swept realistic dark hair / tactical hood
  ctx.fillStyle = isZombie ? '#111612' : '#090d14';
  ctx.beginPath();
  ctx.moveTo(-9, -2);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-3, -14.5);
  ctx.lineTo(6.5, -13);
  ctx.lineTo(10.5, -7);
  ctx.lineTo(7.5, -4);
  ctx.lineTo(2, -7);
  ctx.lineTo(-4, -3);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

export function IntroStoryModal({ onFinish }: IntroStoryModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onFinish();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onFinish]);

  useEffect(() => {
    setElapsed(0);
    setCompleted(false);
    const startTs = performance.now();
    let rafId = 0;

    const render = (now: number) => {
      const t = Math.max(0, Math.min(TOTAL_DURATION_SEC, (now - startTs) / 1000));
      setElapsed(t);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const poisonPhase = Math.max(0, Math.min(1, (t - 3.5) / 1.8));
          const heroPhase = Math.max(0, Math.min(1, (t - 11.2) / 1.4));
          const horizonY = Math.round(h * 0.66);

          // Moody horror-noir atmospheric sky
          const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
          if (heroPhase > 0.35) {
            skyGrad.addColorStop(0, '#04070d');
            skyGrad.addColorStop(0.58, '#0c1829');
            skyGrad.addColorStop(1, '#141e2e');
          } else if (poisonPhase > 0.1) {
            skyGrad.addColorStop(0, '#070508');
            skyGrad.addColorStop(0.58, '#1a0b10');
            skyGrad.addColorStop(1, '#261015');
          } else {
            skyGrad.addColorStop(0, '#060911');
            skyGrad.addColorStop(0.58, '#0e1624');
            skyGrad.addColorStop(1, '#182234');
          }
          ctx.fillStyle = skyGrad;
          ctx.fillRect(0, 0, w, h);

          // Camera shake on impact & hero shock-slash
          let shakeX = 0;
          let shakeY = 0;
          if (t >= 4.95 && t <= 6.0) {
            const mag = (1 - (t - 4.95) / 1.05) * 9;
            shakeX = Math.sin(t * 72) * mag;
            shakeY = Math.cos(t * 61) * mag;
          } else if (t >= 12.25 && t <= 13.15) {
            const mag = (1 - (t - 12.25) / 0.9) * 10;
            shakeX = Math.sin(t * 76) * mag;
            shakeY = Math.cos(t * 64) * mag;
          }

          ctx.save();
          ctx.translate(shakeX, shakeY);

          // Pale cold moon obscured by mist
          const moonX = w - 150;
          const moonY = 82;
          const moonHalo = ctx.createRadialGradient(moonX, moonY, 12, moonX, moonY, 120);
          moonHalo.addColorStop(
            0,
            poisonPhase > 0.25 && heroPhase < 0.45
              ? 'rgba(220, 38, 38, 0.28)'
              : 'rgba(148, 163, 184, 0.24)',
          );
          moonHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = moonHalo;
          ctx.beginPath();
          ctx.arc(moonX, moonY, 120, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle =
            poisonPhase > 0.25 && heroPhase < 0.45 ? '#fca5a5' : '#e2e8f0';
          ctx.beginPath();
          ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
          ctx.fill();

          // Dramatic Lightning Flash in Act 4
          if (t >= 11.2 && t <= 11.75) {
            const flashAlpha = Math.max(0, 0.28 * (1 - (t - 11.2) / 0.55));
            ctx.fillStyle = `rgba(186, 230, 253, ${flashAlpha})`;
            ctx.fillRect(0, 0, w, h);
          }

          // Distant Gothic-Industrial City Skyline Silhouettes
          ctx.fillStyle = '#070b12';
          const buildings = [
            [0, 125, 92],
            [88, 95, 76],
            [160, 148, 86],
            [242, 82, 98],
            [335, 118, 72],
            [405, 74, 112],
            [514, 134, 84],
            [596, 98, 94],
            [688, 152, 88],
            [772, 86, 108],
            [876, 128, 140],
          ];
          for (const [bx, bh, bw] of buildings) {
            ctx.fillRect(bx, horizonY - bh, bw, bh);
            // Subtle dim distant tower lights
            ctx.fillStyle =
              poisonPhase > 0.25 && heroPhase < 0.45
                ? 'rgba(220, 38, 38, 0.32)'
                : 'rgba(203, 213, 225, 0.14)';
            ctx.fillRect(bx + 12, horizonY - bh + 18, 6, 8);
            ctx.fillRect(bx + 28, horizonY - bh + 34, 6, 8);
            ctx.fillStyle = '#070b12';
          }

          // Wet concrete street plaza & horizon mist
          const groundGrad = ctx.createLinearGradient(0, horizonY, 0, h);
          groundGrad.addColorStop(0, '#0a0f18');
          groundGrad.addColorStop(1, '#04060a');
          ctx.fillStyle = groundGrad;
          ctx.fillRect(-16, horizonY, w + 32, h - horizonY + 16);

          ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, horizonY + 1);
          ctx.lineTo(w, horizonY + 1);
          ctx.stroke();

          // Industrial streetlamps with pools of light
          for (const lx of [165, 510, 845]) {
            ctx.fillStyle = '#111827';
            ctx.fillRect(lx - 3, horizonY - 122, 6, 122);
            ctx.fillRect(lx - 3, horizonY - 122, 22, 4);
            const lampColor =
              poisonPhase > 0.25 && heroPhase < 0.45
                ? 'rgba(239, 68, 68, 0.12)'
                : 'rgba(226, 232, 240, 0.08)';
            const cone = ctx.createRadialGradient(
              lx + 15,
              horizonY - 110,
              6,
              lx + 15,
              horizonY + 15,
              140,
            );
            cone.addColorStop(0, lampColor);
            cone.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = cone;
            ctx.beginPath();
            ctx.arc(lx + 15, horizonY - 40, 140, 0, Math.PI * 2);
            ctx.fill();
          }

          // Actors & Outbreak Choreography
          const groundY = horizonY + 52;
          const victimX = 280;
          const citizen2X = 455;
          const citizen3X = 615;
          const survivorX = 810;

          const v1Zombie = t >= 5.15;
          const v1X =
            t < 5.15
              ? victimX + Math.sin(t * 1.3) * 14
              : t < 12.4
              ? victimX + Math.min(200, (t - 5.15) * 44)
              : victimX + 200 - (t - 12.4) * 90;
          const v1Alpha = t > 12.4 ? Math.max(0, 1 - (t - 12.4) / 0.85) : 1;

          drawTacticalSilhouette(ctx, {
            x: v1X,
            y: groundY,
            scale: 1.18,
            facing: 1,
            coatColor: '#1e293b',
            trimColor: '#64748b',
            walkPhase: t * 4.8,
            time: t,
            isZombie: v1Zombie,
            isHero: false,
            alpha: v1Alpha,
          });

          const v2Zombie = t >= 7.8;
          const v2X =
            t < 7.2
              ? citizen2X + Math.cos(t * 1.4) * 12
              : v2Zombie
              ? citizen2X + Math.min(130, (t - 7.8) * 38)
              : citizen2X + (t - 7.2) * 20;
          const v2Alpha = t > 12.5 ? Math.max(0, 1 - (t - 12.5) / 0.85) : 1;

          drawTacticalSilhouette(ctx, {
            x: v2X,
            y: groundY + 6,
            scale: 1.12,
            facing: v2Zombie ? 1 : -1,
            coatColor: '#334155',
            trimColor: '#94a3b8',
            walkPhase: t * 4.4 + 1.2,
            time: t,
            isZombie: v2Zombie,
            isHero: false,
            alpha: v2Alpha,
          });

          const v3Zombie = t >= 9.4;
          const v3X =
            t < 8.6
              ? citizen3X + Math.sin(t * 1.2) * 10
              : v3Zombie
              ? citizen3X + Math.min(95, (t - 9.4) * 34)
              : citizen3X + (t - 8.6) * 22;
          const v3Alpha = t > 12.6 ? Math.max(0, 1 - (t - 12.6) / 0.85) : 1;

          drawTacticalSilhouette(ctx, {
            x: v3X,
            y: groundY - 3,
            scale: 1.12,
            facing: 1,
            coatColor: '#27272a',
            trimColor: '#71717a',
            walkPhase: t * 4.6 + 2.1,
            time: t,
            isZombie: v3Zombie,
            isHero: false,
            alpha: v3Alpha,
          });

          // Rescued civilian backing away
          const panicJitter = t >= 5.15 && t < 12.3 ? Math.sin(t * 16) * 2 : 0;
          drawTacticalSilhouette(ctx, {
            x: survivorX + panicJitter,
            y: groundY + 4,
            scale: 1.14,
            facing: -1,
            coatColor: '#1f2937',
            trimColor: '#94a3b8',
            walkPhase: t * 2.6,
            time: t,
            isZombie: false,
            isHero: false,
          });

          // Act 2: Dark Orbital Crimson Toxic Meteor Impact
          if (t >= 3.5 && t <= 6.2) {
            const fallPct = Math.min(1, (t - 3.5) / 1.55);
            const mx = 75 + fallPct * (victimX - 75);
            const my = -40 + fallPct * (groundY - 8 + 40);

            const meteorTrail = ctx.createLinearGradient(mx - 90, my - 110, mx, my);
            meteorTrail.addColorStop(0, 'rgba(220, 38, 38, 0)');
            meteorTrail.addColorStop(0.6, 'rgba(220, 38, 38, 0.55)');
            meteorTrail.addColorStop(1, 'rgba(251, 146, 60, 0.95)');
            ctx.strokeStyle = meteorTrail;
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.moveTo(mx - 90, my - 110);
            ctx.lineTo(mx, my);
            ctx.stroke();

            ctx.fillStyle = '#fed7aa';
            ctx.beginPath();
            ctx.arc(mx, my, 11, 0, Math.PI * 2);
            ctx.fill();

            if (fallPct >= 0.94) {
              const waveR = Math.max(0, (t - 4.95) * 240);
              if (waveR > 0 && waveR < 260) {
                ctx.strokeStyle = `rgba(220, 38, 38, ${Math.max(0, 1 - waveR / 260)})`;
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.ellipse(
                  victimX,
                  groundY + 14,
                  waveR,
                  waveR * 0.28,
                  0,
                  0,
                  Math.PI * 2,
                );
                ctx.stroke();
              }
            }
          }

          // Act 4: Tactical Hero Skyfall & Blade Arc Rescue
          if (t >= 11.2) {
            const dropPct = Math.min(1, (t - 11.2) / 0.85);
            const heroX = 685;
            const heroY = -60 + dropPct * (groundY - 4 + 60);

            const beamGrad = ctx.createLinearGradient(heroX - 24, 0, heroX + 24, 0);
            const beamAlpha = Math.max(0.05, 0.35 * (1 - (t - 11.2) / 3.5));
            beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
            beamGrad.addColorStop(0.5, `rgba(56, 189, 248, ${beamAlpha})`);
            beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = beamGrad;
            ctx.fillRect(heroX - 24, 0, 48, heroY + 28);

            drawTacticalSilhouette(ctx, {
              x: heroX,
              y: heroY,
              scale: 1.32,
              facing: -1,
              coatColor: '#0f172a',
              trimColor: '#38bdf8',
              walkPhase: t * 5.2,
              time: t,
              isZombie: false,
              isHero: true,
              slashing: t >= 12.15 && t <= 13.8,
            });

            if (t >= 12.2 && t <= 13.85) {
              const slashP = (t - 12.2) / 1.65;
              const burstR = slashP * 480;
              ctx.strokeStyle = `rgba(125, 211, 252, ${Math.max(0, 0.92 - slashP)})`;
              ctx.lineWidth = 5;
              ctx.beginPath();
              ctx.arc(heroX, heroY - 12, burstR, Math.PI * 0.75, Math.PI * 1.45);
              ctx.stroke();

              ctx.strokeStyle = `rgba(220, 38, 38, ${Math.max(0, 0.7 - slashP)})`;
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.arc(
                heroX,
                heroY - 12,
                burstR * 0.82,
                Math.PI * 0.7,
                Math.PI * 1.5,
              );
              ctx.stroke();
            }
          }

          // Slanted Noir Rain Streaks
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
          ctx.lineWidth = 1;
          for (let r = 0; r < 68; r++) {
            const rx = ((r * 73 + t * 180) % (w + 80)) - 40;
            const ry = ((r * 47 + t * 560) % (h + 40)) - 20;
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx - 8, ry + 22);
            ctx.stroke();
          }

          // Drifting Low Ground Fog
          const fogGrad = ctx.createLinearGradient(0, horizonY - 20, 0, h);
          fogGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
          fogGrad.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)');
          fogGrad.addColorStop(1, 'rgba(3, 6, 12, 0.55)');
          ctx.fillStyle = fogGrad;
          ctx.fillRect(0, horizonY - 20, w, h - horizonY + 20);

          // Closing Cinematic Title Reveal (Final 1.5s)
          if (t >= 13.4) {
            const titleAlpha = Math.min(1, (t - 13.4) / 0.85);
            ctx.fillStyle = `rgba(5, 8, 15, ${titleAlpha * 0.65})`;
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = `rgba(248, 250, 252, ${titleAlpha})`;
            ctx.font = '800 54px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('BLOCKVERSE', w / 2, h / 2 - 4);
            ctx.fillStyle = `rgba(220, 38, 38, ${titleAlpha})`;
            ctx.font = '700 13px Plus Jakarta Sans, sans-serif';
            ctx.fillText('ZOMBIE OUTBREAK SURVIVAL', w / 2, h / 2 + 24);
            ctx.textAlign = 'left';
          }

          ctx.restore();

          // Widescreen 21:9 Letterbox Cinema Bars
          ctx.fillStyle = '#03050a';
          ctx.fillRect(0, 0, w, 24);
          ctx.fillRect(0, h - 24, w, 24);
        }
      }

      if (t >= TOTAL_DURATION_SEC) {
        setCompleted(true);
        return;
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [replayKey]);

  const currentAct =
    ACTS.find((a) => elapsed >= a.startSec && elapsed < a.endSec) ??
    ACTS[ACTS.length - 1];
  const progressPct = Math.min(100, Math.round((elapsed / TOTAL_DURATION_SEC) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="BLOCKVERSE Story Intro"
      className="fixed inset-0 z-40 bg-[#05070c]/96 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="w-full max-w-5xl rounded-xl border border-slate-800 bg-[#080c13] shadow-[0_28px_80px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col">
        {/* Restraint Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-800/90 bg-[#070a10]">
          <div className="space-y-0.5">
            <div className="text-xs font-medium text-slate-400">
              BLOCKVERSE · Proloq
            </div>
            <h1 className="font-display text-base sm:text-lg font-bold text-slate-100 tracking-tight">
              {currentAct.chapter}
            </h1>
          </div>

          <button
            type="button"
            data-skip-intro="true"
            onClick={onFinish}
            className="rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs sm:text-sm px-4 py-2 flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <FastForward className="w-4 h-4 text-slate-400" />
            <span>O‘tkazib yuborish</span>
          </button>
        </div>

        {/* 21:9 Widescreen Noir Viewport */}
        <div className="relative bg-black aspect-[21/9] w-full overflow-hidden">
          <canvas
            ref={canvasRef}
            width={1008}
            height={432}
            className="w-full h-full object-cover block"
          />

          {/* Contrast Scrim & Subtitle */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-6 pt-10 pb-6">
            <p className="text-center font-display text-sm sm:text-base md:text-lg font-semibold text-slate-100 max-w-3xl mx-auto leading-snug">
              {currentAct.caption}
            </p>
          </div>
        </div>

        {/* Minimal Cinema Timeline & CTA */}
        <div className="px-6 py-4 bg-[#070a10] border-t border-slate-800/90 flex flex-wrap items-center justify-between gap-4">
          <div className="flex-1 min-w-[200px] space-y-2">
            <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
              <div
                className="h-full bg-red-600 transition-transform duration-100 origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums font-mono">
              <span>{progressPct}%</span>
              <span>
                {Math.min(TOTAL_DURATION_SEC, elapsed).toFixed(1)}s /{' '}
                {TOTAL_DURATION_SEC.toFixed(0)}s
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setReplayKey((k) => k + 1)}
              className="rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-xs px-4 py-2.5 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              <span>Qayta ko‘rish</span>
            </button>

            <button
              type="button"
              data-finish-intro="true"
              onClick={onFinish}
              className={`rounded-lg font-display font-bold text-xs sm:text-sm px-5 py-2.5 flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap ${
                completed
                  ? 'bg-red-600 hover:bg-red-500 text-white border border-red-400/50'
                  : 'bg-slate-100 hover:bg-white text-slate-950 border border-white'
              }`}
            >
              <span>Akkaunt Ochish</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
