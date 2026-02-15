import { AppData } from './types';

const STORAGE_KEY = 'clientpulse_data';

export const defaultData: AppData = {
  clients: [],
  projects: [],
  activities: [],
  settings: {
    soundEnabled: true,
  },
  progress: {
    milestones: [],
    streak: 0,
    lastVisit: Date.now(),
  },
};

export function loadData(): AppData {
  if (typeof window === 'undefined') return defaultData;
  
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return defaultData;
  
  try {
    return JSON.parse(stored);
  } catch {
    return defaultData;
  }
}

export function saveData(data: AppData): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function updateStreak(data: AppData): AppData {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const daysSince = Math.floor((now - data.progress.lastVisit) / dayMs);
  
  let newStreak = data.progress.streak;
  if (daysSince === 1) {
    newStreak += 1;
  } else if (daysSince > 1) {
    newStreak = 1;
  }
  
  return {
    ...data,
    progress: {
      ...data.progress,
      streak: newStreak,
      lastVisit: now,
    },
  };
}
