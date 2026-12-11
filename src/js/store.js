import { defaultSchedule } from './schedule.js';

const KEY = 'gymlog:v1';

function defaults() {
  return {
    version: 1,
    settings: { kcalTarget: 2000, proteinTarget: 120 },
    workouts: [], // { id, date, title, type, duration, bodyweight, notes, exercises: [{ name, sets, reps, kg }] }
    meals: [], // { id, date, label, text, items: [...], createdAt }
    customFoods: [], // { id, name, aliases, portionLabel, grams, kcal, p, c, f }  (nilai per porsi)
    schedule: defaultSchedule(),
  };
}

function merge(data) {
  const base = defaults();
  return {
    ...base,
    ...data,
    settings: { ...base.settings, ...(data?.settings || {}) },
    schedule: data?.schedule || base.schedule,
    workouts: Array.isArray(data?.workouts) ? data.workouts : [],
    meals: Array.isArray(data?.meals) ? data.meals : [],
    customFoods: Array.isArray(data?.customFoods) ? data.customFoods : [],
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? merge(JSON.parse(raw)) : defaults();
  } catch (e) {
    console.warn('Gagal membaca data, memakai data baru', e);
    return defaults();
  }
}

export const state = load();

const listeners = [];
export const onChange = (fn) => listeners.push(fn);

export function commit() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Gagal menyimpan data', e);
  }
  listeners.forEach((f) => f());
}

export function replaceAll(data) {
  const next = merge(data);
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, next);
  commit();
}

export const resetAll = () => replaceAll(defaults());
export const exportJSON = () => JSON.stringify(state, null, 2);
