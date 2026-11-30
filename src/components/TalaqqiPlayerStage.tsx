import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FATIHAH_SEGMENTS,
  TAJWID_RULES,
  TALAQQI_AUDIO_PATH,
  formatTimeMMSS,
} from '../data/fatihahData';
import { ArabicWordToken, AyatSegment, TalaqqiMode } from '../types/quran';

interface TalaqqiPlayerStageProps {
  activeSegmentIndex: number;
  onChangeSegmentIndex: (index: number) => void;
  showTajwidColors: boolean;
  onSelectToken: (token: ArabicWordToken, segment: AyatSegment) => void;
  externalPlayRequest: { segmentIndex: number; timestamp: number } | null;
}

const SPEED_OPTIONS = [0.75, 0.85, 1.0, 1.15];

export const TalaqqiPlayerStage: React.FC<TalaqqiPlayerStageProps> = ({
  activeSegmentIndex,
  onChangeSegmentIndex,
  showTajwidColors,
  onSelectToken,
  externalPlayRequest,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(256);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [mode, setMode] = useState<TalaqqiMode>('talaqqi');
  const [loopAyat, setLoopAyat] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [practiceCountdown, setPracticeCountdown] = useState<number | null>(null);

  const activeSegment = FATIHAH_SEGMENTS[activeSegmentIndex] ?? FATIHAH_SEGMENTS[0];

  // Helper to get start/end boundaries for a segment based on active Talaqqi mode
  const getSegmentBounds = (seg: AyatSegment, activeMode: TalaqqiMode) => {
    if (activeMode === 'ustadz' || activeMode === 'mandiri') {
      return { start: seg.ustadzStart, end: seg.ustadzEnd };
    }
    if (activeMode === 'bersama') {
      return { start: seg.bersamaStart, end: seg.bersamaEnd };
    }
    return { start: seg.ustadzStart, end: seg.santriEnd };
  };

  // Determine current speaker role from currentTime
  const speakerRole = useMemo(() => {
    if (mode === 'bersama' || currentTime >= 167.2) {
      return 'Murattal Bersama (Ustadz & Santri)';
    }
    if (practiceCountdown !== null) {
      return 'Giliran Anda Menirukan (Latihan Mandiri)';
    }
    if (currentTime < 4.2) {
      return 'Pengantar Ustadz · Maqam Jiharkah';
    }
    if (currentTime >= activeSegment.ustadzStart && currentTime < activeSegment.ustadzEnd) {
      return 'Contoh Ustadz · Simak Cengkok & Makhraj';
    }
    if (currentTime >= activeSegment.santriStart && currentTime <= activeSegment.santriEnd) {
      return 'Tirukan Santri · Ikuti Irama Ustadz';
    }
    return 'Talaqqi Ustadz & Santri';
  }, [activeSegment, currentTime, mode, practiceCountdown]);

  const isUstadzSpeaking =
    currentTime >= activeSegment.ustadzStart && currentTime < activeSegment.ustadzEnd;

  // Practice countdown timer for Latihan Mandiri mode
  useEffect(() => {
    if (practiceCountdown === null) return;
    if (practiceCountdown <= 0) {
      setPracticeCountdown(null);
      if (loopAyat) {
        seekAndPlay(activeSegmentIndex);
      } else if (activeSegmentIndex < FATIHAH_SEGMENTS.length - 1) {
        seekAndPlay(activeSegmentIndex + 1);
      }
      return;
    }
    const timer = window.setTimeout(() => {
      setPracticeCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceCountdown]);

  const seekAndPlay = (segmentIdx: number, customMode?: TalaqqiMode) => {
    const targetMode = customMode ?? mode;
    const seg = FATIHAH_SEGMENTS[segmentIdx];
    if (!seg || !audioRef.current) return;

    setPracticeCountdown(null);
    onChangeSegmentIndex(segmentIdx);
    const { start } = getSegmentBounds(seg, targetMode);
    audioRef.current.currentTime = start;
    setCurrentTime(start);
    audioRef.current
      .play()
      .then(() => {
        setIsPlaying(true);
        setAudioError(null);
      })
      .catch(() => {
        setAudioError('Klik tombol Putar untuk mengaktifkan pemutar audio browser.');
      });
  };

  // Handle external play requests (e.g., from Tajwid Inspector or Jiharkah Guide)
  useEffect(() => {
    if (!externalPlayRequest) return;
    seekAndPlay(externalPlayRequest.segmentIndex, 'ustadz');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPlayRequest]);

  // Sync playbackRate and mute
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
      audioRef.current.muted = isMuted;
    }
  }, [playbackRate, isMuted]);

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      setPracticeCountdown(null);
      const { start, end } = getSegmentBounds(activeSegment, mode);
      if (audio.currentTime < start || audio.currentTime > end) {
        audio.currentTime = start;
      }
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setAudioError(null);
        })
        .catch(() => {
          setAudioError('Browser menahan pemutaran otomatis. Silakan tekan Putar kembali.');
        });
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const now = audio.currentTime;
    setCurrentTime(now);

    // Auto-track which segment is currently playing
    const matchedIdx = FATIHAH_SEGMENTS.findIndex((seg) => {
      if (mode === 'bersama' || now >= 167.2) {
        return now >= seg.bersamaStart && now < seg.bersamaEnd;
      }
      return now >= seg.ustadzStart && now < seg.santriEnd;
    });
    if (matchedIdx !== -1 && matchedIdx !== activeSegmentIndex) {
      onChangeSegmentIndex(matchedIdx);
    }

    // Mode boundary enforcement
    const bounds = getSegmentBounds(activeSegment, mode);
    if (mode === 'ustadz' && now >= bounds.end) {
      if (loopAyat) {
        audio.currentTime = bounds.start;
      } else if (activeSegmentIndex < FATIHAH_SEGMENTS.length - 1) {
        const nextSeg = FATIHAH_SEGMENTS[activeSegmentIndex + 1];
        onChangeSegmentIndex(activeSegmentIndex + 1);
        audio.currentTime = nextSeg.ustadzStart;
      } else {
        audio.pause();
        setIsPlaying(false);
      }
    } else if (mode === 'mandiri' && now >= bounds.end) {
      audio.pause();
      setIsPlaying(false);
      const santriWindowSec = Math.max(4, Math.round(activeSegment.santriEnd - activeSegment.santriStart));
      setPracticeCountdown(santriWindowSec);
    } else if (mode === 'talaqqi' && loopAyat && now >= bounds.end) {
      audio.currentTime = bounds.start;
    } else if (mode === 'bersama' && loopAyat && now >= bounds.end) {
      audio.currentTime = bounds.start;
    }
  };

  const handleModeChange = (newMode: TalaqqiMode) => {
    setMode(newMode);
    setPracticeCountdown(null);
    const bounds = getSegmentBounds(activeSegment, newMode);
    if (audioRef.current) {
      audioRef.current.currentTime = bounds.start;
      setCurrentTime(bounds.start);
    }
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  // Build SVG path for Maqam Jiharkah pitch contour
  const contourPath = useMemo(() => {
    const pts = activeSegment.maqam.contour;
    const width = 320;
    const height = 74;
    const padX = 10;
    const padY = 10;
    const step = (width - padX * 2) / (pts.length - 1);

    const coords = pts.map((val, idx) => {
      const x = padX + idx * step;
      const y = height - padY - ((val / 100) * (height - padY * 2));
      return { x, y };
    });

    const line = coords
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const area = `${line} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;
    return { line, area, coords };
  }, [activeSegment]);

  return (
    <section id="talaqqi-audio" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <audio
        ref={audioRef}
        src={TALAQQI_AUDIO_PATH}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 256)}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => setIsPlaying(false)}
        onError={() => setAudioError('Berkas audio tidak dapat dimuat. Pastikan koneksi stabil.')}
      />

      {/* Section Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#1B5E32]">
            Pemutar Audio Interaktif
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-[#17211B] sm:text-3xl">
            Studio Talaqqi Ayat demi Ayat
          </h2>
        </div>

        {/* Mode Talaqqi Segmented Control */}
        <div
          role="group"
          aria-label="Mode Pemutaran Talaqqi"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E4E9E5] bg-white p-1"
        >
          {(
            [
              { id: 'talaqqi', label: 'Talaqqi Ustadz–Santri' },
              { id: 'ustadz', label: 'Contoh Ustadz' },
              { id: 'mandiri', label: 'Latihan Mandiri' },
              { id: 'bersama', label: 'Murattal Full' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleModeChange(item.id)}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === item.id
                  ? 'bg-[#1B5E32] text-white'
                  : 'text-[#526057] hover:bg-[#FAFBF9] hover:text-[#17211B]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ayat Quick Selector Strip */}
      <div className="mb-6 flex items-center gap-1.5 overflow-x-auto pb-1">
        {FATIHAH_SEGMENTS.map((seg, idx) => {
          const active = idx === activeSegmentIndex;
          return (
            <button
              key={seg.id}
              type="button"
              onClick={() => seekAndPlay(idx)}
              className={`whitespace-nowrap shrink-0 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'border-[#1B5E32] bg-[#1B5E32] text-white'
                  : 'border-[#E4E9E5] bg-white text-[#526057] hover:border-[#1B5E32]/50 hover:text-[#17211B]'
              }`}
            >
              {seg.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Two-Zone Educational Stage (Left 65% Interactive Ayat Canvas / Right 35% Control Deck) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Zone: Active Synchronized Ayat & Jiharkah Contour */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E4E9E5] bg-white p-6 sm:p-8 lg:col-span-8">
          <div>
            {/* Unboxed Metadata Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E9E5] pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#526057]">
                <span className="font-semibold text-[#17211B]">{activeSegment.label}</span>
                <span aria-hidden="true">·</span>
                <span>{activeSegment.maqam.tanggaNada}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatTimeMMSS(getSegmentBounds(activeSegment, mode).start)}–
                  {formatTimeMMSS(getSegmentBounds(activeSegment, mode).end)}
                </span>
              </div>

              {/* Explicit Dual-Coded Speaker Status */}
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                {isUstadzSpeaking ? (
                  <>
                    <UserCheck className="h-4 w-4 text-[#1B5E32]" aria-hidden="true" />
                    <span className="text-[#1B5E32]">{speakerRole}</span>
                  </>
                ) : (
                  <>
                    <Users className="h-4 w-4 text-[#B8862D]" aria-hidden="true" />
                    <span className="text-[#9A6E1F]">{speakerRole}</span>
                  </>
                )}
              </div>
            </div>

            {/* Practice Countdown Banner in Latihan Mandiri Mode */}
            {practiceCountdown !== null && (
              <div className="mt-4 flex items-center justify-between rounded-lg border border-[#B8862D]/40 bg-[#B8862D]/10 px-4 py-3 text-sm">
                <span className="font-medium text-[#17211B]">
                  Giliran Anda menirukan bacaan Ustadz pada {activeSegment.label}
                </span>
                <span className="font-mono font-bold tabular-nums text-[#9A6E1F]">
                  {practiceCountdown} detik
                </span>
              </div>
            )}

            {/* Main Arabic Mushaf Focal Stage */}
            <div className="py-8 text-right">
              <p
                className="font-arabic text-3xl leading-[2.4] tracking-normal text-[#17211B] sm:text-4xl lg:text-[2.65rem]"
                dir="rtl"
                lang="ar"
              >
                {activeSegment.tokens.map((token, idx) => {
                  const rule = token.ruleId ? TAJWID_RULES[token.ruleId] : undefined;
                  const colorStyle =
                    showTajwidColors && rule ? { color: rule.color } : undefined;
                  return (
                    <React.Fragment key={token.id}>
                      <button
                        type="button"
                        onClick={() => onSelectToken(token, activeSegment)}
                        title={
                          rule
                            ? `${rule.name} — Klik untuk penjelasan`
                            : `${token.wordTranslit} — Klik untuk catatan makhraj`
                        }
                        style={colorStyle}
                        className="inline cursor-pointer rounded px-0.5 transition-opacity hover:underline hover:decoration-[#B8862D] hover:decoration-2 hover:underline-offset-8 focus-visible:outline-2 focus-visible:outline-[#1B5E32]"
                      >
                        {token.text}
                      </button>
                      {idx < activeSegment.tokens.length - 1 ? ' ' : ''}
                    </React.Fragment>
                  );
                })}
                {activeSegment.ayatNumber !== null && (
                  <span className="mr-3 inline-block font-arabic text-2xl text-[#B8862D]">
                    ﴿{activeSegment.ayatNumber.toLocaleString('ar-EG')}﴾
                  </span>
                )}
              </p>
              <p className="mt-2 text-left text-xs text-[#526057]">
                Ketuk kata berbahasa Arab di atas untuk melihat rincian hukum tajwid &amp; makhrajnya.
              </p>
            </div>

            {/* Transliteration & Translation */}
            <div className="space-y-2 border-t border-[#E4E9E5] pt-5">
              <p className="text-base font-medium italic text-[#1B5E32]">
                {activeSegment.transliteration}
              </p>
              <p className="text-sm leading-relaxed text-[#526057]">
                &ldquo;{activeSegment.translation}&rdquo;
              </p>
            </div>
          </div>

          {/* Bottom of Left Stage: Maqam Jiharkah Pitch Contour Visualizer */}
          <div className="mt-6 rounded-lg border border-[#E4E9E5] bg-[#FAFBF9] p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-md">
                <p className="text-xs font-semibold text-[#9A6E1F]">
                  Kontur Nada Jiharkah · {activeSegment.maqam.tanggaNada}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#526057]">
                  {activeSegment.maqam.pitchDescription}
                </p>
                <p className="mt-1.5 text-xs text-[#17211B]">
                  <span className="font-semibold">Tips Nafas:</span> {activeSegment.maqam.breathTip}
                </p>
              </div>

              <div className="shrink-0">
                <svg
                  viewBox="0 0 320 74"
                  className="h-20 w-full sm:w-64"
                  role="img"
                  aria-label={`Kurva intonasi Maqam Jiharkah untuk ${activeSegment.label}`}
                >
                  <defs>
                    <linearGradient id="jiharkahGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#B8862D" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#B8862D" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {/* Reference horizontal lines */}
                  <line x1="10" y1="18" x2="310" y2="18" stroke="#E4E9E5" strokeDasharray="3 3" />
                  <line x1="10" y1="42" x2="310" y2="42" stroke="#E4E9E5" strokeDasharray="3 3" />
                  <line x1="10" y1="64" x2="310" y2="64" stroke="#E4E9E5" />
                  <path d={contourPath.area} fill="url(#jiharkahGrad)" />
                  <path
                    d={contourPath.line}
                    fill="none"
                    stroke="#B8862D"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {contourPath.coords.map((pt, i) => (
                    <circle key={i} cx={pt.x} cy={pt.y} r="3" fill="#1B5E32" />
                  ))}
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Right Zone: Control Deck */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E4E9E5] bg-white p-6 lg:col-span-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#17211B]">
              Kendali Pemutar Talaqqi
            </h3>
            <p className="mt-1 text-xs text-[#526057]">
              Atur tempo, pengulangan ayat, dan fase Ustadz–Santri sesuai kebutuhan belajar.
            </p>

            {/* Primary Transport Controls */}
            <div className="mt-6 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => seekAndPlay(Math.max(0, activeSegmentIndex - 1))}
                disabled={activeSegmentIndex === 0}
                aria-label="Ayat sebelumnya"
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#E4E9E5] bg-[#FAFBF9] text-[#17211B] transition-colors hover:border-[#1B5E32] disabled:opacity-40"
              >
                <SkipBack className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleTogglePlay}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-[#1B5E32] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#154A27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E32]"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    Jeda Audio
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Putar {activeSegment.shortLabel}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  seekAndPlay(Math.min(FATIHAH_SEGMENTS.length - 1, activeSegmentIndex + 1))
                }
                disabled={activeSegmentIndex === FATIHAH_SEGMENTS.length - 1}
                aria-label="Ayat berikutnya"
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#E4E9E5] bg-[#FAFBF9] text-[#17211B] transition-colors hover:border-[#1B5E32] disabled:opacity-40"
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Scrubber & Time Readout */}
            <div className="mt-6">
              <div className="mb-1.5 flex items-center justify-between font-mono text-xs tabular-nums text-[#526057]">
                <span>{formatTimeMMSS(currentTime)}</span>
                <span>{formatTimeMMSS(duration)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={duration || 256}
                step={0.1}
                value={currentTime}
                onChange={handleScrub}
                aria-label="Garis waktu audio talaqqi"
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#E4E9E5] accent-[#1B5E32]"
              />
            </div>

            {/* Direct Ustadz vs Santri Jump Buttons */}
            <div className="mt-6 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (audioRef.current) {
                    audioRef.current.currentTime = activeSegment.ustadzStart;
                    audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
                  }
                }}
                className="flex flex-col items-start rounded-lg border border-[#E4E9E5] bg-[#FAFBF9] p-3 text-left transition-colors hover:border-[#1B5E32]"
              >
                <span className="text-xs font-semibold text-[#1B5E32]">Bagian Ustadz</span>
                <span className="font-mono mt-0.5 text-[11px] tabular-nums text-[#526057]">
                  {formatTimeMMSS(activeSegment.ustadzStart)}–{formatTimeMMSS(activeSegment.ustadzEnd)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (audioRef.current) {
                    audioRef.current.currentTime = activeSegment.santriStart;
                    audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
                  }
                }}
                className="flex flex-col items-start rounded-lg border border-[#E4E9E5] bg-[#FAFBF9] p-3 text-left transition-colors hover:border-[#B8862D]"
              >
                <span className="text-xs font-semibold text-[#9A6E1F]">Bagian Santri</span>
                <span className="font-mono mt-0.5 text-[11px] tabular-nums text-[#526057]">
                  {formatTimeMMSS(activeSegment.santriStart)}–{formatTimeMMSS(activeSegment.santriEnd)}
                </span>
              </button>
            </div>

            {/* Playback Speed Control */}
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#17211B]">Kecepatan Bacaan</span>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#1B5E32]">
                  {playbackRate.toFixed(2)}x
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {SPEED_OPTIONS.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setPlaybackRate(rate)}
                    className={`rounded-md border py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors ${
                      playbackRate === rate
                        ? 'border-[#1B5E32] bg-[#1B5E32] text-white'
                        : 'border-[#E4E9E5] bg-[#FAFBF9] text-[#526057] hover:text-[#17211B]'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </div>

            {/* Loop Ayat & Mute Toggles */}
            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLoopAyat((v) => !v)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  loopAyat
                    ? 'border-[#1B5E32] bg-[#1B5E32]/10 text-[#1B5E32]'
                    : 'border-[#E4E9E5] bg-[#FAFBF9] text-[#526057] hover:text-[#17211B]'
                }`}
              >
                <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                {loopAyat ? 'Ulangi Ayat: Aktif' : 'Ulangi Ayat Ini'}
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'Nyalakan suara' : 'Bisukan suara'}
                className="flex h-9 w-10 items-center justify-center rounded-lg border border-[#E4E9E5] bg-[#FAFBF9] text-[#526057] hover:text-[#17211B]"
              >
                {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => seekAndPlay(0, 'talaqqi')}
                aria-label="Ulang dari awal"
                title="Ulang dari Ta'awudz"
                className="flex h-9 w-10 items-center justify-center rounded-lg border border-[#E4E9E5] bg-[#FAFBF9] text-[#526057] hover:text-[#17211B]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {audioError && (
            <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {audioError}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
