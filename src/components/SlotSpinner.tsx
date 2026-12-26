import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Dices, Play, RotateCw, Sparkles, Volume2, VolumeX } from 'lucide-react';

export interface SlotOption {
  id: string;
  label: string;
  meta?: string;
}

interface SlotSpinnerProps {
  options: SlotOption[];
  titleSpinning?: string;
  titleLanded?: string;
  subtitle?: string;
  actionLabel?: string;
  autoSpin?: boolean;
  onStart?: (picked: SlotOption) => void;
  onLand?: (picked: SlotOption) => void;
  compact?: boolean;
}

const CONFETTI_BITS = [
  { tx: '-88px', ty: '-68px', rot: '-210deg', color: 'var(--mango)' },
  { tx: '-54px', ty: '-92px', rot: '140deg', color: 'var(--mint)' },
  { tx: '-16px', ty: '-104px', rot: '260deg', color: 'var(--coral)' },
  { tx: '24px', ty: '-98px', rot: '-170deg', color: 'var(--sky)' },
  { tx: '66px', ty: '-84px', rot: '190deg', color: 'var(--grape)' },
  { tx: '96px', ty: '-54px', rot: '-240deg', color: 'var(--mango)' },
  { tx: '-98px', ty: '-12px', rot: '120deg', color: 'var(--coral)' },
  { tx: '102px', ty: '-6px', rot: '-150deg', color: 'var(--mint)' },
  { tx: '-74px', ty: '46px', rot: '200deg', color: 'var(--sky)' },
  { tx: '78px', ty: '50px', rot: '-190deg', color: 'var(--mango)' },
];

function playArcadeTick(ctx: AudioContext | null, pitch: number, gainPeak = 0.045) {
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.65, ctx.currentTime + 0.045);
    gain.gain.setValueAtTime(gainPeak, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.055);
  } catch {
    // AudioContext blocked or unavailable
  }
}

function playJackpotChime(ctx: AudioContext | null) {
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    try {
      const start = ctx.currentTime + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.06, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    } catch {
      // ignore
    }
  });
}

export function SlotSpinner({
  options,
  titleSpinning = 'Spinning...',
  titleLanded = "Today's topic",
  subtitle,
  actionLabel = 'Start (60s)',
  autoSpin = false,
  onStart,
  onLand,
  compact = false,
}: SlotSpinnerProps) {
  const [phase, setPhase] = useState<'idle' | 'spinning' | 'landed'>('idle');
  const [centerIdx, setCenterIdx] = useState<number>(() =>
    options.length ? Math.floor(Math.random() * options.length) : 0,
  );
  const [tickKey, setTickKey] = useState(0);
  const [speedClass, setSpeedClass] = useState<'fast' | 'slow'>('fast');
  const [soundOn, setSoundOn] = useState(true);
  const [burstId, setBurstId] = useState(0);

  const timerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const audioRef = useRef<AudioContext | null>(null);
  const autoStartedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (audioRef.current) {
        audioRef.current.close().catch(() => {});
        audioRef.current = null;
      }
    };
  }, []);

  const ensureAudio = useCallback(() => {
    if (!soundOn) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioRef.current) {
      try {
        audioRef.current = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (audioRef.current.state === 'suspended') {
      audioRef.current.resume().catch(() => {});
    }
    return audioRef.current;
  }, [soundOn]);

  const startSpin = useCallback(() => {
    if (options.length === 0) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);

    const ctx = ensureAudio();
    const totalSteps = 22 + Math.floor(Math.random() * 10);
    let idx = Math.floor(Math.random() * options.length);
    let step = 0;
    let delay = 52;

    setPhase('spinning');
    setSpeedClass('fast');
    setCenterIdx(idx);
    setTickKey((k) => k + 1);

    const tick = () => {
      if (!mountedRef.current) return;
      step += 1;
      idx = (idx + 1) % options.length;
      setCenterIdx(idx);
      setTickKey((k) => k + 1);

      const remaining = totalSteps - step;
      const isSlow = remaining <= 8;
      setSpeedClass(isSlow ? 'slow' : 'fast');

      if (soundOn) {
        playArcadeTick(ctx, isSlow ? 360 + remaining * 18 : 540 + (step % 3) * 45);
      }

      if (step < totalSteps) {
        // Suspenseful casino-style easing curve
        if (remaining > 10) {
          delay = 54;
        } else if (remaining > 6) {
          delay += 22;
        } else if (remaining > 3) {
          delay += 52;
        } else {
          delay += 96;
        }
        timerRef.current = window.setTimeout(tick, delay);
      } else {
        setPhase('landed');
        setBurstId((b) => b + 1);
        if (soundOn) playJackpotChime(ctx);
        const picked = options[idx];
        if (picked && onLand) onLand(picked);
      }
    };

    timerRef.current = window.setTimeout(tick, delay);
  }, [options, ensureAudio, soundOn, onLand]);

  useEffect(() => {
    if (autoSpin && !autoStartedRef.current && options.length > 0) {
      autoStartedRef.current = true;
      startSpin();
    }
  }, [autoSpin, options.length, startSpin]);

  if (options.length === 0) return null;

  const getAt = (offset: number) => {
    const n = options.length;
    return options[(centerIdx + offset + n * 4) % n];
  };

  const prevOpt = getAt(-1);
  const currOpt = getAt(0);
  const nextOpt = getAt(1);
  const farTop = getAt(-2);
  const farBot = getAt(2);

  return (
    <div
      className={`sticker-card relative overflow-hidden ${compact ? 'p-5' : 'p-6 sm:p-8'} text-center`}
    >
      {/* Arcade cabinet header strip */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-2.5 w-2.5 rounded-full transition-colors ${
              phase === 'spinning'
                ? 'bg-[var(--coral)] animate-pulse'
                : phase === 'landed'
                ? 'bg-[var(--mint)]'
                : 'bg-[var(--mango)]'
            }`}
          />
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[var(--sky)] opacity-75" />
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[var(--grape)] opacity-60" />
        </div>

        <button
          type="button"
          onClick={() => setSoundOn((s) => !s)}
          aria-label={soundOn ? 'Mute reel ticks' : 'Enable reel ticks'}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11.5px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          {soundOn ? <Volume2 className="h-3.5 w-3.5 text-[var(--mango)]" /> : <VolumeX className="h-3.5 w-3.5" />}
          <span>{soundOn ? 'SFX on' : 'SFX off'}</span>
        </button>
      </div>

      {/* Headline */}
      <div className="space-y-1 mb-5">
        <h2
          className={`font-display ${compact ? 'text-[24px]' : 'text-[30px] sm:text-[36px]'} font-extrabold leading-tight text-[var(--text-primary)] inline-flex items-center gap-2 justify-center`}
        >
          {phase === 'spinning' ? (
            <>
              <RotateCw className="h-6 w-6 text-[var(--mango)] animate-spin" strokeWidth={2.4} />
              <span>{titleSpinning}</span>
            </>
          ) : phase === 'landed' ? (
            <>
              <Sparkles className="h-6 w-6 text-[var(--mango)]" strokeWidth={2.2} />
              <span>{titleLanded}</span>
            </>
          ) : (
            <>
              <Dices className="h-6 w-6 text-[var(--mango)]" strokeWidth={2.2} />
              <span>Spin a topic</span>
            </>
          )}
        </h2>
        {subtitle && (
          <p className="text-[13.5px] font-medium text-[var(--text-secondary)]">{subtitle}</p>
        )}
      </div>

      {/* Physical Reel Drum Window */}
      <div className="relative mx-auto max-w-[520px] rounded-[22px] border-[3px] border-[var(--border-strong)] bg-[var(--bg-canvas-deep)] p-2.5 shadow-inner">
        {/* Side ticker notches */}
        <div
          aria-hidden="true"
          className="absolute left-0 top-1/2 -translate-y-1/2 z-20 h-0 w-0 border-y-[10px] border-l-[12px] border-y-transparent border-l-[var(--mango)]"
        />
        <div
          aria-hidden="true"
          className="absolute right-0 top-1/2 -translate-y-1/2 z-20 h-0 w-0 border-y-[10px] border-r-[12px] border-y-transparent border-r-[var(--mango)]"
        />

        {/* Highlight Rail Confetti burst */}
        {phase === 'landed' && burstId > 0 && (
          <div key={burstId} className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
            {CONFETTI_BITS.map((b, i) => (
              <span
                key={i}
                className="confetti-bit"
                style={
                  {
                    backgroundColor: b.color,
                    '--tx': b.tx,
                    '--ty': b.ty,
                    '--rot': b.rot,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        <div className="slot-drum relative overflow-hidden rounded-[16px] py-2 px-4 select-none">
          <div
            key={tickKey}
            className={
              phase === 'spinning'
                ? speedClass === 'fast'
                  ? 'reel-tick-fast'
                  : 'reel-tick-slow'
                : ''
            }
          >
            {!compact && (
              <div className="h-[22px] truncate text-[12px] font-bold text-[var(--text-muted)] opacity-35 leading-[22px]">
                {farTop.label}
              </div>
            )}

            <div className="h-[34px] truncate text-[14.5px] font-bold text-[var(--text-muted)] opacity-60 leading-[34px]">
              {prevOpt.label}
            </div>

            {/* Active Mango Highlight Rail */}
            <div
              className={`my-1.5 flex min-h-[64px] flex-col items-center justify-center rounded-[16px] border-2 px-5 py-2.5 transition-all ${
                phase === 'landed'
                  ? 'jackpot-pop rail-glow border-[rgba(255,255,255,0.35)] bg-[var(--mango)] text-[var(--mango-ink)] shadow-[0_5px_0_var(--mango-lip)]'
                  : phase === 'spinning'
                  ? 'border-[var(--mango)] bg-[var(--mango-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--mango-border)] bg-[var(--mango-soft)] text-[var(--text-primary)]'
              }`}
            >
              <span
                className={`font-display ${compact ? 'text-[18px] sm:text-[20px]' : 'text-[22px] sm:text-[26px]'} font-extrabold leading-snug line-clamp-2`}
              >
                {currOpt.label}
              </span>
              {currOpt.meta && phase !== 'spinning' && (
                <span
                  className={`mt-0.5 text-[11.5px] font-bold ${
                    phase === 'landed' ? 'opacity-80' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {currOpt.meta}
                </span>
              )}
            </div>

            <div className="h-[34px] truncate text-[14.5px] font-bold text-[var(--text-muted)] opacity-60 leading-[34px]">
              {nextOpt.label}
            </div>

            {!compact && (
              <div className="h-[22px] truncate text-[12px] font-bold text-[var(--text-muted)] opacity-35 leading-[22px]">
                {farBot.label}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {phase === 'landed' && onStart && (
          <button
            type="button"
            onClick={() => onStart(currOpt)}
            className="btn-tactile btn-mango inline-flex h-[48px] items-center justify-center gap-2 px-7 text-[15px]"
          >
            <Play className="h-4 w-4 fill-current" strokeWidth={2} />
            <span>{actionLabel}</span>
          </button>
        )}

        <button
          type="button"
          disabled={phase === 'spinning'}
          onClick={startSpin}
          className={`btn-tactile inline-flex h-[48px] items-center justify-center gap-2 px-6 text-[14.5px] disabled:opacity-60 ${
            phase === 'landed' && onStart ? 'btn-surface' : 'btn-mango'
          }`}
        >
          <RotateCw
            className={`h-4 w-4 ${phase === 'spinning' ? 'animate-spin' : ''}`}
            strokeWidth={2.3}
          />
          <span>
            {phase === 'spinning'
              ? 'Rolling...'
              : phase === 'landed'
              ? 'Spin again'
              : `Spin · ${options.length} choices`}
          </span>
        </button>
      </div>
    </div>
  );
}
