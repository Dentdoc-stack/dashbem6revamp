import { TaskWithStatus, SiteAggregate } from '@/types';
import { formatDate, formatPercent } from '@/lib/utils';

/**
 * Export filtered tasks to CSV and trigger a download.
 */
export function exportTasksToCSV(tasks: TaskWithStatus[], filename = 'bemonc6-tasks.csv') {
  const headers = [
    'Site ID',
    'Site Name',
    'District',
    'Task Name',
    'Discipline',
    'Status',
    'Progress %',
    'Planned Start',
    'Planned Finish',
    'Actual Start',
    'Actual Finish',
    'Weight',
    'Risk Score',
    'Is Overdue',
    'Delay Flag',
    'Remarks',
    'Last Updated',
  ];

  const rows = tasks.map((t) => [
    t.site_id,
    t.site_name,
    t.district,
    t.task_name,
    t.discipline,
    t.status,
    t.progress_pct !== null ? String(t.progress_pct) : '',
    formatDate(t.planned_start),
    formatDate(t.planned_finish),
    formatDate(t.actual_start),
    formatDate(t.actual_finish),
    String(t.task_weight_final || ''),
    String(t.risk_task ?? ''),
    t.is_overdue ? 'Yes' : 'No',
    t.delay_flag_calc ?? '',
    t.remarks ?? '',
    formatDate(t.last_updated),
  ]);

  downloadCSV(headers, rows, filename);
}

/**
 * Export site summary to CSV and trigger a download.
 */
export function exportSitesToCSV(sites: SiteAggregate[], filename = 'bemonc6-sites.csv') {
  const headers = [
    'Site ID',
    'Site Name',
    'District',
    'Weighted Progress %',
    'Total Tasks',
    'Completed',
    'In Progress',
    'Not Started',
    'Delayed',
    'Risk Score',
    'Last Updated',
  ];

  const rows = sites.map((s) => [
    s.site_id,
    s.site_name,
    s.district,
    formatPercent(s.weightedProgress),
    String(s.totalTasks),
    String(s.completedTasks),
    String(s.inProgressTasks),
    String(s.notStartedTasks),
    String(s.delayedTasks),
    String(s.riskScore),
    s.maxLastUpdated ? formatDate(s.maxLastUpdated) : '',
  ]);

  downloadCSV(headers, rows, filename);
}

function downloadCSV(headers: string[], rows: string[][], filename: string) {
  const escape = (v: string) => {
    if (v.includes(',') || v.includes('"') || v.includes('\n')) {
      return `"${v.replace(/"/g, '""')}"`;
    }
    return v;
  };

  const csvContent = [
    headers.map(escape).join(','),
    ...rows.map((row) => row.map(escape).join(',')),
  ].join('\n');

  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
