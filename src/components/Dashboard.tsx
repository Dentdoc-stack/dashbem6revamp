'use client';

import { useMemo, useState, useCallback } from 'react';
import { TaskWithStatus, FilterState, PackageComplianceMap, IPCData } from '@/types';
import {
  groupTasksBySite,
  computeKPIs,
  applyFilters,
  getFilterOptions
} from '@/lib/dataProcessor';
import KPICards from './KPICards';
import Filters from './Filters';
import Charts from './Charts';
import SiteTable from './SiteTable';
import AlertBanner from './AlertBanner';
import GlobalSearch from './GlobalSearch';
import PackageComplianceCard from './PackageComplianceCard';
import IPCCard from './IPCCard';
import { RefreshCw, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import ThemeToggle from './ThemeToggle';
import { exportTasksToCSV, exportSitesToCSV } from '@/lib/csvExport';

interface DashboardProps {
  tasks: TaskWithStatus[];
  packageCompliance?: PackageComplianceMap | null;
  ipcData?: IPCData | null;
  onReset: () => void;
}

const INITIAL_FILTERS: FilterState = {
  districts: [],
  siteNameSearch: '',
  disciplines: [],
  delayFlags: [],
  dateRangeStart: null,
  dateRangeEnd: null,
  showOnlyDelayed: false,
};

export default function Dashboard({ tasks, packageCompliance, ipcData, onReset }: DashboardProps) {
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [quickFilter, setQuickFilter] = useState<string | null>(null);

  const handleQuickFilter = (filterType: 'overdue' | 'stale' | 'high-risk' | 'missing-evidence') => {
    setQuickFilter(filterType);
  };

  const clearQuickFilter = () => {
    setQuickFilter(null);
  };

  const handleSearchSelect = useCallback((task: TaskWithStatus) => {
    setFilters(prev => ({
      ...prev,
      siteNameSearch: task.site_name,
    }));
    setTimeout(() => {
      document.getElementById('sites-table')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }, []);

  // Compute filtered data
  const baseFilteredTasks = useMemo(() => applyFilters(tasks, filters), [tasks, filters]);

  const filteredTasks = useMemo(() => {
    if (!quickFilter) return baseFilteredTasks;

    switch (quickFilter) {
      case 'overdue':
        return baseFilteredTasks.filter(t => t.is_overdue);
      case 'stale':
        return baseFilteredTasks.filter(t => t.stale_update_flag);
      case 'high-risk':
        return baseFilteredTasks.filter(t => t.risk_task >= 40);
      case 'missing-evidence':
        return baseFilteredTasks.filter(t => !t.evidence_compliant_flag);
      default:
        return baseFilteredTasks;
    }
  }, [baseFilteredTasks, quickFilter]);

  // CRITICAL FIX: Aggregate ALL tasks to sites FIRST, then filter the sites
  const allSites = useMemo(() => groupTasksBySite(tasks), [tasks]);

  const sites = useMemo(() => {
    const filteredSiteKeys = new Set(filteredTasks.map(t => t.siteKey));
    const filtered = allSites.filter(site => filteredSiteKeys.has(site.siteKey));
    return [...filtered].sort((a, b) => {
      if (b.delayedTasks !== a.delayedTasks) return b.delayedTasks - a.delayedTasks;
      return a.weightedProgress - b.weightedProgress;
    });
  }, [allSites, filteredTasks]);

  const kpis = useMemo(() => computeKPIs(filteredTasks), [filteredTasks]);
  const filterOptions = useMemo(() => getFilterOptions(tasks), [tasks]);

  const lastUpdated = useMemo(() => {
    const dates = filteredTasks
      .map(t => t.last_updated)
      .filter((d): d is Date => d !== null)
      .map(d => d.getTime());
    if (dates.length === 0) return null;
    return new Date(Math.max(...dates));
  }, [filteredTasks]);

  const attentionItems = useMemo(() => {
    const topDelayed = [...sites]
      .filter(s => s.delayedTasks > 0)
      .slice(0, 3)
      .map(s => `${s.site_name} (${s.delayedTasks} delayed)`);
    const zeroProgressAfterStart = [...sites]
      .filter(s => s.weightedProgress === 0 && s.maxPlannedFinish)
      .slice(0, 3)
      .map(s => `${s.site_name}`);
    return { topDelayed, zeroProgressAfterStart };
  }, [sites]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-40 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                BEmONC6 Project Progress Dashboard
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                {tasks.length} tasks across {kpis.totalSites} sites
              </p>
            </div>
            <div className="flex items-center gap-2">
              <GlobalSearch tasks={tasks} onSelectResult={handleSearchSelect} />
              <ThemeToggle />
              <Button onClick={onReset} variant="outline">
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh Data
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* KPI Cards */}
        <KPICards kpis={kpis} />

        {/* IPC Card */}
        {ipcData && <IPCCard ipcData={ipcData} />}

        {/* Package Compliance Card */}
        {packageCompliance && (
          <PackageComplianceCard packageCompliance={packageCompliance} />
        )}

        {/* Alert Banner */}
        <AlertBanner tasks={tasks} onFilterClick={handleQuickFilter} />

        {/* Quick Filter Indicator */}
        {quickFilter && (
          <div className="mb-4 flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              Showing: <strong>{quickFilter.replace('-', ' ').toUpperCase()}</strong> tasks
            </span>
            <Button variant="outline" size="sm" onClick={clearQuickFilter}>
              Clear Filter
            </Button>
          </div>
        )}

        {/* Filters */}
        <Filters
          filters={filters}
          setFilters={setFilters}
          filterOptions={filterOptions}
          allTasks={tasks}
          affectedCount={filteredTasks.length}
        />

        {lastUpdated && (
          <p className="text-xs text-muted-foreground mb-4">Last updated on: {lastUpdated.toLocaleDateString()}</p>
        )}

        {/* Charts */}
        <Charts tasks={filteredTasks} />

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Attention Required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-foreground">
            <div>
              <span className="font-semibold">Top delayed sites:</span>{' '}
              {attentionItems.topDelayed.length > 0 ? attentionItems.topDelayed.join(', ') : 'None'}
            </div>
            <div>
              <span className="font-semibold">0% progress after planned start:</span>{' '}
              {attentionItems.zeroProgressAfterStart.length > 0 ? attentionItems.zeroProgressAfterStart.join(', ') : 'None'}
            </div>
            <div className="pt-2">
              <a href="#sites-table" className="text-primary hover:underline">Jump to sites table</a>
            </div>
          </CardContent>
        </Card>

        {/* Sites Table */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-foreground">Sites & Tasks</h3>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportTasksToCSV(filteredTasks)}
              className="text-xs"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Export Tasks CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportSitesToCSV(sites)}
              className="text-xs"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Export Sites CSV
            </Button>
          </div>
        </div>
        <SiteTable sites={sites} />
      </div>
    </div>
  );
}
