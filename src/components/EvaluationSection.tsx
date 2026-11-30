import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  Mic,
  Pause,
  Play,
  Plus,
  Printer,
  Square,
  Trash2,
  UserPlus,
  Volume2,
} from 'lucide-react';
import { computePredikat, formatTimeMMSS } from '../data/fatihahData';
import {
  AyatStatus,
  EvaluationScores,
  SantriProfile,
  SetoranEvaluation,
} from '../types/quran';
import {
  deleteRecordingBlob,
  getRecordingBlob,
  saveRecordingBlob,
} from '../utils/audioStorage';

interface EvaluationSectionProps {
  profiles: SantriProfile[];
  activeSantri: SantriProfile;
  evaluations: SetoranEvaluation[];
  onSelectSantri: (santriId: string) => void;
  onAddSantri: (profile: Omit<SantriProfile, 'id' | 'createdAt'>) => void;
  onAddEvaluation: (evaluation: SetoranEvaluation) => void;
  onDeleteEvaluation: (evalId: string, audioRecordingId?: string) => void;
}

const AYAT_KEYS = [
  { key: 'ayat-1', label: 'Ayat 1' },
  { key: 'ayat-2', label: 'Ayat 2' },
  { key: 'ayat-3', label: 'Ayat 3' },
  { key: 'ayat-4', label: 'Ayat 4' },
  { key: 'ayat-5', label: 'Ayat 5' },
  { key: 'ayat-6', label: 'Ayat 6' },
  { key: 'ayat-7', label: 'Ayat 7' },
];

const DEFAULT_AYAT_STATUS: Record<string, AyatStatus> = {
  'ayat-1': 'lancar',
  'ayat-2': 'lancar',
  'ayat-3': 'lancar',
  'ayat-4': 'lancar',
  'ayat-5': 'lancar',
  'ayat-6': 'perbaikan',
  'ayat-7': 'perbaikan',
};

function getPredikatBadgeStyle(predikat: SetoranEvaluation['predikat']) {
  switch (predikat) {
    case 'Mumtaz':
      return {
        text: 'text-[#1B5E32]',
        border: 'border-[#1B5E32]/30',
        bg: 'bg-[#1B5E32]/10',
        label: 'Mumtaz (Sangat Baik)',
      };
    case 'Jayyid Jiddan':
      return {
        text: 'text-[#0369A1]',
        border: 'border-[#0369A1]/30',
        bg: 'bg-[#0369A1]/10',
        label: 'Jayyid Jiddan (Baik Sekali)',
      };
    case 'Jayyid':
      return {
        text: 'text-[#9A6E1F]',
        border: 'border-[#B8862D]/40',
        bg: 'bg-[#B8862D]/10',
        label: 'Jayyid (Baik)',
      };
    default:
      return {
        text: 'text-[#B91C1C]',
        border: 'border-red-300',
        bg: 'bg-red-50',
        label: 'Perlu Murajaah',
      };
  }
}

export const EvaluationSection: React.FC<EvaluationSectionProps> = ({
  profiles,
  activeSantri,
  evaluations,
  onSelectSantri,
  onAddSantri,
  onAddEvaluation,
  onDeleteEvaluation,
}) => {
  // New Santri Form State
  const [showAddSantri, setShowAddSantri] = useState(false);
  const [newName, setNewName] = useState('');
  const [newHalaqah, setNewHalaqah] = useState('Halaqah Tahfidz · PPQ Daarul Anwar');
  const [newPembimbing, setNewPembimbing] = useState('Ust. Abdurrahman Al-Hafidz');
  const [newTargetPekan, setNewTargetPekan] = useState(8);

  // Santri's sorted evaluations
  const santriEvaluations = useMemo(() => {
    return evaluations
      .filter((ev) => ev.santriId === activeSantri.id)
      .sort((a, b) => a.pekanKe - b.pekanKe || a.tanggal.localeCompare(b.tanggal));
  }, [evaluations, activeSantri.id]);

  // Evaluation Form State
  const nextPekan = useMemo(() => {
    if (santriEvaluations.length === 0) return 1;
    return Math.max(...santriEvaluations.map((e) => e.pekanKe)) + 1;
  }, [santriEvaluations]);

  const [pekanKe, setPekanKe] = useState<number>(nextPekan);
  const [tanggal, setTanggal] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [jenisSetoran, setJenisSetoran] =
    useState<SetoranEvaluation['jenisSetoran']>('Setoran Pekanan');
  const [penilai, setPenilai] = useState<string>(activeSantri.pembimbing);
  const [scores, setScores] = useState<EvaluationScores>({
    makhraj: 85,
    tajwid: 84,
    iramaJiharkah: 82,
    kelancaran: 86,
  });
  const [ayatStatus, setAyatStatus] = useState<Record<string, AyatStatus>>(DEFAULT_AYAT_STATUS);
  const [catatan, setCatatan] = useState('');
  const [submitNotice, setSubmitNotice] = useState<string | null>(null);

  // Sync pekanKe & penilai when switching activeSantri
  useEffect(() => {
    setPekanKe(nextPekan);
    setPenilai(activeSantri.pembimbing);
  }, [activeSantri.id, activeSantri.pembimbing, nextPekan]);

  // Voice Recording State (MediaRecorder + Web Audio level meter)
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [audioLevels, setAudioLevels] = useState<number[]>(new Array(16).fill(12));

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // History playback & filter state
  const [filterPredikat, setFilterPredikat] = useState<string>('all');
  const [playingSavedId, setPlayingSavedId] = useState<string | null>(null);
  const savedAudioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const savedAudioUrlRef = useRef<string | null>(null);

  // Clean up object URLs and recording streams on unmount
  useEffect(() => {
    return () => {
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      if (savedAudioUrlRef.current) URL.revokeObjectURL(savedAudioUrlRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close().catch(() => {});
    };
  }, [recordedUrl]);

  const totalScore = Math.round(
    (scores.makhraj + scores.tajwid + scores.iramaJiharkah + scores.kelancaran) / 4
  );
  const currentPredikat = computePredikat(totalScore);
  const currentPredikatStyle = getPredikatBadgeStyle(currentPredikat);

  const startRecording = async () => {
    setRecordError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setRecordError('Browser ini tidak mendukung perekaman mikrofon.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        const url = URL.createObjectURL(blob);
        setRecordedBlob(blob);
        setRecordedUrl(url);
        stream.getTracks().forEach((t) => t.stop());
      };

      // Live Web Audio API level analyzer
      const AudioContextClass =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateBars = () => {
        analyser.getByteFrequencyData(dataArray);
        const bars = Array.from({ length: 16 }, (_, idx) => {
          const val = dataArray[idx % dataArray.length] || 0;
          return Math.max(12, Math.min(100, Math.round((val / 255) * 100)));
        });
        setAudioLevels(bars);
        rafRef.current = requestAnimationFrame(updateBars);
      };
      updateBars();

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setRecordError(
        'Izin mikrofon ditolak atau perangkat audio tidak ditemukan. Anda tetap dapat mengisi evaluasi manual di bawah.'
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
    audioCtxRef.current?.close().catch(() => {});
    setIsRecording(false);
    setAudioLevels(new Array(16).fill(12));
  };

  const clearRecording = () => {
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedBlob(null);
    setRecordedUrl(null);
    setRecordSeconds(0);
  };

  const handleSaveSantri = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddSantri({
      name: trimmed,
      halaqah: newHalaqah.trim() || 'Halaqah Al-Fatihah',
      pembimbing: newPembimbing.trim() || 'Ustadz Pembimbing',
      targetPekan: Math.max(1, Number(newTargetPekan) || 8),
    });
    setNewName('');
    setShowAddSantri(false);
  };

  const handleSubmitEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    const evalId = `eval-${Date.now()}`;
    let audioRecordingId: string | undefined;

    if (recordedBlob) {
      audioRecordingId = `rec-${evalId}`;
      try {
        await saveRecordingBlob(audioRecordingId, recordedBlob);
      } catch {
        audioRecordingId = undefined;
      }
    }

    const newEval: SetoranEvaluation = {
      id: evalId,
      santriId: activeSantri.id,
      pekanKe: Math.max(1, Number(pekanKe) || 1),
      tanggal,
      jenisSetoran,
      scores: { ...scores },
      totalScore,
      predikat: currentPredikat,
      ayatStatus: { ...ayatStatus },
      catatan:
        catatan.trim() ||
        'Setoran bacaan Surah Al-Fatihah Irama Jiharkah telah dievaluasi.',
      penilai: penilai.trim() || activeSantri.pembimbing,
      audioRecordingId,
      audioDurationSec: recordedBlob ? recordSeconds : undefined,
    };

    onAddEvaluation(newEval);
    setCatatan('');
    clearRecording();
    setSubmitNotice(`Evaluasi Pekan ke-${newEval.pekanKe} untuk ${activeSantri.name} berhasil disimpan.`);
    window.setTimeout(() => setSubmitNotice(null), 5000);
  };

  const handlePlaySavedAudio = async (evalItem: SetoranEvaluation) => {
    if (!evalItem.audioRecordingId) return;
    if (playingSavedId === evalItem.id) {
      savedAudioPlayerRef.current?.pause();
      setPlayingSavedId(null);
      return;
    }

    const blob = await getRecordingBlob(evalItem.audioRecordingId);
    if (!blob) {
      setRecordError('Berkas audio setoran tersimpan di perangkat sebelumnya atau telah dihapus.');
      return;
    }
    if (savedAudioUrlRef.current) URL.revokeObjectURL(savedAudioUrlRef.current);
    const url = URL.createObjectURL(blob);
    savedAudioUrlRef.current = url;

    if (savedAudioPlayerRef.current) {
      savedAudioPlayerRef.current.src = url;
      savedAudioPlayerRef.current
        .play()
        .then(() => setPlayingSavedId(evalItem.id))
        .catch(() => setPlayingSavedId(null));
    }
  };

  const handleExportJson = () => {
    const payload = {
      lembaga: 'PPQ Daarul Anwar',
      program: 'Talaqqi Murattal Surah Al-Fatihah Irama Jiharkah',
      exportedAt: new Date().toISOString(),
      santri: activeSantri,
      riwayatEvaluasi: santriEvaluations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `evaluasi-setoran-${activeSantri.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Filtered evaluations for display
  const filteredEvaluations = useMemo(() => {
    const list = [...santriEvaluations].reverse();
    if (filterPredikat === 'all') return list;
    return list.filter((e) => e.predikat === filterPredikat);
  }, [santriEvaluations, filterPredikat]);

  // Periodic stats
  const averageScore = useMemo(() => {
    if (santriEvaluations.length === 0) return 0;
    const sum = santriEvaluations.reduce((acc, item) => acc + item.totalScore, 0);
    return Math.round(sum / santriEvaluations.length);
  }, [santriEvaluations]);

  const latestEval =
    santriEvaluations.length > 0 ? santriEvaluations[santriEvaluations.length - 1] : null;

  const lancarCount = useMemo(() => {
    if (!latestEval) return 0;
    return Object.values(latestEval.ayatStatus).filter((v) => v === 'lancar').length;
  }, [latestEval]);

  // SVG Chart Path for Periodic Trend
  const trendChart = useMemo(() => {
    const width = 560;
    const height = 180;
    const padX = 42;
    const padY = 24;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;

    if (santriEvaluations.length === 0) return null;

    const pts = santriEvaluations.map((ev, idx) => {
      const x =
        santriEvaluations.length === 1
          ? padX + innerW / 2
          : padX + (idx / (santriEvaluations.length - 1)) * innerW;
      const clamped = Math.max(50, Math.min(100, ev.totalScore));
      const y = padY + ((100 - clamped) / 50) * innerH;
      return { x, y, ev };
    });

    const line = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const area =
      pts.length > 1
        ? `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${height - padY} L ${pts[0].x.toFixed(1)} ${height - padY} Z`
        : '';

    const yFor = (scoreVal: number) => padY + ((100 - scoreVal) / 50) * innerH;

    return { width, height, padX, padY, pts, line, area, yFor };
  }, [santriEvaluations]);

  return (
    <section
      id="evaluasi-setoran"
      className="border-t border-[#E4E9E5] bg-white py-12"
    >
      <audio
        ref={savedAudioPlayerRef}
        onEnded={() => setPlayingSavedId(null)}
        className="hidden"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header & Multi-User Santri Switcher */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#E4E9E5] pb-8 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#1B5E32]">
              Evaluasi Setoran Bacaan Berkala
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-[#17211B] sm:text-3xl">
              Rekap &amp; Penilaian Setoran Per Santri
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[#526057]">
              Rekam bacaan langsung, nilai empat pilar tajwid &amp; Irama Jiharkah secara berkala,
              serta pantau grafik perkembangan setiap pengguna dari pekan ke pekan.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-3">
            <div>
              <label htmlFor="santri-select" className="block text-[11px] font-semibold text-[#526057]">
                Pilih Profil Santri / Pengguna
              </label>
              <select
                id="santri-select"
                value={activeSantri.id}
                onChange={(e) => onSelectSantri(e.target.value)}
                className="mt-1 rounded-lg border border-[#D4DDD6] bg-[#FAFBF9] px-3 py-2 text-sm font-semibold text-[#17211B] focus:border-[#1B5E32] focus:outline-none"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.halaqah})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowAddSantri((s) => !s)}
              className="mt-4 inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1B5E32] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B5E32] transition-colors hover:bg-[#1B5E32] hover:text-white"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Tambah Santri
            </button>
          </div>
        </div>

        {/* Add Santri Inline Form */}
        {showAddSantri && (
          <form
            onSubmit={handleSaveSantri}
            className="no-print mt-6 rounded-xl border border-[#1B5E32]/30 bg-[#FAFBF9] p-6"
          >
            <h3 className="font-display text-base font-bold text-[#17211B]">
              Daftarkan Profil Santri / Pengguna Baru
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-[#17211B]">
                  Nama Lengkap Santri
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: Muhammad Zayd"
                  className="mt-1 w-full rounded-lg border border-[#D4DDD6] bg-white px-3 py-2 text-sm text-[#17211B] focus:border-[#1B5E32] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17211B]">
                  Halaqah / Kelas
                </label>
                <input
                  type="text"
                  value={newHalaqah}
                  onChange={(e) => setNewHalaqah(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DDD6] bg-white px-3 py-2 text-sm text-[#17211B] focus:border-[#1B5E32] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17211B]">
                  Ustadz / Musyrif Pembimbing
                </label>
                <input
                  type="text"
                  value={newPembimbing}
                  onChange={(e) => setNewPembimbing(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DDD6] bg-white px-3 py-2 text-sm text-[#17211B] focus:border-[#1B5E32] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17211B]">
                  Target Evaluasi (Pekan)
                </label>
                <input
                  type="number"
                  min={1}
                  max={52}
                  value={newTargetPekan}
                  onChange={(e) => setNewTargetPekan(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#D4DDD6] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#17211B] focus:border-[#1B5E32] focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <button
                type="submit"
                className="rounded-lg bg-[#1B5E32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#154A27]"
              >
                Simpan Profil Santri
              </button>
              <button
                type="button"
                onClick={() => setShowAddSantri(false)}
                className="rounded-lg border border-[#D4DDD6] bg-white px-4 py-2 text-xs font-semibold text-[#526057] hover:text-[#17211B]"
              >
                Batal
              </button>
            </div>
          </form>
        )}

        {/* Active Santri Periodic Summary KPI Row */}
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E4E9E5] bg-[#FAFBF9] p-4">
            <p className="text-xs text-[#526057]">Santri &amp; Pembimbing</p>
            <p className="mt-1 truncate text-base font-bold text-[#17211B]">{activeSantri.name}</p>
            <p className="mt-0.5 truncate text-xs text-[#526057]">{activeSantri.pembimbing}</p>
          </div>

          <div className="rounded-xl border border-[#E4E9E5] bg-[#FAFBF9] p-4">
            <p className="text-xs text-[#526057]">Rata-Rata Skor Berkala</p>
            <p className="font-mono mt-1 text-2xl font-bold tabular-nums text-[#1B5E32]">
              {averageScore} <span className="text-xs font-normal text-[#526057]">/ 100</span>
            </p>
            <p className="mt-0.5 text-xs text-[#526057]">
              Dari {santriEvaluations.length} sesi setoran
            </p>
          </div>

          <div className="rounded-xl border border-[#E4E9E5] bg-[#FAFBF9] p-4">
            <p className="text-xs text-[#526057]">Predikat Terakhir</p>
            <p className="mt-1 text-base font-bold text-[#17211B]">
              {latestEval ? latestEval.predikat : 'Belum Ada'}
            </p>
            <p className="font-mono mt-0.5 text-xs tabular-nums text-[#526057]">
              {latestEval ? `Pekan ke-${latestEval.pekanKe} · ${latestEval.tanggal}` : 'Silakan setor bacaan'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E4E9E5] bg-[#FAFBF9] p-4">
            <p className="text-xs text-[#526057]">Ketuntasan Ayat (Terakhir)</p>
            <p className="font-mono mt-1 text-2xl font-bold tabular-nums text-[#B8862D]">
              {lancarCount} <span className="text-xs font-normal text-[#526057]">/ 7 Ayat</span>
            </p>
            <p className="mt-0.5 text-xs text-[#526057]">
              Target program: {activeSantri.targetPekan} pekan
            </p>
          </div>
        </div>

        {/* Main 2-Column Evaluation Workspace */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Audio Recorder + Periodic Rubric Form */}
          <div className="no-print space-y-6 lg:col-span-6">
            {/* Voice Recitation Recording Studio */}
            <div className="rounded-xl border border-[#E4E9E5] bg-[#FAFBF9] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#17211B]">
                    Rekam Setoran Bacaan (Opsional)
                  </h3>
                  <p className="mt-1 text-xs text-[#526057]">
                    Rekam bacaan Surah Al-Fatihah Anda dengan irama Jiharkah untuk didengarkan
                    kembali dan dilampirkan pada riwayat setoran pekan ini.
                  </p>
                </div>
                <span className="font-mono shrink-0 text-sm font-bold tabular-nums text-[#17211B]">
                  {formatTimeMMSS(recordSeconds)}
                </span>
              </div>

              {/* Live Level Bars (only active during real MediaRecorder stream) */}
              <div
                className="mt-4 flex h-12 items-end justify-between gap-1 rounded-lg border border-[#E4E9E5] bg-white px-3 py-2"
                aria-hidden="true"
              >
                {audioLevels.map((lvl, idx) => (
                  <div
                    key={idx}
                    className={`w-full rounded-xs transition-all duration-75 ${
                      isRecording ? 'bg-[#1B5E32]' : 'bg-[#D4DDD6]'
                    }`}
                    style={{ height: `${lvl}%` }}
                  />
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1B5E32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#154A27]"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    Mulai Rekam Setoran
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#B91C1C] px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    Hentikan Rekaman
                  </button>
                )}

                {recordedUrl && !isRecording && (
                  <button
                    type="button"
                    onClick={clearRecording}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DDD6] bg-white px-3 py-2 text-xs font-semibold text-[#526057] hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus Rekaman
                  </button>
                )}
              </div>

              {recordedUrl && !isRecording && (
                <div className="mt-4 rounded-lg border border-[#1B5E32]/30 bg-white p-3">
                  <p className="mb-1.5 text-xs font-semibold text-[#1B5E32]">
                    Pratinjau Rekaman Setoran Anda ({formatTimeMMSS(recordSeconds)})
                  </p>
                  <audio controls src={recordedUrl} className="h-9 w-full" />
                </div>
              )}

              {recordError && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                  <span>{recordError}</span>
                </div>
              )}
            </div>

            {/* Rubric Scoring Form */}
            <form
              onSubmit={handleSubmitEvaluation}
              className="rounded-xl border border-[#E4E9E5] bg-white p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E9E5] pb-4">
                <h3 className="font-display text-lg font-bold text-[#17211B]">
                  Form Penilaian Setoran Berkala
                </h3>
                <div
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${currentPredikatStyle.border} ${currentPredikatStyle.bg} ${currentPredikatStyle.text}`}
                >
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{totalScore}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentPredikatStyle.label}</span>
                </div>
              </div>

              {/* Metadata Inputs */}
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#17211B]">Pekan Ke-</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={pekanKe}
                    onChange={(e) => setPekanKe(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#D4DDD6] bg-[#FAFBF9] px-3 py-2 font-mono text-sm tabular-nums text-[#17211B] focus:border-[#1B5E32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#17211B]">
                    Tanggal Setoran
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DDD6] bg-[#FAFBF9] px-3 py-2 font-mono text-sm tabular-nums text-[#17211B] focus:border-[#1B5E32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#17211B]">
                    Jenis Evaluasi
                  </label>
                  <select
                    value={jenisSetoran}
                    onChange={(e) =>
                      setJenisSetoran(e.target.value as SetoranEvaluation['jenisSetoran'])
                    }
                    className="mt-1 w-full rounded-lg border border-[#D4DDD6] bg-[#FAFBF9] px-3 py-2 text-sm text-[#17211B] focus:border-[#1B5E32] focus:outline-none"
                  >
                    <option value="Setoran Pekanan">Setoran Pekanan</option>
                    <option value="Talaqqi Harian">Talaqqi Harian</option>
                    <option value="Ujian Maqam Jiharkah">Ujian Maqam Jiharkah</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#17211B]">
                    Penilai / Musyrif
                  </label>
                  <input
                    type="text"
                    required
                    value={penilai}
                    onChange={(e) => setPenilai(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DDD6] bg-[#FAFBF9] px-3 py-2 text-sm text-[#17211B] focus:border-[#1B5E32] focus:outline-none"
                  />
                </div>
              </div>

              {/* 4 Pillar Sliders with explicit numeric values & units */}
              <div className="mt-6 space-y-4">
                {(
                  [
                    {
                      key: 'makhraj',
                      label: 'Makhorijul Huruf & Shifat',
                      hint: "Kejelasan Ḥa, 'Ain, Ṣād, Ḍād, Ghain, Qaf",
                    },
                    {
                      key: 'tajwid',
                      label: 'Hukum Tajwid & Panjang Mad',
                      hint: "Al-Syamsiyah/Qamariyah, Idzhar, Mad 'Aridh & Mad Lazim 6H",
                    },
                    {
                      key: 'iramaJiharkah',
                      label: 'Kesesuaian Irama Jiharkah',
                      hint: 'Alur Qarar, Nawa, puncak Jawab, dan Nuzul penutup',
                    },
                    {
                      key: 'kelancaran',
                      label: 'Kelancaran, Nafas & Adab Tartil',
                      hint: 'Kestabilan tempo, ketepatan waqaf dan ibtida',
                    },
                  ] as const
                ).map((item) => (
                  <div key={item.key} className="rounded-lg border border-[#E4E9E5] bg-[#FAFBF9] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#17211B]">{item.label}</span>
                      <span className="font-mono text-xs font-bold tabular-nums text-[#1B5E32]">
                        {scores[item.key]} / 100
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#526057]">{item.hint}</p>
                    <input
                      type="range"
                      min={50}
                      max={100}
                      step={1}
                      value={scores[item.key]}
                      onChange={(e) =>
                        setScores((prev) => ({ ...prev, [item.key]: Number(e.target.value) }))
                      }
                      aria-label={item.label}
                      className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#E4E9E5] accent-[#1B5E32]"
                    />
                  </div>
                ))}
              </div>

              {/* Per-Ayat Checklist */}
              <div className="mt-6">
                <p className="text-xs font-semibold text-[#17211B]">
                  Checklist Evaluasi Per Ayat (Ayat 1–7)
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {AYAT_KEYS.map((item) => {
                    const st = ayatStatus[item.key] ?? 'belum';
                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#E4E9E5] bg-[#FAFBF9] px-3 py-2"
                      >
                        <span className="text-xs font-semibold text-[#17211B]">{item.label}</span>
                        <select
                          aria-label={`Status ${item.label}`}
                          value={st}
                          onChange={(e) =>
                            setAyatStatus((prev) => ({
                              ...prev,
                              [item.key]: e.target.value as AyatStatus,
                            }))
                          }
                          className="rounded border border-[#D4DDD6] bg-white px-2 py-1 text-xs font-medium text-[#17211B] focus:border-[#1B5E32] focus:outline-none"
                        >
                          <option value="lancar">Lancar</option>
                          <option value="perbaikan">Perlu Perbaikan</option>
                          <option value="belum">Belum Setor</option>
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Catatan Pembimbing */}
              <div className="mt-5">
                <label className="block text-xs font-semibold text-[#17211B]">
                  Catatan Pembimbing / Refleksi Santri
                </label>
                <textarea
                  rows={3}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Catat huruf yang perlu dilatih, panjang mad, atau kestabilan cengkok Jiharkah..."
                  className="mt-1.5 w-full rounded-lg border border-[#D4DDD6] bg-[#FAFBF9] px-3 py-2 text-sm text-[#17211B] focus:border-[#1B5E32] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-[#1B5E32] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#154A27]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Simpan Evaluasi Setoran Pekan ke-{pekanKe}
              </button>

              {submitNotice && (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#1B5E32]/30 bg-[#1B5E32]/10 px-3 py-2 text-xs font-semibold text-[#1B5E32]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{submitNotice}</span>
                </div>
              )}
            </form>
          </div>

          {/* Right Column: Periodic Progress Trend Chart & History Log */}
          <div className="space-y-6 lg:col-span-6">
            {/* Periodic Score Progress Chart */}
            <div className="rounded-xl border border-[#E4E9E5] bg-[#FAFBF9] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#17211B]">
                    Grafik Perkembangan Berkala
                  </h3>
                  <p className="text-xs text-[#526057]">
                    Tren nilai rata-rata setoran {activeSantri.name} per pekan
                  </p>
                </div>
                <div className="no-print flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DDD6] bg-white px-3 py-1.5 text-xs font-semibold text-[#17211B] hover:border-[#1B5E32]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Ekspor JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DDD6] bg-white px-3 py-1.5 text-xs font-semibold text-[#17211B] hover:border-[#1B5E32]"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    Cetak Rapor
                  </button>
                </div>
              </div>

              {trendChart ? (
                <div className="mt-4 rounded-lg border border-[#E4E9E5] bg-white p-4">
                  <svg
                    viewBox={`0 0 ${trendChart.width} ${trendChart.height}`}
                    className="h-44 w-full"
                    role="img"
                    aria-label="Grafik perkembangan nilai setoran santri per pekan"
                  >
                    <defs>
                      <linearGradient id="evalAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1B5E32" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="#1B5E32" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {/* Gridlines: 100, 90 (Mumtaz), 70 (Jayyid) */}
                    {[100, 90, 70, 50].map((val) => {
                      const y = trendChart.yFor(val);
                      return (
                        <g key={val}>
                          <line
                            x1={trendChart.padX}
                            y1={y}
                            x2={trendChart.width - trendChart.padX}
                            y2={y}
                            stroke={val === 90 ? '#1B5E32' : '#E4E9E5'}
                            strokeOpacity={val === 90 ? 0.35 : 1}
                            strokeDasharray={val === 90 || val === 70 ? '4 4' : undefined}
                          />
                          <text
                            x={8}
                            y={y + 4}
                            fontSize="10"
                            fill="#526057"
                            className="font-mono"
                          >
                            {val}
                          </text>
                        </g>
                      );
                    })}

                    {trendChart.area && (
                      <path d={trendChart.area} fill="url(#evalAreaGrad)" />
                    )}
                    {trendChart.pts.length > 1 && (
                      <path
                        d={trendChart.line}
                        fill="none"
                        stroke="#1B5E32"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {trendChart.pts.map((pt) => (
                      <g key={pt.ev.id}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="5"
                          fill="#FFFFFF"
                          stroke="#1B5E32"
                          strokeWidth="2.5"
                        />
                        <text
                          x={pt.x}
                          y={pt.y - 10}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="600"
                          fill="#17211B"
                          className="font-mono"
                        >
                          {pt.ev.totalScore}
                        </text>
                        <text
                          x={pt.x}
                          y={trendChart.height - 6}
                          textAnchor="middle"
                          fontSize="10"
                          fill="#526057"
                          className="font-mono"
                        >
                          P{pt.ev.pekanKe}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>
              ) : (
                <div className="mt-4 rounded-lg border border-dashed border-[#D4DDD6] bg-white p-8 text-center text-sm text-[#526057]">
                  Belum ada data setoran untuk santri ini. Tambahkan setoran pertama di formulir
                  sebelah kiri.
                </div>
              )}
            </div>

            {/* History Log & Per-Ayat Breakdown */}
            <div className="rounded-xl border border-[#E4E9E5] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E9E5] pb-4">
                <h3 className="font-display text-lg font-bold text-[#17211B]">
                  Riwayat Evaluasi Setoran
                </h3>

                <select
                  aria-label="Filter riwayat berdasarkan predikat"
                  value={filterPredikat}
                  onChange={(e) => setFilterPredikat(e.target.value)}
                  className="no-print rounded-lg border border-[#D4DDD6] bg-[#FAFBF9] px-3 py-1.5 text-xs font-semibold text-[#17211B] focus:border-[#1B5E32] focus:outline-none"
                >
                  <option value="all">Semua Predikat</option>
                  <option value="Mumtaz">Mumtaz</option>
                  <option value="Jayyid Jiddan">Jayyid Jiddan</option>
                  <option value="Jayyid">Jayyid</option>
                  <option value="Perlu Murajaah">Perlu Murajaah</option>
                </select>
              </div>

              {filteredEvaluations.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#526057]">
                  Tidak ada catatan setoran yang sesuai dengan filter ini.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {filteredEvaluations.map((ev) => {
                    const pStyle = getPredikatBadgeStyle(ev.predikat);
                    const isAudioPlaying = playingSavedId === ev.id;
                    return (
                      <article
                        key={ev.id}
                        className="rounded-xl border border-[#E4E9E5] bg-[#FAFBF9] p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#526057]">
                              <span className="font-mono font-bold text-[#17211B]">
                                Pekan {ev.pekanKe}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{ev.tanggal}</span>
                              <span aria-hidden="true">·</span>
                              <span>{ev.jenisSetoran}</span>
                            </div>
                            <p className="mt-1 text-xs text-[#526057]">
                              Penilai: <span className="font-semibold text-[#17211B]">{ev.penilai}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${pStyle.border} ${pStyle.bg} ${pStyle.text}`}
                            >
                              <span className="font-mono tabular-nums">{ev.totalScore}</span>
                              <span aria-hidden="true">·</span>
                              <span>{ev.predikat}</span>
                            </span>

                            <button
                              type="button"
                              onClick={() => {
                                if (ev.audioRecordingId) {
                                  void deleteRecordingBlob(ev.audioRecordingId);
                                }
                                onDeleteEvaluation(ev.id, ev.audioRecordingId);
                              }}
                              title="Hapus entri evaluasi"
                              aria-label={`Hapus evaluasi pekan ${ev.pekanKe}`}
                              className="no-print rounded-md p-1.5 text-[#526057] hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {/* 4-Aspect Mini Score Table (tabular-nums) */}
                        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#E4E9E5] pt-3 sm:grid-cols-4">
                          <div>
                            <span className="block text-[11px] text-[#526057]">Makhraj</span>
                            <span className="font-mono text-xs font-bold tabular-nums text-[#17211B]">
                              {ev.scores.makhraj}/100
                            </span>
                          </div>
                          <div>
                            <span className="block text-[11px] text-[#526057]">Tajwid &amp; Mad</span>
                            <span className="font-mono text-xs font-bold tabular-nums text-[#17211B]">
                              {ev.scores.tajwid}/100
                            </span>
                          </div>
                          <div>
                            <span className="block text-[11px] text-[#526057]">Jiharkah</span>
                            <span className="font-mono text-xs font-bold tabular-nums text-[#17211B]">
                              {ev.scores.iramaJiharkah}/100
                            </span>
                          </div>
                          <div>
                            <span className="block text-[11px] text-[#526057]">Kelancaran</span>
                            <span className="font-mono text-xs font-bold tabular-nums text-[#17211B]">
                              {ev.scores.kelancaran}/100
                            </span>
                          </div>
                        </div>

                        {/* Per-Ayat Status Summary */}
                        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                          {AYAT_KEYS.map((ak) => {
                            const status = ev.ayatStatus[ak.key] ?? 'belum';
                            return (
                              <span
                                key={ak.key}
                                className={`font-medium ${
                                  status === 'lancar'
                                    ? 'text-[#1B5E32]'
                                    : status === 'perbaikan'
                                      ? 'text-[#9A6E1F]'
                                      : 'text-[#526057]'
                                }`}
                              >
                                {ak.label}:{' '}
                                {status === 'lancar'
                                  ? 'Lancar'
                                  : status === 'perbaikan'
                                    ? 'Perbaikan'
                                    : 'Belum'}
                              </span>
                            );
                          })}
                        </div>

                        <p className="mt-2.5 text-xs leading-relaxed text-[#17211B]">
                          &ldquo;{ev.catatan}&rdquo;
                        </p>

                        {ev.audioRecordingId && (
                          <div className="no-print mt-3">
                            <button
                              type="button"
                              onClick={() => void handlePlaySavedAudio(ev)}
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#1B5E32]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#1B5E32] hover:bg-[#1B5E32] hover:text-white"
                            >
                              {isAudioPlaying ? (
                                <>
                                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                                  Jeda Rekaman Santri
                                </>
                              ) : (
                                <>
                                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                                  Putar Rekaman Santri (
                                  {ev.audioDurationSec
                                    ? formatTimeMMSS(ev.audioDurationSec)
                                    : 'Audio'}
                                  )
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
