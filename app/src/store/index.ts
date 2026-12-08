// SPDX-License-Identifier: GPL-3.0-or-later
// The store. Screens import the store only through this file.
import type { StoreApi } from '../types';
import { backupFileName, makeBackup, parseBackup, restoreBackup } from './backup';
import { emptyCourse, finishLesson, loadCourse, meetItems, normaliseCourse, recordCourseAnswer, saveCourse } from './course';
import { loadPacks } from './packs';
import { getPersistence, requestPersistence } from './persistence';
import { emptyProgress, loadProgress, recordAnswer, saveProgress } from './progress';
import { defaultSettings, loadSettings, saveSettings } from './settings';

export { AppContext, useApp } from './app';
export {
  backupFileName,
  emptyCourse,
  finishLesson,
  loadCourse,
  meetItems,
  normaliseCourse,
  recordCourseAnswer,
  saveCourse,
  defaultSettings,
  emptyProgress,
  getPersistence,
  loadPacks,
  loadProgress,
  loadSettings,
  makeBackup,
  parseBackup,
  recordAnswer,
  requestPersistence,
  restoreBackup,
  saveProgress,
  saveSettings,
};

/** The contract check: this fails to compile if a signature drifts from StoreApi in src/types.ts. Do not remove. */
export const store = {
  defaultSettings,
  loadSettings,
  saveSettings,
  emptyProgress,
  loadProgress,
  saveProgress,
  recordAnswer,
  makeBackup,
  backupFileName,
  parseBackup,
  restoreBackup,
  getPersistence,
  requestPersistence,
  loadPacks,
} satisfies StoreApi;
