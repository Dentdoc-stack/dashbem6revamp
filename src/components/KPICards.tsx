'use client';

import { DashboardKPIs } from '@/types';
import { formatPercent } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import {
  MapPin,
  CheckCircle,
  Clock,
  AlertCircle,
  PauseCircle,
  TrendingUp,
  Target,
  ShieldCheck,
} from 'lucide-react';

import type { LucideIcon } from 'lucide-react';

interface KPICardsProps {
  kpis: DashboardKPIs;
}

type CardItem = {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  tone: string;
  tooltip?: string;
};

export default function KPICards({ kpis }: KPICardsProps) {
  const outcomeCards: CardItem[] = [
    {
      label: 'Overall Weighted Progress',
      value: formatPercent(kpis.overallWeightedProgress),
      icon: TrendingUp,
      tone: 'primary',
      tooltip:
        'Weighted by planned duration. All tasks are included; those without reported progress are counted as 0%.',
    },
    {
      label: 'Sites with ≥1 Completed Task',
      value: kpis.sitesWithCompleted,
      icon: Target,
      tone: 'accent',
      tooltip: 'Count of sites that have at least one completed task.',
    },
    {
      label: 'Sites Fully Completed',
      value: kpis.sitesFullyCompleted,
      icon: ShieldCheck,
      tone: 'success',
      tooltip: 'Sites where 100% of tasks are completed.',
    },
  ];

  const executionCards: CardItem[] = [
    {
      label: 'Total Tasks',
      value: kpis.totalTasks,
      icon: MapPin,
      tone: 'muted',
    },
    {
      label: 'Completed',
      value: kpis.completedTasks,
      icon: CheckCircle,
      tone: 'success-subtle',
    },
    {
      label: 'In Progress',
      value: kpis.inProgressTasks,
      icon: Clock,
      tone: 'amber',
    },
    {
      label: 'Not Started',
      value: kpis.notStartedTasks,
      icon: PauseCircle,
      tone: 'muted-strong',
    },
    {
      label: 'Delayed',
      value: kpis.delayedTasks,
      icon: AlertCircle,
      tone: 'destructive-strong',
    },
  ];

  const toneClasses: Record<string, string> = {
    primary: 'bg-primary/10 text-primary',
    accent: 'bg-accent/20 text-accent-foreground',
    'success-subtle': 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400',
    success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400',
    amber: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400',
    'muted-strong': 'bg-muted text-foreground/70',
    destructive: 'bg-destructive/20 text-destructive',
    'destructive-strong': 'bg-destructive/15 text-destructive',
    muted: 'bg-muted text-muted-foreground',
  };

  const renderRow = (cards: CardItem[]) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const tone = toneClasses[card.tone] || toneClasses.muted;
        return (
          <Card key={card.label} className="hover:shadow-md transition-shadow group relative">
            <CardContent className="p-5">
              <div className="flex items-start justify-between mb-3">
                {Icon && (
                  <div className={`p-2 rounded-lg ${tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                )}
                {card.tooltip && (
                  <div className="relative">
                    <div className="w-4 h-4 rounded-full bg-muted flex items-center justify-center text-muted-foreground text-xs cursor-help peer">
                      ?
                    </div>
                    <div className="absolute right-0 top-6 z-50 hidden peer-hover:block w-64 p-3 rounded-lg bg-popover text-popover-foreground text-xs shadow-lg border border-border">
                      {card.tooltip}
                    </div>
                  </div>
                )}
              </div>
              <div className="text-2xl font-semibold text-foreground mb-1">
                {card.value}
              </div>
              <div className="text-sm text-muted-foreground">
                {card.label}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-4 mb-8">
      <div className="flex items-center justify-between">
        <h3 className="text-sm uppercase tracking-wide text-muted-foreground">Outcome KPIs</h3>
      </div>
      {renderRow(outcomeCards)}
      <div className="flex items-center justify-between pt-2">
        <h3 className="text-sm uppercase tracking-wide text-muted-foreground">Execution KPIs</h3>
      </div>
      {renderRow(executionCards)}
    </div>
  );
}
