import * as XLSX from 'xlsx';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { taskSchema, Task, TaskWithStatus, TaskStatus, ScheduleBucket, EvidenceStatus, PhotoStatus, QualityFlag } from '@/types';
import { SCHEDULE_THRESHOLDS, DATA_QUALITY, RISK_WEIGHTS } from './config';
import { logger } from './logger';

// Enable strict date parsing
dayjs.extend(customParseFormat);

/**
 * Parse result that includes validation errors alongside successfully parsed tasks.
 */
export interface ParseResult {
  tasks: Task[];
  errors: ParseError[];
}

export interface ParseError {
  row: number;
  message: string;
}

/**
 * Parse DD-MM-YYYY, DD/MM/YYYY, or YYYY-MM-DD date strings strictly.
 * Falls back to Excel serial number conversion for numeric values.
 * No loose dayjs() fallback — prevents locale-dependent ambiguity.
 */
export function parseDMY(value: unknown): Date | null {
  if (!value) return null;

  // Handle Excel serial dates (numbers)
  if (typeof value === 'number') {
    return excelDateToJSDate(value);
  }

  // Handle date objects
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }

  // Handle string dates — strict parsing only
  if (typeof value === 'string') {
    const str = value.trim();
    if (!str) return null;

    // Try DD-MM-YYYY format (strict)
    let parsed = dayjs(str, 'DD-MM-YYYY', true);
    if (parsed.isValid()) return parsed.toDate();

    // Try DD/MM/YYYY format (strict)
    parsed = dayjs(str, 'DD/MM/YYYY', true);
    if (parsed.isValid()) return parsed.toDate();

    // Try ISO YYYY-MM-DD format (strict)
    parsed = dayjs(str, 'YYYY-MM-DD', true);
    if (parsed.isValid()) return parsed.toDate();

    // Try ISO with time: YYYY-MM-DDTHH:mm:ss
    parsed = dayjs(str, 'YYYY-MM-DDTHH:mm:ss', true);
    if (parsed.isValid()) return parsed.toDate();

    // Try MM/DD/YYYY (US format, strict)
    parsed = dayjs(str, 'MM/DD/YYYY', true);
    if (parsed.isValid()) return parsed.toDate();

    // No loose fallback — return null to avoid misinterpretation
    logger.debug(`Could not parse date string: "${str}"`, 'dataParser');
    return null;
  }

  return null;
}

/**
 * Convert Excel serial date to JS Date
 */
export function excelDateToJSDate(serial: number | string | Date): Date | null {
  if (serial instanceof Date) return isNaN(serial.getTime()) ? null : serial;
  if (!serial) return null;

  if (typeof serial === 'string') {
    return parseDMY(serial);
  }

  // Excel serial date (days since 1900-01-01)
  if (typeof serial === 'number') {
    const utc_days = Math.floor(serial - 25569);
    const utc_value = utc_days * 86400;
    const date_info = new Date(utc_value * 1000);
    return isNaN(date_info.getTime()) ? null : date_info;
  }

  return null;
}

/**
 * Extract Google Drive file ID from URL
 */
export function extractDriveFile(url: string | null): string | null {
  if (!url) return null;

  let match = url.match(/\/file\/d\/([-\w]+)/);
  if (match) return match[1];

  match = url.match(/[?&]id=([-\w]+)/);
  if (match) return match[1];

  match = url.match(/\/open\?id=([-\w]+)/);
  if (match) return match[1];

  match = url.match(/\/uc\?id=([-\w]+)/);
  if (match) return match[1];

  return null;
}

/**
 * Resolve Google Drive URLs to direct image URLs
 */
export function resolvePhotoURL(directUrl: string | null | undefined, shareUrl: string | null | undefined): {
  resolved: string | null;
  status: PhotoStatus;
} {
  if (directUrl && directUrl.trim().length > 0) {
    return { resolved: directUrl, status: 'direct-ok' };
  }

  if (shareUrl && shareUrl.trim().length > 0) {
    const fileId = extractDriveFile(shareUrl);
    if (fileId) {
      const resolved = `https://drive.google.com/uc?export=view&id=${fileId}`;
      return { resolved, status: 'resolved-from-share' };
    }
    return { resolved: null, status: 'unresolvable' };
  }

  return { resolved: null, status: 'missing' };
}

/**
 * Validate task data and return quality issues
 */
export function validateTaskData(task: Task, parsedDates: {
  planned_start: Date | null;
  planned_finish: Date | null;
  actual_start: Date | null;
  actual_finish: Date | null;
  last_updated: Date | null;
}): { issues: string[]; flag: QualityFlag } {
  const issues: string[] = [];
  const { planned_start, planned_finish, actual_start, actual_finish, last_updated } = parsedDates;

  if (planned_start && planned_finish && planned_finish < planned_start) {
    issues.push('planned_finish_before_start');
  }

  if (actual_start && actual_finish && actual_finish < actual_start) {
    issues.push('actual_finish_before_start');
  }

  if (task.progress_pct !== null && (task.progress_pct < 0 || task.progress_pct > 100)) {
    issues.push('progress_out_of_range');
  }

  if (task.progress_pct !== null && task.progress_pct >= 100 && !actual_finish) {
    issues.push('completed_but_missing_actual_finish');
  }

  if (!planned_start || !planned_finish) {
    issues.push('missing_planned_dates');
  }

  if (last_updated) {
    const daysSinceUpdate = dayjs().diff(dayjs(last_updated), 'day');
    if (daysSinceUpdate > DATA_QUALITY.STALE_DAYS) {
      issues.push('stale_update');
    }
  }

  if (task.planned_duration_days === null || task.planned_duration_days <= 0) {
    issues.push('duration_missing_or_zero');
  }

  let flag: QualityFlag = null;
  if (issues.includes('planned_finish_before_start') ||
    issues.includes('actual_finish_before_start') ||
    issues.includes('progress_out_of_range')) {
    flag = 'critical';
  } else if (issues.includes('completed_but_missing_actual_finish') ||
    issues.includes('missing_planned_dates') ||
    issues.includes('stale_update')) {
    flag = 'warning';
  } else if (issues.length > 0) {
    flag = 'info';
  }

  return { issues, flag };
}

/**
 * Compute schedule intelligence and status for a task.
 * Accepts pre-parsed dates to avoid double-parsing.
 */
export function computeTaskStatus(task: Task, preParsedDates?: {
  planned_start: Date | null;
  planned_finish: Date | null;
  actual_start: Date | null;
  actual_finish: Date | null;
  last_updated: Date | null;
}): TaskWithStatus {
  const today = new Date();
  const today_epoch = today.getTime();

  // Use pre-parsed dates if available, otherwise parse (for backward compat)
  const planned_start = preParsedDates?.planned_start ?? parseDMY(task.planned_start);
  const planned_finish = preParsedDates?.planned_finish ?? parseDMY(task.planned_finish);
  const actual_start = preParsedDates?.actual_start ?? parseDMY(task.actual_start);
  const actual_finish = preParsedDates?.actual_finish ?? parseDMY(task.actual_finish);
  const last_updated = preParsedDates?.last_updated ?? parseDMY(task.last_updated);

  // Generate unique keys
  const site_uid = `${task.package_id}|${task.district}|${task.site_id}`;
  const task_uid = `${site_uid}|${task.discipline}|${task.task_name}`;
  const siteKey = `${task.package_id}__${task.site_id}`;

  // Task weight — standardized on task_weight_final
  const task_weight_days = Math.max(1, task.planned_duration_days || 1);
  const task_weight_final = task_weight_days;

  // Validate data quality
  const qualityReport = validateTaskData(task, {
    planned_start, planned_finish, actual_start, actual_finish, last_updated,
  });

  // Stale update check
  const stale_update_flag = last_updated
    ? dayjs(today).diff(dayjs(last_updated), 'day') > DATA_QUALITY.STALE_DAYS
    : false;

  // Calculate planned progress (baseline)
  let planned_progress_pct: number | null = null;
  if (planned_start && planned_finish) {
    const S = planned_start.getTime();
    const F = planned_finish.getTime();
    const T = today_epoch;

    if (T <= S) {
      planned_progress_pct = 0;
    } else if (T >= F) {
      planned_progress_pct = 100;
    } else {
      planned_progress_pct = ((T - S) / (F - S)) * 100;
    }
  }

  // Progress delta
  const progress_delta_pct = task.progress_pct !== null && planned_progress_pct !== null
    ? task.progress_pct - planned_progress_pct
    : null;

  // Schedule bucket
  let schedule_bucket: ScheduleBucket | null = null;
  if (progress_delta_pct !== null) {
    if (progress_delta_pct > SCHEDULE_THRESHOLDS.AHEAD_DELTA) {
      schedule_bucket = 'ahead';
    } else if (progress_delta_pct >= SCHEDULE_THRESHOLDS.ONTRACK_LOW) {
      schedule_bucket = 'on-track';
    } else if (progress_delta_pct >= SCHEDULE_THRESHOLDS.ATRISK_LOW) {
      schedule_bucket = 'at-risk';
    } else {
      schedule_bucket = 'delayed';
    }
  }

  // Task status (5 states)
  let status: TaskStatus;
  let is_completed = false;
  let is_overdue = false;
  let is_stalled = false;

  if (actual_finish || (task.progress_pct !== null && task.progress_pct >= 100)) {
    status = 'completed';
    is_completed = true;
  } else if (!actual_start && (task.progress_pct === null || task.progress_pct === 0)) {
    status = 'not-started';
  } else if (planned_finish && today > planned_finish) {
    status = 'overdue';
    is_overdue = true;
  } else if (stale_update_flag && task.progress_pct !== null && task.progress_pct > 0) {
    status = 'stalled';
    is_stalled = true;
  } else {
    status = 'in-progress';
  }

  // Fallback schedule_bucket assignments
  if (schedule_bucket === null && (is_overdue || is_stalled)) {
    schedule_bucket = 'delayed';
  } else if (schedule_bucket === null && is_completed) {
    schedule_bucket = 'on-track';
  } else if (schedule_bucket === null && task.delay_flag_calc && task.delay_flag_calc.toUpperCase().includes('DELAY')) {
    schedule_bucket = 'delayed';
  } else if (schedule_bucket === null && status === 'in-progress') {
    schedule_bucket = 'on-track';
  }

  // Slip days
  let slip_days = 0;
  if (status === 'completed' && actual_finish && planned_finish) {
    slip_days = Math.floor((actual_finish.getTime() - planned_finish.getTime()) / (1000 * 60 * 60 * 24));
  } else if (is_overdue && planned_finish) {
    slip_days = Math.floor((today.getTime() - planned_finish.getTime()) / (1000 * 60 * 60 * 24));
  }

  // Photo resolution
  const beforeResult = resolvePhotoURL(task.before_photo_direct_url, task.before_photo_share_url);
  const afterResult = resolvePhotoURL(task.after_photo_direct_url, task.after_photo_share_url);

  // Evidence status
  const has_before = beforeResult.resolved !== null;
  const has_after = afterResult.resolved !== null;
  let evidence_status: EvidenceStatus;
  if (has_before && has_after) {
    evidence_status = 'before-after';
  } else if (has_before) {
    evidence_status = 'before-only';
  } else if (has_after) {
    evidence_status = 'after-only';
  } else {
    evidence_status = 'none';
  }

  const evidence_compliant_flag = evidence_status === 'before-after';

  // Risk score
  const missing_evidence = evidence_compliant_flag ? 0 : 1;
  const risk_task =
    (is_overdue ? RISK_WEIGHTS.OVERDUE : 0) +
    (stale_update_flag ? RISK_WEIGHTS.STALE : 0) +
    (missing_evidence * RISK_WEIGHTS.MISSING_EVIDENCE) +
    Math.max(0, -(progress_delta_pct || 0));

  // Legacy isDelayed flag
  const isDelayed = task.delay_flag_calc?.toUpperCase().includes('DELAY') ?? false;

  return {
    ...task,
    site_uid, task_uid, siteKey,
    status, is_completed, is_overdue, is_stalled, isDelayed,
    planned_progress_pct, progress_delta_pct, schedule_bucket, slip_days, stale_update_flag,
    weight: task_weight_final,
    task_weight_days, task_weight_final, task_weight_norm_site: 1,
    before_url_resolved: beforeResult.resolved,
    after_url_resolved: afterResult.resolved,
    before_photo_status: beforeResult.status,
    after_photo_status: afterResult.status,
    evidence_status, evidence_compliant_flag,
    data_quality_issues: qualityReport.issues,
    data_quality_flag: qualityReport.flag,
    risk_task,
    today_epoch,
  };
}

/**
 * Parse XLSX file and extract tasks from Data_Entry sheet.
 * Returns tasks and any row-level parse errors for user visibility.
 */
export async function parseXLSXFile(file: File): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });

        // Find Data_Entry sheet or use first sheet
        let sheetName = 'Data_Entry';
        if (!workbook.SheetNames.includes(sheetName)) {
          sheetName = workbook.SheetNames[0];
          logger.warn(`Sheet "Data_Entry" not found, using "${sheetName}"`, 'dataParser');
        }

        const worksheet = workbook.Sheets[sheetName];
        const rawData = XLSX.utils.sheet_to_json(worksheet, {
          raw: false,
          defval: null,
        });

        if (rawData.length === 0) {
          reject(new Error(`No data found in sheet "${sheetName}"`));
          return;
        }

        logger.debug(`Found ${rawData.length} rows`, 'dataParser');

        const tasks: Task[] = [];
        const errors: ParseError[] = [];

        for (let i = 0; i < rawData.length; i++) {
          try {
            const rowData = rawData[i] as Record<string, unknown>;

            // Skip empty rows
            if (!rowData.site_id && !rowData.package_id) {
              continue;
            }

            // Parse dates once
            const processedRow = {
              ...rowData,
              planned_start: parseDMY(rowData.planned_start as string | number | Date),
              planned_finish: parseDMY(rowData.planned_finish as string | number | Date),
              actual_start: parseDMY(rowData.actual_start as string | number | Date),
              actual_finish: parseDMY(rowData.actual_finish as string | number | Date),
              last_updated: parseDMY(rowData.last_updated as string | number | Date),
              progress_pct: rowData.progress_pct != null ? Number(rowData.progress_pct) : null,
              planned_duration_days: rowData.planned_duration_days != null ? Number(rowData.planned_duration_days) : null,
              Variance: rowData.Variance != null ? Number(rowData.Variance) : null,
            };

            const validated = taskSchema.parse(processedRow);
            tasks.push(validated);
          } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            errors.push({ row: i + 2, message });
          }
        }

        if (tasks.length === 0) {
          reject(new Error('No valid tasks could be parsed from the Excel file. Check column names and data format.'));
          return;
        }

        logger.info(`Parsed ${tasks.length} tasks (${errors.length} rows skipped)`, 'dataParser');
        resolve({ tasks, errors });
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Clamp progress percentage
 */
export function clampProgress(pct: number | null): number {
  if (pct === null) return 0;
  return Math.max(0, Math.min(100, pct));
}
