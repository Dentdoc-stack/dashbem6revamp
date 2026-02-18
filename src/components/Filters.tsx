"use client";

import { FilterState, TaskWithStatus } from '@/types';
import { X, Search } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

interface FiltersProps {
  filters: FilterState;
  setFilters: (filters: FilterState | ((prev: FilterState) => FilterState)) => void;
  filterOptions: {
    districts: string[];
    disciplines: string[];
    delayFlags: string[];
  };
  allTasks: TaskWithStatus[];
  affectedCount: number;
}

export default function Filters({ filters, setFilters, filterOptions, affectedCount }: FiltersProps) {
  const hasActiveFilters =
    filters.districts.length > 0 ||
    filters.disciplines.length > 0 ||
    filters.delayFlags.length > 0 ||
    filters.siteNameSearch.trim() !== '' ||
    filters.showOnlyDelayed;

  const clearFilters = () => {
    setFilters({
      districts: [],
      siteNameSearch: '',
      disciplines: [],
      delayFlags: [],
      dateRangeStart: null,
      dateRangeEnd: null,
      showOnlyDelayed: false,
    });
  };

  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground">Filters</h2>
          <div className="text-sm text-muted-foreground">{affectedCount.toLocaleString()} tasks affected</div>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="h-8">
              <X className="w-4 h-4 mr-1" />
              Clear all
            </Button>
          )}
        </div>

        {/* Filter Presets */}
        <div className="mb-4 flex flex-wrap gap-2">
          <span className="text-sm text-muted-foreground mr-2">Quick filters:</span>
          <Button
            variant={filters.showOnlyDelayed ? "default" : "outline"}
            size="sm"
            onClick={() => setFilters(prev => ({ ...prev, showOnlyDelayed: !prev.showOnlyDelayed }))}
            className="h-7 text-xs"
          >
            Delayed Only
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={clearFilters}
            className="h-7 text-xs"
          >
            All Tasks
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Site Search */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Search Site</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                value={filters.siteNameSearch}
                onChange={(e) => setFilters(prev => ({ ...prev, siteNameSearch: e.target.value }))}
                placeholder="Site name or ID..."
                className="pl-10"
              />
            </div>
          </div>

          {/* Districts */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              District ({filters.districts.length} selected)
            </label>
            <div className="border border-input rounded-lg p-2 max-h-32 overflow-y-auto">
              {filterOptions.districts.map((district) => {
                const id = `district-${district.replace(/\s+/g, '-')}`;
                const checked = filters.districts.includes(district);
                return (
                  <div
                    key={district}
                    className="flex items-center gap-2 py-1 cursor-pointer rounded hover:bg-muted"
                  >
                    <Checkbox
                      id={id}
                      checked={checked}
                      onCheckedChange={(v) => {
                        const setTo = !!v;
                        setFilters(prev => ({
                          ...prev,
                          districts: setTo
                            ? [...prev.districts, district]
                            : prev.districts.filter((d) => d !== district),
                        }));
                      }}
                    />
                    <label htmlFor={id} className="text-sm text-foreground">
                      {district}
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Disciplines */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Discipline ({filters.disciplines.length} selected)</label>
            <div className="border border-input rounded-lg p-2 max-h-32 overflow-y-auto">
              {filterOptions.disciplines.map((discipline) => {
                const id = `discipline-${discipline.replace(/\s+/g, '-')}`;
                const checked = filters.disciplines.includes(discipline);
                return (
                  <div key={discipline} className="flex items-center gap-2 py-1 hover:bg-muted cursor-pointer">
                    <Checkbox
                      id={id}
                      checked={checked}
                      onCheckedChange={(v) => {
                        const setTo = !!v;
                        setFilters(prev => ({
                          ...prev,
                          disciplines: setTo
                            ? [...prev.disciplines, discipline]
                            : prev.disciplines.filter((d) => d !== discipline),
                        }));
                      }}
                    />
                    <label htmlFor={id} className="text-sm text-foreground">
                      {discipline}
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Delay Flags */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Status ({filters.delayFlags.length} selected)</label>
            <div className="border border-input rounded-lg p-2 max-h-32 overflow-y-auto">
              {filterOptions.delayFlags.map((flag) => {
                const id = `flag-${flag.replace(/\s+/g, '-')}`;
                const checked = filters.delayFlags.includes(flag);
                return (
                  <div key={flag} className="flex items-center gap-2 py-1 hover:bg-muted cursor-pointer">
                    <Checkbox
                      id={id}
                      checked={checked}
                      onCheckedChange={(v) => {
                        const setTo = !!v;
                        setFilters(prev => ({
                          ...prev,
                          delayFlags: setTo
                            ? [...prev.delayFlags, flag]
                            : prev.delayFlags.filter((f) => f !== flag),
                        }));
                      }}
                    />
                    <label htmlFor={id} className="text-sm text-foreground">
                      {flag}
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Show Only Delayed */}
          <div className="flex items-center">
            <div className="flex items-center gap-2 cursor-pointer">
              <Checkbox
                id="show-only-delayed"
                checked={filters.showOnlyDelayed}
                onCheckedChange={(v) => setFilters(prev => ({ ...prev, showOnlyDelayed: !!v }))}
                className="h-5 w-5"
              />
              <label htmlFor="show-only-delayed" className="text-sm font-medium text-foreground">
                Show only delayed tasks
              </label>
            </div>
          </div>
        </div>

        {/* Active filter pills */}
        {hasActiveFilters && (
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            {filters.districts.map((d) => (
              <span key={`dist-pill-${d}`} className="inline-flex items-center gap-1 rounded-full bg-muted text-foreground px-3 py-1">
                District: {d}
                <button
                  aria-label={`Remove district ${d}`}
                  className="text-muted-foreground"
                  onClick={() => setFilters(prev => ({ ...prev, districts: prev.districts.filter((x) => x !== d) }))}
                >
                  ×
                </button>
              </span>
            ))}
            {filters.disciplines.map((d) => (
              <span key={`disc-pill-${d}`} className="inline-flex items-center gap-1 rounded-full bg-muted text-foreground px-3 py-1">
                Discipline: {d}
                <button
                  aria-label={`Remove discipline ${d}`}
                  className="text-muted-foreground"
                  onClick={() => setFilters(prev => ({ ...prev, disciplines: prev.disciplines.filter((x) => x !== d) }))}
                >
                  ×
                </button>
              </span>
            ))}
            {filters.delayFlags.map((d) => (
              <span key={`flag-pill-${d}`} className="inline-flex items-center gap-1 rounded-full bg-destructive/10 text-destructive px-3 py-1">
                Status: {d}
                <button
                  aria-label={`Remove status ${d}`}
                  className="text-destructive"
                  onClick={() => setFilters(prev => ({ ...prev, delayFlags: prev.delayFlags.filter((x) => x !== d) }))}
                >
                  ×
                </button>
              </span>
            ))}
            {filters.siteNameSearch.trim() && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent/20 text-accent-foreground px-3 py-1">
                Search: {filters.siteNameSearch}
                <button
                  aria-label="Clear search"
                  className="text-accent-foreground"
                  onClick={() => setFilters(prev => ({ ...prev, siteNameSearch: '' }))}
                >
                  ×
                </button>
              </span>
            )}
            {filters.showOnlyDelayed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 text-destructive px-3 py-1">
                Show only delayed
                <button
                  aria-label="Clear show only delayed"
                  className="text-destructive"
                  onClick={() => setFilters(prev => ({ ...prev, showOnlyDelayed: false }))}
                >
                  ×
                </button>
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
