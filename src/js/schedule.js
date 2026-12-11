import { dayDiff, parseDate } from './utils.js';

export const TYPES = {
  upper: { label: 'Upper', color: '#8b5cf6' },
  lower: { label: 'Lower', color: '#3b82f6' },
  full: { label: 'Full Body', color: '#ec4899' },
  cardio: { label: 'Kardio', color: '#06b6d4' },
  rest: { label: 'Istirahat', color: '#8b8fa8' },
  other: { label: 'Lainnya', color: '#f472b6' },
};

const UPPER = [
  'Bench Press 4x8',
  'Lat Pulldown 4x10',
  'Overhead Shoulder Press 3x10',
  'Seated Cable Row 3x10',
  'Bicep Curl 3x12',
  'Tricep Pushdown 3x12',
];
const LOWER = [
  'Squat 4x8',
  'Romanian Deadlift 3x10',
  'Leg Press 3x12',
  'Leg Curl 3x12',
  'Calf Raise 4x15',
  'Plank 3x45dtk',
];

const day = (name, type, ex = []) => ({ name, type, exercises: ex.join('\n') });

export function defaultSchedule() {
  return {
    mode: 'cycle', // 'cycle' = berputar (Upper → Lower → Rest), 'weekly' = per hari Senin–Minggu
    startDate: '2026-11-23',
    time: '17:00',
    cycle: [day('Upper Body', 'upper', UPPER), day('Lower Body', 'lower', LOWER), day('Istirahat', 'rest')],
    weekly: [
      day('Upper Body', 'upper', UPPER),
      day('Lower Body', 'lower', LOWER),
      day('Istirahat', 'rest'),
      day('Upper Body', 'upper', UPPER),
      day('Lower Body', 'lower', LOWER),
      day('Kardio ringan', 'cardio', ['Jalan cepat / treadmill 30 menit']),
      day('Istirahat', 'rest'),
    ],
  };
}

export function planForDate(s, date) {
  if (!s) return null;
  if (s.mode === 'weekly') {
    const idx = (parseDate(date).getDay() + 6) % 7;
    return s.weekly[idx] ? { ...s.weekly[idx], index: idx } : null;
  }
  const n = s.cycle.length;
  if (!n) return null;
  const diff = dayDiff(s.startDate || date, date);
  const idx = ((diff % n) + n) % n;
  return { ...s.cycle[idx], index: idx };
}

/** "Bench Press 4x8" → { name: 'Bench Press', sets: 4, reps: '8' } */
export function parseExerciseLines(text) {
  return String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^(.*?)\s+(\d+)\s*[x×]\s*(\S+)$/i);
      if (m) return { name: m[1].trim(), sets: Number(m[2]), reps: m[3] };
      return { name: line, sets: '', reps: '' };
    });
}

export function typeBadge(type) {
  const t = TYPES[type] || TYPES.other;
  return `<span class="badge" style="--c:${t.color}">${t.label}</span>`;
}
