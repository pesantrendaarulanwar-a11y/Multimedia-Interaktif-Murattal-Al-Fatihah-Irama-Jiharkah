import React, { useState } from 'react';
import { BookOpen, Eye, EyeOff, Play, Volume2 } from 'lucide-react';
import { FATIHAH_SEGMENTS, TAJWID_RULES, TAJWID_RULE_LIST } from '../data/fatihahData';
import { ArabicWordToken, AyatSegment, TajwidRuleId } from '../types/quran';

interface TajwidMushafSectionProps {
  showTajwidColors: boolean;
  onToggleTajwidColors: () => void;
  selectedTokenInfo: { token: ArabicWordToken; segment: AyatSegment } | null;
  onSelectToken: (token: ArabicWordToken, segment: AyatSegment) => void;
  onPlaySegment: (segmentIndex: number) => void;
}

export const TajwidMushafSection: React.FC<TajwidMushafSectionProps> = ({
  showTajwidColors,
  onToggleTajwidColors,
  selectedTokenInfo,
  onSelectToken,
  onPlaySegment,
}) => {
  const [activeFilterRule, setActiveFilterRule] = useState<TajwidRuleId | 'all'>('all');

  const activeInspection = selectedTokenInfo ?? {
    token: FATIHAH_SEGMENTS[8].tokens[4], // الضَّاۤ (Mad Lazim Mutsaqqal Kalimi) as meaningful initial inspection
    segment: FATIHAH_SEGMENTS[8],
  };

  const inspectedRule = activeInspection.token.ruleId
    ? TAJWID_RULES[activeInspection.token.ruleId]
    : null;
  const inspectedSecondaryRule = activeInspection.token.secondaryRuleId
    ? TAJWID_RULES[activeInspection.token.secondaryRuleId]
    : null;

  const inspectedSegmentIdx = FATIHAH_SEGMENTS.findIndex(
    (s) => s.id === activeInspection.segment.id
  );

  return (
    <section
      id="panduan-tajwid"
      className="border-t border-[#E4E9E5] bg-white py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header & Color Mode Toggle */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#1B5E32]">
              Panduan Tajwid Berwarna
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-[#17211B] sm:text-3xl">
              Mushaf Surah Al-Fatihah Interaktif
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[#526057]">
              Pilih salah satu hukum tajwid pada legenda untuk menyorot penerapannya, atau ketuk kata
              berbahasa Arab untuk mempelajari makhraj dan ukuran harakatnya.
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleTajwidColors}
            className={`inline-flex items-center gap-2 self-start whitespace-nowrap rounded-lg border px-4 py-2 text-xs font-semibold transition-colors sm:self-auto ${
              showTajwidColors
                ? 'border-[#1B5E32] bg-[#1B5E32] text-white'
                : 'border-[#E4E9E5] bg-[#FAFBF9] text-[#17211B] hover:border-[#1B5E32]'
            }`}
          >
            {showTajwidColors ? (
              <>
                <Eye className="h-4 w-4" aria-hidden="true" />
                Warna Tajwid: Aktif
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                Warna Tajwid: Nonaktif
              </>
            )}
          </button>
        </div>

        {/* Dual-Coded Interactive Tajwid Filter Legend (Color + Explicit Text Label + Harakat) */}
        <div className="mt-6 rounded-xl border border-[#E4E9E5] bg-[#FAFBF9] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#17211B]">
              Filter Kaidah Tajwid (9 Kaidah Utama)
            </span>
            {activeFilterRule !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveFilterRule('all')}
                className="text-xs font-semibold text-[#1B5E32] underline underline-offset-4"
              >
                Tampilkan Semua Kaidah
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {TAJWID_RULE_LIST.map((rule) => {
              const isSelected = activeFilterRule === rule.id;
              return (
                <button
                  key={rule.id}
                  type="button"
                  onClick={() =>
                    setActiveFilterRule((prev) => (prev === rule.id ? 'all' : rule.id))
                  }
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                    isSelected
                      ? 'border-[#17211B] bg-white shadow-xs'
                      : 'border-[#E4E9E5] bg-white hover:border-[#1B5E32]/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-sm border border-black/10"
                      style={{ backgroundColor: rule.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-xs font-semibold text-[#17211B]">
                      {rule.shortLabel}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-[#526057]">
                    {rule.harakat}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Mushaf + Tajwid Inspector Split */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Full Ayat List (Ta'awudz + Ayat 1-7) */}
          <div className="space-y-3 lg:col-span-7">
            {FATIHAH_SEGMENTS.map((segment, segIdx) => (
              <div
                key={segment.id}
                className="rounded-xl border border-[#E4E9E5] bg-[#FAFBF9] p-5 transition-colors hover:border-[#1B5E32]/40"
              >
                <div className="mb-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs text-[#526057]">
                    <span className="font-semibold text-[#17211B]">{segment.label}</span>
                    <span aria-hidden="true">·</span>
                    <span>{segment.maqam.tanggaNada}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPlaySegment(segIdx)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E4E9E5] bg-white px-2.5 py-1 text-xs font-semibold text-[#1B5E32] transition-colors hover:border-[#1B5E32] hover:bg-[#1B5E32] hover:text-white"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Dengar
                  </button>
                </div>

                {/* Arabic Line */}
                <p
                  className="font-arabic text-right text-2xl leading-[2.3] sm:text-3xl"
                  dir="rtl"
                  lang="ar"
                >
                  {segment.tokens.map((token, tIdx) => {
                    const primaryRule = token.ruleId ? TAJWID_RULES[token.ruleId] : undefined;
                    const matchesFilter =
                      activeFilterRule === 'all' ||
                      token.ruleId === activeFilterRule ||
                      token.secondaryRuleId === activeFilterRule;

                    const isInspected = activeInspection.token.id === token.id;

                    const tokenColor =
                      showTajwidColors && primaryRule && matchesFilter
                        ? primaryRule.color
                        : activeFilterRule !== 'all' && !matchesFilter
                          ? '#9CA3AF'
                          : '#17211B';

                    return (
                      <React.Fragment key={token.id}>
                        <button
                          type="button"
                          onClick={() => onSelectToken(token, segment)}
                          style={{ color: tokenColor }}
                          className={`inline cursor-pointer rounded px-0.5 transition-opacity focus-visible:outline-2 focus-visible:outline-[#1B5E32] ${
                            isInspected
                              ? 'bg-[#B8862D]/15 underline decoration-[#B8862D] decoration-2 underline-offset-8'
                              : 'hover:bg-[#1B5E32]/10'
                          }`}
                        >
                          {token.text}
                        </button>
                        {tIdx < segment.tokens.length - 1 ? ' ' : ''}
                      </React.Fragment>
                    );
                  })}
                  {segment.ayatNumber !== null && (
                    <span className="mr-2.5 inline-block font-arabic text-xl text-[#B8862D]">
                      ﴿{segment.ayatNumber.toLocaleString('ar-EG')}﴾
                    </span>
                  )}
                </p>

                <p className="mt-2 text-xs italic text-[#1B5E32]">{segment.transliteration}</p>
                <p className="mt-0.5 text-xs text-[#526057]">{segment.translation}</p>
              </div>
            ))}
          </div>

          {/* Right: Sticky Tajwid & Makhraj Inspector */}
          <div className="lg:col-span-5">
            <div className="sticky top-20 rounded-xl border border-[#E4E9E5] bg-white p-6">
              <div className="flex items-center justify-between border-b border-[#E4E9E5] pb-4">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#1B5E32]" aria-hidden="true" />
                  <h3 className="font-display text-lg font-semibold text-[#17211B]">
                    Inspektor Tajwid &amp; Makhraj
                  </h3>
                </div>
                <span className="text-xs font-medium text-[#526057]">
                  {activeInspection.segment.shortLabel}
                </span>
              </div>

              {/* Selected Arabic Word Spotlight */}
              <div className="mt-5 rounded-lg border border-[#E4E9E5] bg-[#FAFBF9] px-5 py-6 text-center">
                <p
                  className="font-arabic text-5xl leading-relaxed"
                  dir="rtl"
                  lang="ar"
                  style={{ color: inspectedRule ? inspectedRule.color : '#17211B' }}
                >
                  {activeInspection.token.text}
                </p>
                <p className="mt-2 text-sm font-semibold text-[#17211B]">
                  {activeInspection.token.wordTranslit}
                </p>
              </div>

              {/* Primary Tajwid Rule Details */}
              <div className="mt-5 space-y-4">
                {inspectedRule ? (
                  <div className="rounded-lg border border-[#E4E9E5] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-xs font-bold text-[#17211B]">
                        <span
                          className="h-3 w-3 rounded-xs"
                          style={{ backgroundColor: inspectedRule.color }}
                          aria-hidden="true"
                        />
                        {inspectedRule.name}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#526057]">
                        {inspectedRule.harakat}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#526057]">
                      {inspectedRule.description}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#17211B]">
                      <span className="font-semibold">Cara Membaca:</span> {inspectedRule.howToRead}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#E4E9E5] p-4">
                    <p className="text-xs font-semibold text-[#17211B]">Kaidah Makhraj &amp; Harakat</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#526057]">
                      Kata ini dibaca sesuai harakat aslinya (1 ketuk) dengan makhraj huruf yang
                      bersih tanpa pemanjangan Mad.
                    </p>
                  </div>
                )}

                {inspectedSecondaryRule && (
                  <div className="rounded-lg border border-[#E4E9E5] bg-[#FAFBF9] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-xs font-bold text-[#17211B]">
                        <span
                          className="h-3 w-3 rounded-xs"
                          style={{ backgroundColor: inspectedSecondaryRule.color }}
                          aria-hidden="true"
                        />
                        Hukum Tambahan: {inspectedSecondaryRule.shortLabel}
                      </span>
                      <span className="font-mono text-xs text-[#526057]">
                        {inspectedSecondaryRule.harakat}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#526057]">
                      {inspectedSecondaryRule.howToRead}
                    </p>
                  </div>
                )}

                {/* Word-Specific Note */}
                <div className="rounded-lg border border-[#E4E9E5] p-4">
                  <p className="text-xs font-semibold text-[#1B5E32]">Catatan Khusus Kata Ini</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#17211B]">
                    {activeInspection.token.note}
                  </p>
                </div>

                {inspectedSegmentIdx !== -1 && (
                  <button
                    type="button"
                    onClick={() => onPlaySegment(inspectedSegmentIdx)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1B5E32] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#154A27]"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Putar Contoh Ustadz ({activeInspection.segment.shortLabel})
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
