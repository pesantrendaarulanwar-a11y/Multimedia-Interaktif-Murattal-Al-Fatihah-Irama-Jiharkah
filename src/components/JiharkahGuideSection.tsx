import React from 'react';
import { Music2, Play } from 'lucide-react';
import { FATIHAH_SEGMENTS } from '../data/fatihahData';

interface JiharkahGuideSectionProps {
  onPlaySegment: (segmentIndex: number) => void;
}

const JIHARKAH_STAGES = [
  {
    step: '01. Tangga Nada Qarar (Nada Dasar)',
    ayatList: "Ta'awudz, Ayat 1 & Ayat 3",
    targetSegmentIndex: 1,
    character: 'Hangat, rendah-menengah, dan penuh kekhusyukan',
    detail:
      'Maqam Jiharkah dibuka dengan nada dasar yang tenang pada Bismillāhir-raḥmānir-raḥīm. Jaga kejernihan makhraj tanpa getaran berlebihan agar karakter doa terasa mendalam.',
  },
  {
    step: '02. Tangga Nada Nawa (Nada Naik)',
    ayatList: 'Ayat 2 & Ayat 5',
    targetSegmentIndex: 2,
    character: 'Ceria, terang, dan penuh pengagungan',
    detail:
      'Pada "Al-ḥamdu lillāhi rabbil-‘ālamīn" dan "Iyyāka na‘budu", nada diangkat satu tingkat ke wilayah Nawa untuk memancarkan rasa syukur dan keteguhan ibadah.',
  },
  {
    step: '03. Tangga Nada Jawab (Nada Puncak)',
    ayatList: 'Ayat 6 & Ayat 7 (Bagian 1)',
    targetSegmentIndex: 6,
    character: 'Tinggi, jernih, dan penuh pengharapan',
    detail:
      'Puncak ekspresi Jiharkah berada pada permohonan "Ihdinaṣ-ṣirāṭal-mustaqīm" dan berlanjut pada "Ṣirāṭallażīna an‘amta ‘alaihim". Gunakan pernafasan perut agar suara tetap bulat.',
  },
  {
    step: '04. Tangga Nada Nuzul (Nada Penutup)',
    ayatList: 'Ayat 4 & Ayat 7 (Bagian 2)',
    targetSegmentIndex: 8,
    character: 'Menurun halus, megah pada Mad Lazim, lalu mendarat tenang',
    detail:
      'Penutup pada "wa laḍ-ḍāllīn" memadukan ketegasan Mad Lazim 6 harakat dengan penurunan nada yang lembut menuju Qarar sehingga bacaan terasa tuntas dan menyentuh.',
  },
];

export const JiharkahGuideSection: React.FC<JiharkahGuideSectionProps> = ({ onPlaySegment }) => {
  return (
    <section
      id="irama-jiharkah"
      className="border-t border-[#E4E9E5] bg-[#FAFBF9] py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#9A6E1F]">
              Peta Tangga Nada Maqam
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-[#17211B] sm:text-3xl">
              Penerapan Irama Jiharkah pada Surah Al-Fatihah
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[#526057]">
              Irama Jiharkah dikenal lembut, menenangkan, dan sangat sesuai untuk bacaan imam maupun
              talaqqi harian santri PPQ Daarul Anwar.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#526057]">
            <Music2 className="h-4 w-4 text-[#B8862D]" aria-hidden="true" />
            <span>4 Tahapan Tangga Nada</span>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {JIHARKAH_STAGES.map((stage) => {
            const targetSeg = FATIHAH_SEGMENTS[stage.targetSegmentIndex];
            return (
              <div
                key={stage.step}
                className="flex flex-col justify-between rounded-xl border border-[#E4E9E5] bg-white p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1B5E32]">{stage.ayatList}</span>
                    <span className="text-[#9A6E1F]">{stage.character}</span>
                  </div>
                  <h3 className="font-display mt-2 text-lg font-bold text-[#17211B]">
                    {stage.step}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#526057]">{stage.detail}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#E4E9E5] pt-4">
                  <span
                    className="font-arabic truncate text-xl text-[#17211B]"
                    dir="rtl"
                    lang="ar"
                  >
                    {targetSeg.arabicFull}
                  </span>
                  <button
                    type="button"
                    onClick={() => onPlaySegment(stage.targetSegmentIndex)}
                    className="ml-4 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E4E9E5] bg-[#FAFBF9] px-3 py-1.5 text-xs font-semibold text-[#1B5E32] transition-colors hover:border-[#1B5E32] hover:bg-[#1B5E32] hover:text-white"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    Putar Contoh
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
