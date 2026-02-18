/**
 * Client-side Google Sheets Fetcher
 * Fetches published XLSX from the BEmONC6 Google Sheet, parses tasks,
 * deduplicates, normalises weights, and optionally caches results.
 */

import { TaskWithStatus } from '@/types';
import { parseXLSXFile, computeTaskStatus, ParseError } from './dataParser';
import { normalizeSiteWeights } from './dataProcessor';
import { SHEET_SOURCES, CACHE, FETCH } from './config';
import { logger } from './logger';

export type { ParseError };

export interface FetchResult {
  tasks: TaskWithStatus[];
  parseErrors: ParseError[];
  fromCache: boolean;
}

// Re-export SHEET_SOURCES for backward compat
export { SHEET_SOURCES };

/**
 * Try to load tasks from sessionStorage cache.
 * Returns null if cache is missing or stale.
 */
function loadFromCache(): TaskWithStatus[] | null {
  try {
    const raw = sessionStorage.getItem(CACHE.STORAGE_KEY);
    if (!raw) return null;

    const cached = JSON.parse(raw) as { ts: number; tasks: TaskWithStatus[] };

    // Check staleness
    if (Date.now() - cached.ts > CACHE.MAX_AGE_MS) {
      sessionStorage.removeItem(CACHE.STORAGE_KEY);
      return null;
    }

    // Rehydrate Date objects (JSON serialises them as strings)
    const tasks = cached.tasks.map(t => ({
      ...t,
      planned_start: t.planned_start ? new Date(t.planned_start) : null,
      planned_finish: t.planned_finish ? new Date(t.planned_finish) : null,
      actual_start: t.actual_start ? new Date(t.actual_start) : null,
      actual_finish: t.actual_finish ? new Date(t.actual_finish) : null,
      last_updated: t.last_updated ? new Date(t.last_updated) : null,
    }));

    logger.debug(`Loaded ${tasks.length} tasks from cache`, 'fetcher');
    return tasks as TaskWithStatus[];
  } catch {
    return null;
  }
}

/**
 * Save tasks to sessionStorage cache.
 */
function saveToCache(tasks: TaskWithStatus[]): void {
  try {
    const payload = JSON.stringify({ ts: Date.now(), tasks });
    sessionStorage.setItem(CACHE.STORAGE_KEY, payload);
  } catch {
    // Storage full or unavailable — ignore silently
  }
}

/**
 * Fetch with exponential-backoff retry.
 */
async function fetchWithRetry(url: string): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < FETCH.MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;

      // Non-retryable status codes
      if (response.status >= 400 && response.status < 500) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      lastError = new Error(`HTTP ${response.status}: ${response.statusText}`);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }

    // Exponential backoff: 1s, 2s, 4s …
    if (attempt < FETCH.MAX_RETRIES - 1) {
      const delay = FETCH.BASE_DELAY_MS * Math.pow(2, attempt);
      logger.warn(`Retry ${attempt + 1}/${FETCH.MAX_RETRIES} in ${delay}ms`, 'fetcher');
      await new Promise(r => setTimeout(r, delay));
    }
  }

  throw lastError ?? new Error('Fetch failed after retries');
}

/**
 * Fetch and parse the published BEmONC6 XLSX sheet.
 */
async function fetchSheetAsXLSX(source: typeof SHEET_SOURCES[0]): Promise<{
  tasks: TaskWithStatus[];
  errors: ParseError[];
}> {
  logger.info(`Fetching ${source.packageId} from published XLSX…`, 'fetcher');

  const response = await fetchWithRetry(source.publishedXlsxUrl);

  const blob = await response.blob();
  const file = new File([blob], `${source.packageId}.xlsx`, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const { tasks, errors } = await parseXLSXFile(file);

  // Compute status for each task
  const tasksWithStatus = tasks.map(task => computeTaskStatus(task));

  logger.info(`${source.packageId}: ${tasksWithStatus.length} tasks loaded (${errors.length} rows skipped)`, 'fetcher');
  return { tasks: tasksWithStatus, errors };
}

/**
 * Fetch all published Google Sheets and combine into processed tasks.
 * Uses sessionStorage cache with stale-while-revalidate strategy.
 */
export async function fetchAllGoogleSheets(): Promise<FetchResult> {
  const startTime = Date.now();

  // 1. Try cache first (instant display)
  const cached = loadFromCache();
  if (cached) {
    logger.info(`Serving ${cached.length} tasks from cache`, 'fetcher');
    return { tasks: cached, parseErrors: [], fromCache: true };
  }

  // 2. Fetch fresh
  const results = await Promise.all(
    SHEET_SOURCES.map(source => fetchSheetAsXLSX(source))
  );

  const allTasks = results.flatMap(r => r.tasks);
  const allErrors = results.flatMap(r => r.errors);

  // Deduplicate by task_uid
  const taskMap = new Map<string, TaskWithStatus>();
  allTasks.forEach(task => {
    if (!taskMap.has(task.task_uid)) {
      taskMap.set(task.task_uid, task);
    }
  });

  const uniqueTasks = Array.from(taskMap.values());

  // Normalize weights per site
  const normalizedTasks = normalizeSiteWeights(uniqueTasks);

  // Cache for next time
  saveToCache(normalizedTasks);

  const elapsed = Date.now() - startTime;
  logger.info(`Fetch complete: ${normalizedTasks.length} tasks in ${elapsed}ms`, 'fetcher');

  return { tasks: normalizedTasks, parseErrors: allErrors, fromCache: false };
}
