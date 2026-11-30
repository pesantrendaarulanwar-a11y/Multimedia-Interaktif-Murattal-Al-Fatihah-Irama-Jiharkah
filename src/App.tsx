/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { EvaluationSection } from './components/EvaluationSection';
import { HeroBanner } from './components/HeroBanner';
import { JiharkahGuideSection } from './components/JiharkahGuideSection';
import { TajwidMushafSection } from './components/TajwidMushafSection';
import { TalaqqiPlayerStage } from './components/TalaqqiPlayerStage';
import { TopBar } from './components/TopBar';
import {
  FATIHAH_SEGMENTS,
  INITIAL_EVALUATIONS,
  INITIAL_SANTRI_PROFILES,
} from './data/fatihahData';
import {
  ArabicWordToken,
  AyatSegment,
  SantriProfile,
  SetoranEvaluation,
} from './types/quran';

const STORAGE_PROFILES_KEY = 'daarul_anwar_santri_profiles_v1';
const STORAGE_EVALS_KEY = 'daarul_anwar_setoran_evals_v1';
const STORAGE_ACTIVE_SANTRI_KEY = 'daarul_anwar_active_santri_v1';

export default function App() {
  const [activeSegmentIndex, setActiveSegmentIndex] = useState<number>(1); // Default Ayat 1 (Bismillah)
  const [showTajwidColors, setShowTajwidColors] = useState<boolean>(true);
  const [selectedTokenInfo, setSelectedTokenInfo] = useState<{
    token: ArabicWordToken;
    segment: AyatSegment;
  } | null>(null);
  const [externalPlayRequest, setExternalPlayRequest] = useState<{
    segmentIndex: number;
    timestamp: number;
  } | null>(null);

  // Persistent Santri Profiles & Periodic Evaluations in localStorage
  const [profiles, setProfiles] = useState<SantriProfile[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PROFILES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SantriProfile[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to initial seeded profiles
    }
    return INITIAL_SANTRI_PROFILES;
  });

  const [evaluations, setEvaluations] = useState<SetoranEvaluation[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_EVALS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SetoranEvaluation[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback to initial seeded evaluations
    }
    return INITIAL_EVALUATIONS;
  });

  const [activeSantriId, setActiveSantriId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACTIVE_SANTRI_KEY);
      if (saved) return saved;
    } catch {
      // ignore
    }
    return INITIAL_SANTRI_PROFILES[0].id;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(profiles));
    } catch {
      // ignore quota errors
    }
  }, [profiles]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_EVALS_KEY, JSON.stringify(evaluations));
    } catch {
      // ignore quota errors
    }
  }, [evaluations]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_SANTRI_KEY, activeSantriId);
    } catch {
      // ignore
    }
  }, [activeSantriId]);

  const activeSantri = useMemo(() => {
    return profiles.find((p) => p.id === activeSantriId) ?? profiles[0];
  }, [profiles, activeSantriId]);

  const activeSantriEvaluations = useMemo(() => {
    return evaluations.filter((e) => e.santriId === activeSantri.id);
  }, [evaluations, activeSantri.id]);

  const latestScore = useMemo(() => {
    if (activeSantriEvaluations.length === 0) return null;
    const sorted = [...activeSantriEvaluations].sort(
      (a, b) => a.pekanKe - b.pekanKe || a.tanggal.localeCompare(b.tanggal)
    );
    return sorted[sorted.length - 1].totalScore;
  }, [activeSantriEvaluations]);

  const handlePlaySegment = (segmentIndex: number) => {
    const safeIdx = Math.max(0, Math.min(FATIHAH_SEGMENTS.length - 1, segmentIndex));
    setActiveSegmentIndex(safeIdx);
    setExternalPlayRequest({ segmentIndex: safeIdx, timestamp: Date.now() });
    document.getElementById('talaqqi-audio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectToken = (token: ArabicWordToken, segment: AyatSegment) => {
    setSelectedTokenInfo({ token, segment });
    document.getElementById('panduan-tajwid')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleAddSantri = (input: Omit<SantriProfile, 'id' | 'createdAt'>) => {
    const created: SantriProfile = {
      ...input,
      id: `santri-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setProfiles((prev) => [...prev, created]);
    setActiveSantriId(created.id);
  };

  const handleAddEvaluation = (evaluation: SetoranEvaluation) => {
    setEvaluations((prev) => [...prev, evaluation]);
  };

  const handleDeleteEvaluation = (evalId: string) => {
    setEvaluations((prev) => prev.filter((item) => item.id !== evalId));
  };

  return (
    <div className="min-h-screen bg-[#FAFBF9] text-[#17211B]">
      <TopBar onStartTalaqqi={() => handlePlaySegment(0)} />

      <main>
        <HeroBanner
          activeSantri={activeSantri}
          totalEvaluations={activeSantriEvaluations.length}
          latestScore={latestScore}
          onStartTalaqqi={() => handlePlaySegment(1)}
          onJumpToSetoran={() =>
            document.getElementById('evaluasi-setoran')?.scrollIntoView({ behavior: 'smooth' })
          }
        />

        <TalaqqiPlayerStage
          activeSegmentIndex={activeSegmentIndex}
          onChangeSegmentIndex={setActiveSegmentIndex}
          showTajwidColors={showTajwidColors}
          onSelectToken={handleSelectToken}
          externalPlayRequest={externalPlayRequest}
        />

        <TajwidMushafSection
          showTajwidColors={showTajwidColors}
          onToggleTajwidColors={() => setShowTajwidColors((v) => !v)}
          selectedTokenInfo={selectedTokenInfo}
          onSelectToken={(token, segment) => setSelectedTokenInfo({ token, segment })}
          onPlaySegment={handlePlaySegment}
        />

        <JiharkahGuideSection onPlaySegment={handlePlaySegment} />

        <EvaluationSection
          profiles={profiles}
          activeSantri={activeSantri}
          evaluations={evaluations}
          onSelectSantri={setActiveSantriId}
          onAddSantri={handleAddSantri}
          onAddEvaluation={handleAddEvaluation}
          onDeleteEvaluation={handleDeleteEvaluation}
        />
      </main>

      <footer className="no-print border-t border-[#E4E9E5] bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-xs text-[#526057] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-display text-sm font-semibold text-[#17211B]">
              Talaqqi Murattal Surah Al-Fatihah Irama Jiharkah · PPQ Daarul Anwar
            </p>
            <p className="mt-1">
              Media pembelajaran Al-Qur&apos;an, Tajwid Berwarna, dan Evaluasi Setoran Santri.
            </p>
          </div>
          <div className="flex items-center gap-5">
            <a href="#talaqqi-audio" className="hover:text-[#1B5E32]">
              Talaqqi Audio
            </a>
            <a href="#panduan-tajwid" className="hover:text-[#1B5E32]">
              Tajwid Berwarna
            </a>
            <a href="#evaluasi-setoran" className="hover:text-[#1B5E32]">
              Evaluasi Setoran
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
