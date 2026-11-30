import React, { useState } from 'react';
import { BookOpen, Mic, Play, Volume2 } from 'lucide-react';
import { INSTITUTION_LOGO_PATH } from '../data/fatihahData';
import { SantriProfile } from '../types/quran';

interface HeroBannerProps {
  activeSantri: SantriProfile;
  totalEvaluations: number;
  latestScore: number | null;
  onStartTalaqqi: () => void;
  onJumpToSetoran: () => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  activeSantri,
  totalEvaluations,
  latestScore,
  onStartTalaqqi,
  onJumpToSetoran,
}) => {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <section id="beranda" className="border-b border-[#E4E9E5] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left: Official Title & Institution Identity */}
          <div className="flex flex-col justify-between lg:col-span-8">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#526057]">
                <span>PPQ Daarul Anwar</span>
                <span aria-hidden="true">·</span>
                <span>Surah Al-Fatihah (QS. 1:1–7)</span>
                <span aria-hidden="true">·</span>
                <span>Maqam Jiharkah</span>
              </div>

              <h1 className="font-display mt-3 max-w-3xl text-3xl font-bold tracking-tight text-[#17211B] text-balance sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
                Talaqqi Murattal Surah Al-Fatihah Irama Jiharkah
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#526057]">
                Media pembelajaran Al-Qur&apos;an interaktif bagi santri Rumah Qur&apos;an &amp; PPQ Daarul Anwar.
                Simak talaqqi langsung ayat demi ayat, pelajari kaidah tajwid berwarna, kuasai cengkok
                Maqam Jiharkah, dan pantau evaluasi setoran bacaan secara berkala.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartTalaqqi}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#1B5E32] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#154A27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E32]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Putar Talaqqi Audio
              </button>
              <button
                type="button"
                onClick={onJumpToSetoran}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#D4DDD6] bg-[#FAFBF9] px-5 py-2.5 text-sm font-semibold text-[#17211B] transition-colors hover:border-[#1B5E32] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E32]"
              >
                <Mic className="h-4 w-4 text-[#B8862D]" aria-hidden="true" />
                Evaluasi Setoran Santri
              </button>
            </div>
          </div>

          {/* Right: Official PPQ Daarul Anwar Logo Crest */}
          <div className="flex items-center justify-center rounded-xl border border-[#E4E9E5] bg-[#FAFBF9] p-6 lg:col-span-4">
            <div className="flex flex-col items-center text-center">
              {!logoFailed ? (
                <img
                  src={INSTITUTION_LOGO_PATH}
                  alt="Logo Lembaga Rumah Qur'an PPQ Daarul Anwar"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  className="h-40 w-40 rounded-lg border border-[#E4E9E5] bg-white object-contain p-2 sm:h-44 sm:w-44"
                />
              ) : (
                <div className="flex h-40 w-40 flex-col items-center justify-center rounded-lg border border-[#E4E9E5] bg-white p-4 text-center">
                  <BookOpen className="h-10 w-10 text-[#1B5E32]" aria-hidden="true" />
                  <span className="mt-2 font-display text-sm font-bold text-[#1B5E32]">PPQ Daarul Anwar</span>
                </div>
              )}
              <p className="mt-3 font-display text-sm font-semibold text-[#17211B]">
                PPQ Daarul Anwar
              </p>
              <p className="mt-0.5 text-xs text-[#526057]">
                Lembaga Pendidikan Al-Qur&apos;an &amp; Tahfidz
              </p>
            </div>
          </div>
        </div>

        {/* Full-width 4-column overview strip */}
        <div className="mt-8 grid grid-cols-2 gap-4 border-t border-[#E4E9E5] pt-6 lg:grid-cols-4">
          <div className="flex items-start gap-3">
            <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E32]" aria-hidden="true" />
            <div>
              <p className="text-xs text-[#526057]">Rekaman Talaqqi Asli</p>
              <p className="font-mono mt-0.5 text-sm font-semibold tabular-nums text-[#17211B]">
                04:16 · Ustadz &amp; Santri
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#B8862D]" aria-hidden="true" />
            <div>
              <p className="text-xs text-[#526057]">Materi &amp; Kaidah</p>
              <p className="font-mono mt-0.5 text-sm font-semibold tabular-nums text-[#17211B]">
                7 Ayat · 9 Hukum Tajwid
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Mic className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E32]" aria-hidden="true" />
            <div>
              <p className="text-xs text-[#526057]">Santri Aktif</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-[#17211B]">
                {activeSantri.name}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[#B8862D]/40 bg-[#B8862D]/10 font-mono text-[10px] font-bold text-[#B8862D]">
              ★
            </span>
            <div>
              <p className="text-xs text-[#526057]">Riwayat Setoran</p>
              <p className="font-mono mt-0.5 text-sm font-semibold tabular-nums text-[#17211B]">
                {totalEvaluations} Kali · {latestScore !== null ? `Skor ${latestScore}` : 'Belum Ada'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
