import React, { useState } from 'react';
import { INSTITUTION_LOGO_PATH } from '../data/fatihahData';

interface TopBarProps {
  onStartTalaqqi: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onStartTalaqqi }) => {
  const [logoError, setLogoError] = useState(false);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#E4E9E5] bg-[#FAFBF9]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark */}
        <a
          href="#beranda"
          className="flex items-center gap-3 whitespace-nowrap shrink-0 text-base font-bold tracking-tight text-[#17211B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E32]"
        >
          {!logoError ? (
            <img
              src={INSTITUTION_LOGO_PATH}
              alt="Logo PPQ Daarul Anwar"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="h-9 w-9 rounded-md border border-[#E4E9E5] bg-white object-contain p-0.5"
            />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E4E9E5] bg-[#1B5E32] text-xs font-bold text-white">
              DA
            </span>
          )}
          <span className="font-display text-lg font-semibold text-[#17211B]">PPQ Daarul Anwar</span>
        </a>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav className="hidden items-center gap-6 text-sm font-medium text-[#526057] md:flex">
          <a
            href="#talaqqi-audio"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1B5E32] hover:underline hover:underline-offset-4"
          >
            Talaqqi Audio
          </a>
          <a
            href="#panduan-tajwid"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1B5E32] hover:underline hover:underline-offset-4"
          >
            Tajwid Berwarna
          </a>
          <a
            href="#irama-jiharkah"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1B5E32] hover:underline hover:underline-offset-4"
          >
            Irama Jiharkah
          </a>
          <a
            href="#evaluasi-setoran"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1B5E32] hover:underline hover:underline-offset-4"
          >
            Evaluasi Setoran
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onStartTalaqqi}
            className="whitespace-nowrap shrink-0 rounded-lg bg-[#1B5E32] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#154A27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E32]"
          >
            Mulai Talaqqi
          </button>
        </div>
      </div>
    </header>
  );
};
