'use client';

import { useState, useEffect } from 'react';
import { TaskWithStatus, PackageComplianceMap, IPCData } from '@/types';
import { fetchAllGoogleSheets, ParseError } from '@/lib/googleSheetsFetcher';
import { CACHE } from '@/lib/config';
import Dashboard from '@/components/Dashboard';
import DashboardSkeleton from '@/components/DashboardSkeleton';
import { Button } from '@/components/ui/button';
import { RefreshCw, AlertCircle, CheckCircle, AlertTriangle, X } from 'lucide-react';

export default function Home() {
  const [tasks, setTasks] = useState<TaskWithStatus[] | null>(null);
  const [packageCompliance, setPackageCompliance] = useState<PackageComplianceMap | null>(null);
  const [ipcData, setIPCData] = useState<IPCData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [parseErrors, setParseErrors] = useState<ParseError[]>([]);
  const [showParseErrors, setShowParseErrors] = useState(false);

  const loadData = async (forceRefresh = false) => {
    try {
      // Clear cache on force refresh
      if (forceRefresh) {
        try { sessionStorage.removeItem(CACHE.STORAGE_KEY); } catch { /* ignore */ }
      }

      // Fetch tasks and compliance data in parallel
      const [fetchResult, complianceResponse] = await Promise.all([
        fetchAllGoogleSheets(),
        fetch('/api/compliance').then(res => res.ok ? res.json() : null).catch(() => null),
      ]);

      setTasks(fetchResult.tasks);
      setParseErrors(fetchResult.parseErrors);
      setLastRefresh(new Date());
      setError(null);

      if (complianceResponse?.packageCompliance) {
        setPackageCompliance(complianceResponse.packageCompliance);
      } else {
        setPackageCompliance(null);
      }

      if (complianceResponse?.ipcData) {
        setIPCData(complianceResponse.ipcData);
      } else {
        setIPCData(null);
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      setError(`Failed to load data from Google Sheets: ${errorMsg}`);
    }
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await loadData(true);
    setRefreshing(false);
  };

  useEffect(() => {
    loadData().finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error && !tasks) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <div className="max-w-md mx-auto bg-card rounded-lg shadow-lg p-8">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-foreground mb-2 text-center">Error Loading Data</h2>
          <p className="text-muted-foreground mb-4 text-center">{error}</p>
          <p className="text-sm text-muted-foreground mb-6 text-center">
            Make sure the Google Sheet is shared with &quot;Anyone with the link&quot;
            and has a tab named &quot;Data_Entry&quot;.
          </p>
          <Button onClick={() => loadData().finally(() => setLoading(false))} className="w-full">
            Try Again
          </Button>
        </div>
      </main>
    );
  }

  if (tasks) {
    return (
      <div>
        {/* Top status bar */}
        <div className="bg-card border-b border-border shadow-sm">
          <div className="container mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              <span className="text-sm text-foreground">
                <strong>{tasks.length} tasks</strong> loaded from BEmONC6 Google Sheet
                {lastRefresh && (
                  <span className="text-muted-foreground ml-2">
                    (Last updated: {lastRefresh.toLocaleTimeString()})
                  </span>
                )}
              </span>
            </div>
            <Button
              onClick={handleManualRefresh}
              disabled={refreshing}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh Data'}
            </Button>
          </div>
        </div>

        {/* Parse error banner */}
        {parseErrors.length > 0 && (
          <div className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800">
            <div className="container mx-auto px-4 py-2 flex items-center justify-between">
              <button
                onClick={() => setShowParseErrors(!showParseErrors)}
                className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-200 hover:underline"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>{parseErrors.length} row{parseErrors.length > 1 ? 's' : ''} skipped due to data issues</span>
                <span className="text-xs">({showParseErrors ? 'hide' : 'show details'})</span>
              </button>
              <button onClick={() => setParseErrors([])} className="text-amber-600 hover:text-amber-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            {showParseErrors && (
              <div className="container mx-auto px-4 pb-3">
                <div className="max-h-32 overflow-y-auto text-xs text-amber-700 dark:text-amber-300 space-y-1">
                  {parseErrors.map((e, i) => (
                    <div key={i}>Row {e.row}: {e.message.slice(0, 120)}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <Dashboard
          tasks={tasks}
          packageCompliance={packageCompliance}
          ipcData={ipcData}
          onReset={handleManualRefresh}
        />
      </div>
    );
  }

  return null;
}
