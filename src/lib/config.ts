/**
 * Dashboard configuration constants
 * Centralized config for thresholds, sources, and tuning parameters.
 */

// Schedule thresholds (progress_delta_pct boundaries)
export const SCHEDULE_THRESHOLDS = {
  /** Progress delta above this = "ahead" */
  AHEAD_DELTA: 10,
  /** Progress delta above this (but below AHEAD_DELTA) = "on-track" */
  ONTRACK_LOW: -10,
  /** Progress delta above this (but below ONTRACK_LOW) = "at-risk"; below = "delayed" */
  ATRISK_LOW: -25,
} as const;

// Data quality thresholds
export const DATA_QUALITY = {
  /** Days since last_updated before flagging as stale */
  STALE_DAYS: 14,
  /** Default weight fallback for tasks missing planned_duration_days */
  DEFAULT_WEIGHT: 1,
} as const;

// Risk score weights
export const RISK_WEIGHTS = {
  OVERDUE: 50,
  STALE: 20,
  MISSING_EVIDENCE: 10,
} as const;

// Google Sheets source configuration
export interface SheetSource {
  packageId: string;
  packageName: string;
  publishedXlsxUrl: string;
}

export const SHEET_SOURCES: SheetSource[] = [
  {
    packageId: 'Bemonc6',
    packageName: 'BEmONC6',
    publishedXlsxUrl:
      'https://docs.google.com/spreadsheets/d/e/2PACX-1vTX2fHyqqmdrtemmhVh0pDi3WOH0zOXWk6blv--r9PVzm1Mz0Gr6jqE4IxDI66FC-42FLw4X3ye5hEz/pub?output=xlsx',
  },
];

// Cache settings
export const CACHE = {
  /** Session storage key for cached task data */
  STORAGE_KEY: 'dashbem_tasks_cache',
  /** Max age in milliseconds before cache is considered stale (30 minutes) */
  MAX_AGE_MS: 30 * 60 * 1000,
} as const;

// Fetch settings
export const FETCH = {
  /** Number of retry attempts on failure */
  MAX_RETRIES: 3,
  /** Base delay for exponential backoff (ms) */
  BASE_DELAY_MS: 1000,
} as const;
