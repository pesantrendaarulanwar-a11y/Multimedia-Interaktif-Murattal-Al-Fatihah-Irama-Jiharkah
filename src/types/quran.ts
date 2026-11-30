export type TajwidRuleId =
  | 'alif-lam-syamsiyah'
  | 'alif-lam-qamariyah'
  | 'mad-thabii'
  | 'mad-aridh'
  | 'mad-lazim'
  | 'idzhar-halqi'
  | 'idzhar-syafawi'
  | 'lafzhul-jalalah'
  | 'tasydid-tafkhim';

export interface TajwidRule {
  id: TajwidRuleId;
  name: string;
  shortLabel: string;
  color: string;
  bgTint: string;
  borderTint: string;
  harakat: string;
  description: string;
  howToRead: string;
}

export interface ArabicWordToken {
  id: string;
  text: string;
  ruleId?: TajwidRuleId;
  secondaryRuleId?: TajwidRuleId;
  wordTranslit: string;
  note: string;
}

export interface MaqamPhase {
  tanggaNada: 'Qarar (Nada Dasar)' | 'Nawa (Nada Naik)' | 'Jawab (Nada Puncak)' | 'Nuzul (Nada Turun)';
  pitchDescription: string;
  contour: number[]; // Normalized 0-100 pitch contour points
  breathTip: string;
}

export interface AyatSegment {
  id: string;
  ayatNumber: number | null; // null for Ta'awudz
  label: string;
  shortLabel: string;
  arabicFull: string;
  tokens: ArabicWordToken[];
  transliteration: string;
  translation: string;
  ustadzStart: number;
  ustadzEnd: number;
  santriStart: number;
  santriEnd: number;
  bersamaStart: number;
  bersamaEnd: number;
  maqam: MaqamPhase;
}

export type TalaqqiMode = 'talaqqi' | 'ustadz' | 'mandiri' | 'bersama';

export type AyatStatus = 'lancar' | 'perbaikan' | 'belum';

export interface SantriProfile {
  id: string;
  name: string;
  halaqah: string;
  pembimbing: string;
  targetPekan: number;
  createdAt: string;
}

export interface EvaluationScores {
  makhraj: number;
  tajwid: number;
  iramaJiharkah: number;
  kelancaran: number;
}

export interface SetoranEvaluation {
  id: string;
  santriId: string;
  pekanKe: number;
  tanggal: string;
  jenisSetoran: 'Setoran Pekanan' | 'Talaqqi Harian' | 'Ujian Maqam Jiharkah';
  scores: EvaluationScores;
  totalScore: number;
  predikat: 'Mumtaz' | 'Jayyid Jiddan' | 'Jayyid' | 'Perlu Murajaah';
  ayatStatus: Record<string, AyatStatus>; // keys: 'ayat-1' .. 'ayat-7'
  catatan: string;
  penilai: string;
  audioRecordingId?: string;
  audioDurationSec?: number;
}
