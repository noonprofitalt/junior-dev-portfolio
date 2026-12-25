'use client';

import React, { useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';

interface DulscoVisualProps {
  visualId: string;
  questionId?: string;
}

const COUNTABLE_VISUALS: Record<
  string,
  { count: number; label: string; bg: string; border: string; renderItem: (idx: number) => React.ReactNode }
> = {
  'books-5': {
    count: 5,
    label: 'Tap each book to count',
    bg: 'bg-gradient-to-br from-sky-50 to-indigo-50/70',
    border: 'border-sky-200',
    renderItem: (idx) => {
      const filters = [
        '',
        'hue-rotate(110deg)',
        'hue-rotate(210deg)',
        'hue-rotate(300deg)',
        'hue-rotate(45deg)'
      ];
      return (
        <img
          src="/assessments/dulsco/book.jpg"
          alt="Book"
          className="w-12 h-12 sm:w-14 sm:h-14 object-contain rounded-xl pointer-events-none select-none"
          style={{ filter: filters[idx % filters.length] }}
        />
      );
    }
  },
  'cars-3': {
    count: 3,
    label: 'Tap each car to count',
    bg: 'bg-gradient-to-br from-amber-50 to-sky-50/70',
    border: 'border-amber-200',
    renderItem: (idx) => {
      const filters = ['', 'hue-rotate(210deg)', 'hue-rotate(120deg)'];
      return (
        <img
          src="/assessments/dulsco/car.jpg"
          alt="Car"
          className="w-16 h-14 sm:w-20 sm:h-16 object-contain rounded-xl pointer-events-none select-none animate-bob"
          style={{ filter: filters[idx % filters.length], animationDelay: `${idx * 0.25}s` }}
        />
      );
    }
  },
  'houses-8': {
    count: 8,
    label: 'Tap each house to count',
    bg: 'bg-gradient-to-br from-emerald-50 to-lime-50/70',
    border: 'border-emerald-200',
    renderItem: (idx) => {
      const filters = [
        '',
        'hue-rotate(25deg)',
        'hue-rotate(190deg)',
        'hue-rotate(300deg)',
        'hue-rotate(90deg)',
        'hue-rotate(150deg)',
        'hue-rotate(240deg)',
        'hue-rotate(45deg)'
      ];
      return (
        <img
          src="/assessments/dulsco/house.jpg"
          alt="House"
          className="w-12 h-12 sm:w-14 sm:h-14 object-contain rounded-xl pointer-events-none select-none"
          style={{ filter: filters[idx % filters.length] }}
        />
      );
    }
  },
  'cameras-7': {
    count: 7,
    label: 'Tap each camera to count',
    bg: 'bg-gradient-to-br from-violet-50 to-fuchsia-50/60',
    border: 'border-violet-200',
    renderItem: (idx) => {
      const filters = ['', 'hue-rotate(30deg)', 'hue-rotate(180deg)', 'hue-rotate(90deg)', 'hue-rotate(260deg)', 'hue-rotate(130deg)', 'hue-rotate(320deg)'];
      return (
        <img
          src="/assessments/dulsco/camera.jpg"
          alt="Camera"
          className="w-12 h-12 sm:w-14 sm:h-14 object-contain rounded-xl pointer-events-none select-none"
          style={{ filter: filters[idx % filters.length] }}
        />
      );
    }
  },
  'sandwiches-2': {
    count: 2,
    label: 'Tap each sandwich to count',
    bg: 'bg-gradient-to-br from-orange-50 to-amber-50/70',
    border: 'border-orange-200',
    renderItem: (idx) => (
      <img
        src="/assessments/dulsco/sandwich.jpg"
        alt="Sandwich"
        className="w-16 h-16 sm:w-20 sm:h-20 object-contain rounded-xl pointer-events-none select-none animate-bob"
        style={{ animationDelay: `${idx * 0.28}s` }}
      />
    )
  },
  'bananas-3': {
    count: 3,
    label: 'Tap each banana to count',
    bg: 'bg-gradient-to-br from-yellow-50 to-amber-50/70',
    border: 'border-yellow-200',
    renderItem: (idx) => (
      <img
        src="/assessments/dulsco/banana.jpg"
        alt="Banana"
        className="w-14 h-14 sm:w-16 sm:h-16 object-contain rounded-xl pointer-events-none select-none animate-float-gentle"
        style={{ animationDelay: `${idx * 0.22}s` }}
      />
    )
  },
  'tomatoes-4': {
    count: 4,
    label: 'Tap each tomato to count',
    bg: 'bg-gradient-to-br from-rose-50 to-orange-50/70',
    border: 'border-rose-200',
    renderItem: (idx) => (
      <img
        src="/assessments/dulsco/tomato.jpg"
        alt="Tomato"
        className="w-14 h-14 sm:w-16 sm:h-16 object-contain rounded-xl pointer-events-none select-none animate-bob"
        style={{ animationDelay: `${idx * 0.18}s` }}
      />
    )
  }
};

function AnalogClock({ hour, minute, accent }: { hour: number; minute: number; accent: string }) {
  const [showHandGuide, setShowHandGuide] = useState(false);
  const hourAngle = (hour % 12) * 30 + minute * 0.5;
  const minuteAngle = minute * 6;
  return (
    <button
      type="button"
      onClick={() => setShowHandGuide((prev) => !prev)}
      className="flex flex-col items-center gap-1.5 py-1 cursor-pointer group touch-manipulation"
      title="Tap clock to highlight Hour vs Minute hand"
    >
      <svg viewBox="0 0 150 150" className="w-28 h-28 sm:w-32 sm:h-32 drop-shadow-md transition-transform group-hover:scale-105">
        <defs>
          <radialGradient id="clockRim" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#f1f5f9" />
          </radialGradient>
        </defs>
        <circle cx="75" cy="75" r="68" fill="#ffffff" stroke={accent} strokeWidth="8" />
        <circle cx="75" cy="75" r="60" fill="url(#clockRim)" stroke="#cbd5e1" strokeWidth="1.5" />
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = ((i + 1) * 30 * Math.PI) / 180;
          const x = 75 + Math.sin(angle) * 49;
          const y = 75 - Math.cos(angle) * 49 + 3.5;
          return (
            <text
              key={i}
              x={x}
              y={y}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="800"
              fill="#334155"
            >
              {i + 1}
            </text>
          );
        })}
        {/* Hour hand */}
        <line
          x1="75"
          y1="75"
          x2="75"
          y2="49"
          stroke={showHandGuide ? '#ef4444' : '#1e293b'}
          strokeWidth={showHandGuide ? '6.5' : '5.5'}
          strokeLinecap="round"
          transform={`rotate(${hourAngle} 75 75)`}
          className="transition-all duration-500"
        />
        {/* Minute hand */}
        <line
          x1="75"
          y1="75"
          x2="75"
          y2="37"
          stroke={accent}
          strokeWidth={showHandGuide ? '4.5' : '3.8'}
          strokeLinecap="round"
          transform={`rotate(${minuteAngle} 75 75)`}
          className="transition-all duration-500"
        />
        {/* Live subtly sweeping second hand */}
        <line x1="75" y1="82" x2="75" y2="38" stroke="#f97316" strokeWidth="1.4" strokeLinecap="round" opacity="0.7">
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 75 75"
            to="360 75 75"
            dur="60s"
            repeatCount="indefinite"
          />
        </line>
        <circle cx="75" cy="75" r="5.5" fill={accent} stroke="#ffffff" strokeWidth="1.5" />
      </svg>
      <span className="text-[10px] font-bold text-slate-600 bg-white/95 px-2.5 py-0.5 rounded-full border border-slate-200 shadow-2xs">
        {showHandGuide ? (
          <>
            <span className="text-rose-600 font-black">Short = Hour</span> ·{' '}
            <span style={{ color: accent }} className="font-black">Long = Minute</span>
          </>
        ) : (
          'Tap clock for hand guide'
        )}
      </span>
    </button>
  );
}

export function DulscoVisual({ visualId, questionId }: DulscoVisualProps) {
  const activeKey = `${visualId}:${questionId || ''}`;
  const [countedState, setCountedState] = useState<{ key: string; indices: number[] }>({
    key: activeKey,
    indices: [],
  });
  const countedIndices = countedState.key === activeKey ? countedState.indices : [];

  const countable = COUNTABLE_VISUALS[visualId];
  if (countable) {
    const toggleItem = (idx: number) => {
      setCountedState((prev) => {
        const current = prev.key === activeKey ? prev.indices : [];
        return {
          key: activeKey,
          indices: current.includes(idx) ? current.filter((i) => i !== idx) : [...current, idx],
        };
      });
    };

    return (
      <div className={`rounded-2xl border-2 ${countable.border} ${countable.bg} p-3 sm:p-3.5 space-y-2`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-700">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
            <span>{countable.label}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-xs font-black text-emerald-700">
              Counted: {countedIndices.length}
            </span>
            {countedIndices.length > 0 && (
              <button
                type="button"
                onClick={() => setCountedState({ key: activeKey, indices: [] })}
                className="text-[11px] font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                title="Reset count"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div
          className={
            countable.count === 8
              ? 'grid grid-cols-4 gap-2 sm:gap-2.5 max-w-md mx-auto py-0.5'
              : 'flex flex-wrap items-center justify-center gap-2 sm:gap-3 py-0.5'
          }
        >
          {Array.from({ length: countable.count }).map((_, idx) => {
            const orderPos = countedIndices.indexOf(idx);
            const isCounted = orderPos >= 0;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => toggleItem(idx)}
                className={`relative p-1.5 sm:p-2 rounded-2xl border-2 transition-transform duration-150 cursor-pointer touch-manipulation flex items-center justify-center ${
                  isCounted
                    ? 'bg-white border-emerald-500 scale-105 shadow-md ring-2 ring-emerald-200'
                    : 'bg-white border-white hover:border-sky-300 hover:-translate-y-0.5 shadow-sm'
                }`}
              >
                {countable.renderItem(idx)}
                {isCounted && (
                  <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center shadow-sm">
                    {orderPos + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Clocks
  if (visualId === 'clock-3') {
    return (
      <div className="rounded-2xl border-2 border-sky-200 bg-gradient-to-br from-sky-50 to-blue-50/70 p-3 flex justify-center">
        <AnalogClock hour={3} minute={0} accent="#0284c7" />
      </div>
    );
  }
  if (visualId === 'clock-5') {
    return (
      <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-sky-50/70 p-3 flex justify-center">
        <AnalogClock hour={5} minute={0} accent="#4f46e5" />
      </div>
    );
  }
  if (visualId === 'clock-9') {
    return (
      <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/70 p-3 flex justify-center">
        <AnalogClock hour={9} minute={0} accent="#059669" />
      </div>
    );
  }
  if (visualId === 'clock-430') {
    return (
      <div className="rounded-2xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50/70 p-3 flex justify-center">
        <AnalogClock hour={4} minute={30} accent="#d97706" />
      </div>
    );
  }
  if (visualId === 'clock-645') {
    return (
      <div className="rounded-2xl border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-fuchsia-50/70 p-3 flex justify-center">
        <AnalogClock hour={6} minute={45} accent="#7c3aed" />
      </div>
    );
  }

  // Animated Road & Safety Signs with Metallic Pole
  if (visualId === 'sign-left' || visualId === 'sign-right' || visualId === 'sign-straight') {
    return (
      <div className="rounded-2xl border-2 border-blue-200 bg-gradient-to-b from-sky-100/70 to-blue-50 p-3 flex justify-center">
        <svg viewBox="0 0 140 140" className="w-28 h-28 sm:w-32 sm:h-32 drop-shadow-md">
          <defs>
            <linearGradient id="signBlue" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#1e40af" />
            </linearGradient>
          </defs>
          {/* Metal pole */}
          <rect x="65" y="102" width="10" height="34" rx="2" fill="#94a3b8" stroke="#475569" strokeWidth="1.5" />
          <ellipse cx="70" cy="136" rx="24" ry="4" fill="#cbd5e1" />
          {/* Sign face */}
          <circle cx="70" cy="58" r="50" fill="url(#signBlue)" stroke="#ffffff" strokeWidth="5" />
          <circle cx="70" cy="58" r="43" fill="none" stroke="#93c5fd" strokeWidth="1.5" opacity="0.6" />
          <g className="animate-pulse">
            {visualId === 'sign-straight' ? (
              <path d="M70 22 L92 46 H79 V92 H61 V46 H48 Z" fill="#ffffff" />
            ) : (
              <path
                d={
                  visualId === 'sign-left'
                    ? 'M78 88 V54 Q78 40 64 40 H54 V54 L32 34 L54 14 V28 H66 Q94 28 94 56 V88 Z'
                    : 'M62 88 V54 Q62 40 76 40 H86 V54 L108 34 L86 14 V28 H74 Q46 28 46 56 V88 Z'
                }
                fill="#ffffff"
              />
            )}
          </g>
        </svg>
      </div>
    );
  }

  if (visualId === 'sign-no-smoking') {
    return (
      <div className="rounded-2xl border-2 border-rose-200 bg-gradient-to-br from-rose-50 to-red-50/70 p-3 flex justify-center">
        <svg viewBox="0 0 130 130" className="w-26 h-26 sm:w-30 sm:h-30 drop-shadow-md">
          <circle cx="65" cy="65" r="54" fill="#ffffff" stroke="#dc2626" strokeWidth="11" />
          <rect x="31" y="60" width="52" height="12" rx="2" fill="#475569" />
          <rect x="83" y="60" width="15" height="12" rx="1.5" fill="#f97316" />
          <path d="M89 52 Q94 45 89 38 M95 50 Q100 43 95 36" stroke="#94a3b8" strokeWidth="2.8" fill="none" strokeLinecap="round" className="animate-steam" />
          <line x1="28" y1="28" x2="102" y2="102" stroke="#dc2626" strokeWidth="11" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (visualId === 'sign-exit') {
    return (
      <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50/70 p-3 flex justify-center">
        <div className="bg-gradient-to-b from-emerald-500 to-emerald-700 border-4 border-white rounded-2xl px-6 py-3.5 shadow-md flex items-center gap-3 text-white animate-float-gentle">
          <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0">
            <circle cx="22" cy="10" r="5" fill="#ffffff" />
            <path d="M18 18 L28 20 L34 28 M21 19 L14 27 M24 27 L17 40 M25 27 L34 39" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" fill="none" />
          </svg>
          <span className="text-2xl font-black tracking-wider">EXIT</span>
        </div>
      </div>
    );
  }

  // Pixar/3D Cartoon Image Cards for Book, Camera, Car
  if (visualId === 'book-single') {
    return (
      <div className="rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-sky-50 to-blue-50/70 p-3 flex justify-center">
        <img
          src="/assessments/dulsco/book.jpg"
          alt="Book"
          className="w-32 h-32 sm:w-36 sm:h-36 object-contain rounded-2xl bg-white p-1.5 shadow-sm animate-float-gentle"
        />
      </div>
    );
  }

  if (visualId === 'camera-single') {
    return (
      <div className="rounded-2xl border-2 border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50/70 p-3 flex justify-center">
        <img
          src="/assessments/dulsco/camera.jpg"
          alt="Camera"
          className="w-32 h-32 sm:w-36 sm:h-36 object-contain rounded-2xl bg-white p-1.5 shadow-sm animate-float-gentle"
        />
      </div>
    );
  }

  if (visualId === 'car-single') {
    return (
      <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-sky-50/70 p-3 flex justify-center">
        <img
          src="/assessments/dulsco/car.jpg"
          alt="Car"
          className="w-36 h-32 sm:w-40 sm:h-36 object-contain rounded-2xl bg-white p-1.5 shadow-sm animate-bob"
        />
      </div>
    );
  }

  // Pixar/3D Cartoon Illustrations
  if (visualId === 'bag-single') {
    return (
      <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-violet-50/70 p-3 flex justify-center">
        <img
          src="/assessments/dulsco/bag.jpg"
          alt="Bag"
          className="w-32 h-32 sm:w-36 sm:h-36 object-contain rounded-2xl bg-white p-1.5 shadow-sm animate-float-gentle"
        />
      </div>
    );
  }

  if (visualId === 'phone-single') {
    return (
      <div className="rounded-2xl border-2 border-rose-200 bg-gradient-to-br from-rose-50 to-pink-50/70 p-3 flex justify-center">
        <img
          src="/assessments/dulsco/phone.jpg"
          alt="Telephone"
          className="w-32 h-32 sm:w-36 sm:h-36 object-contain rounded-2xl bg-white p-1.5 shadow-sm animate-bob"
        />
      </div>
    );
  }

  if (visualId === 'nurse-single') {
    return (
      <div className="rounded-2xl border-2 border-teal-200 bg-gradient-to-br from-teal-50 to-emerald-50/70 p-3 flex justify-center">
        <img
          src="/assessments/dulsco/nurse.jpg"
          alt="Nurse"
          className="w-32 h-32 sm:w-36 sm:h-36 object-cover rounded-2xl bg-white p-1 shadow-sm animate-float-gentle"
        />
      </div>
    );
  }

  if (visualId === 'pilot-single') {
    return (
      <div className="rounded-2xl border-2 border-sky-200 bg-gradient-to-br from-sky-50 to-blue-100/70 p-3 flex justify-center">
        <img
          src="/assessments/dulsco/pilot.jpg"
          alt="Pilot"
          className="w-32 h-32 sm:w-36 sm:h-36 object-cover rounded-2xl bg-white p-1 shadow-sm animate-float-gentle"
        />
      </div>
    );
  }

  if (visualId === 'watching-tv') {
    return (
      <div className="rounded-2xl border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-indigo-50/70 p-2.5 flex justify-center">
        <img
          src="/assessments/dulsco/watching-tv.jpg"
          alt="Watching TV"
          className="w-full max-w-[270px] h-36 sm:h-40 object-cover rounded-xl bg-white p-1 shadow-sm"
        />
      </div>
    );
  }

  if (visualId === 'running-person') {
    return (
      <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-sky-50/70 p-2.5 flex justify-center">
        <img
          src="/assessments/dulsco/running-person.jpg"
          alt="Running in the park"
          className="w-36 h-36 sm:w-40 sm:h-40 object-cover rounded-2xl bg-white p-1 shadow-sm animate-bob"
        />
      </div>
    );
  }

  // Illustrated Dialogues
  if (visualId === 'dialogue-photo') {
    return (
      <div className="rounded-2xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50/60 p-3 flex flex-col items-center justify-center gap-2.5">
        <img
          src="/assessments/dulsco/dialogue-photo.jpg"
          alt="Friends looking at a family photo"
          className="w-full max-w-[250px] h-32 sm:h-36 object-cover rounded-xl bg-white p-1 shadow-sm"
        />
        <div className="space-y-1.5 text-xs font-bold w-full">
          <div className="bg-white border-2 border-amber-200 px-3 py-1.5 rounded-xl text-slate-800">
            &ldquo;_______ is my favourite family photo.&rdquo;
          </div>
          <div className="bg-sky-100 border border-sky-200 px-3 py-1.5 rounded-xl text-sky-900">
            &ldquo;Ah, yes. You all look very happy!&rdquo;
          </div>
        </div>
      </div>
    );
  }

  if (visualId === 'dialogue-boss') {
    return (
      <div className="rounded-2xl border-2 border-sky-200 bg-gradient-to-br from-sky-50 to-indigo-50/60 p-3 flex flex-col items-center justify-center gap-2.5">
        <img
          src="/assessments/dulsco/dialogue-boss.jpg"
          alt="Colleagues pointing toward the manager in a brown hat"
          className="w-full max-w-[260px] h-32 sm:h-36 object-cover rounded-xl bg-white p-1 shadow-sm"
        />
        <div className="bg-white border-2 border-sky-200 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-800 w-full">
          &ldquo;Who&apos;s _______? The guy in the hat? That&apos;s the boss!&rdquo;
        </div>
      </div>
    );
  }

  if (visualId === 'dialogue-glasses') {
    return (
      <div className="rounded-2xl border-2 border-cyan-200 bg-gradient-to-br from-cyan-50 to-sky-50/70 p-3 flex flex-col items-center justify-center gap-2.5">
        <div className="relative">
          <img
            src="/assessments/dulsco/dialogue-glasses.jpg"
            alt="Blue eyeglasses on display"
            className="w-28 h-28 sm:w-32 sm:h-32 object-cover rounded-2xl bg-white p-1 shadow-sm animate-float-gentle"
          />
          <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-xs font-black shadow-sm border border-white">
            £15
          </span>
        </div>
        <div className="space-y-1.5 text-xs font-bold w-full">
          <div className="bg-white border-2 border-cyan-200 px-3 py-1.5 rounded-xl text-slate-800">
            &ldquo;How much are these _______?&rdquo;
          </div>
          <div className="bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-xl text-emerald-900">
            &ldquo;They&apos;re £15.&rdquo;
          </div>
        </div>
      </div>
    );
  }

  if (visualId === 'dialogue-lamp') {
    return (
      <div className="rounded-2xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50/70 p-3 flex flex-col items-center justify-center gap-2.5">
        <div className="relative">
          <img
            src="/assessments/dulsco/dialogue-lamp.jpg"
            alt="Warm yellow table lamp"
            className="w-28 h-28 sm:w-32 sm:h-32 object-cover rounded-2xl bg-white p-1 shadow-sm animate-float-gentle"
          />
          <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-xs font-black shadow-sm border border-white">
            £45
          </span>
        </div>
        <div className="space-y-1.5 text-xs font-bold w-full">
          <div className="bg-white border-2 border-amber-200 px-3 py-1.5 rounded-xl text-slate-800">
            &ldquo;How much is this _______, please?&rdquo;
          </div>
          <div className="bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-xl text-emerald-900">
            &ldquo;It&apos;s £45.&rdquo;
          </div>
        </div>
      </div>
    );
  }

  // Pixar/Duolingo Cartoon Reading Scenes
  if (visualId === 'sara-dogs') {
    return (
      <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/60 p-2 flex justify-center">
        <img
          src="/assessments/dulsco/sara-dogs.jpg"
          alt="Sara walking her two dogs in the park"
          className="w-full max-w-[300px] h-40 sm:h-44 object-cover rounded-xl shadow-sm"
        />
      </div>
    );
  }

  if (visualId === 'bicycle-red') {
    return (
      <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/60 p-2 flex justify-center">
        <img
          src="/assessments/dulsco/bicycle-red.jpg"
          alt="Sam's bright red new bicycle in the park"
          className="w-full max-w-[300px] h-40 sm:h-44 object-cover rounded-xl shadow-sm"
        />
      </div>
    );
  }

  return null;
}
