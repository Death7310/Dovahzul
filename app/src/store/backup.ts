// SPDX-License-Identifier: GPL-3.0-or-later
// Backup to a file and restore from it (ARCHITECTURE.md section 8).
import type { BackupFile, CourseProgress, PracticeProgress, Settings } from '../types';
import { APP_ID } from '../types';
import { normaliseCourse, saveCourse } from './course';
import { normaliseProgress, saveProgress } from './progress';
import { normaliseSettings, saveSettings } from './settings';

export function makeBackup(settings: Settings, progress: PracticeProgress, now: Date, course?: CourseProgress): BackupFile {
  return {
    app: APP_ID,
    kind: 'backup',
    schema: 1,
    created: now.toISOString(),
    appVersion: __APP_VERSION__,
    settings,
    progress,
    ...(course ? { course } : {}),
  };
}

export function backupFileName(now: Date): string {
  return `${APP_ID}-backup-${now.toISOString().slice(0, 10)}.json`;
}

export function parseBackup(text: string): BackupFile {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('This file could not be read. It is not a backup file of this app.');
  }
  if (typeof value !== 'object' || value === null) {
    throw new Error('This file is not a backup file of this app.');
  }
  const v = value as Record<string, unknown>;
  if (v.app !== APP_ID || v.kind !== 'backup') {
    throw new Error('This file is not a backup file of this app.');
  }
  if (typeof v.schema !== 'number' || v.schema < 1) {
    throw new Error('This backup file is damaged: it does not say which kind of backup it is.');
  }
  if (v.schema > 1) {
    throw new Error('This backup was made by a newer version of the app. Update the app, then restore it.');
  }
  return {
    app: APP_ID,
    kind: 'backup',
    schema: 1,
    created: typeof v.created === 'string' ? v.created : '',
    appVersion: typeof v.appVersion === 'string' ? v.appVersion : '',
    settings: normaliseSettings(v.settings),
    progress: normaliseProgress(v.progress),
    ...(v.course !== undefined ? { course: normaliseCourse(v.course) } : {}),
  };
}

export function restoreBackup(backup: BackupFile): boolean {
  const a = saveSettings(backup.settings);
  const b = saveProgress(backup.progress);
  const c = backup.course ? saveCourse(backup.course) : true;
  return a && b && c;
}
