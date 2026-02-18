'use client';

import { PackageComplianceMap, PackageCompliance, ComplianceStatus } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  ShieldCheck,
  ShieldAlert,
  ShieldQuestion,
  Users,
  FileCheck,
  HardHat,
  AlertTriangle
} from 'lucide-react';

interface PackageComplianceCardProps {
  packageCompliance: PackageComplianceMap;
}

function getStatusBadge(status: ComplianceStatus) {
  switch (status) {
    case 'COMPLIANT':
      return (
        <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 hover:bg-emerald-100">
          <ShieldCheck className="w-3 h-3 mr-1" />
          Compliant
        </Badge>
      );
    case 'NON_COMPLIANT':
      return (
        <Badge className="bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400 hover:bg-red-100">
          <ShieldAlert className="w-3 h-3 mr-1" />
          Non-Compliant
        </Badge>
      );
    case 'UNKNOWN':
      return (
        <Badge className="bg-muted text-muted-foreground hover:bg-muted">
          <ShieldQuestion className="w-3 h-3 mr-1" />
          Unknown
        </Badge>
      );
  }
}

function ComplianceDetail({
  compliance,
  packageId
}: {
  compliance: PackageCompliance;
  packageId: string;
}) {
  // Use the packageId as display name (data-driven)
  const displayName = packageId;

  return (
    <div className="p-4 rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between mb-3">
        <span className="font-medium text-foreground">{displayName}</span>
        {getStatusBadge(compliance.status)}
      </div>

      <div className="grid grid-cols-3 gap-4 text-sm">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-blue-600" />
          <span className="text-muted-foreground">Staff RFB:</span>
          <span className="font-medium text-foreground">
            {compliance.no_of_staff_rfb !== null ? compliance.no_of_staff_rfb : '—'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <FileCheck className="w-4 h-4 text-purple-600" />
          <span className="text-muted-foreground">CESMPS:</span>
          <span className={`font-medium ${
            compliance.cesmps_submitted === 'Yes' ? 'text-emerald-600' :
            compliance.cesmps_submitted === 'No' ? 'text-red-600' : 'text-muted-foreground'
          }`}>
            {compliance.cesmps_submitted || '—'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <HardHat className="w-4 h-4 text-amber-600" />
          <span className="text-muted-foreground">OHS:</span>
          <span className={`font-medium ${
            compliance.ohs_measures === 'Yes' ? 'text-emerald-600' :
            compliance.ohs_measures === 'No' ? 'text-red-600' : 'text-muted-foreground'
          }`}>
            {compliance.ohs_measures || '—'}
          </span>
        </div>
      </div>

      {compliance.issues.length > 0 && compliance.status === 'NON_COMPLIANT' && (
        <div className="mt-3 pt-3 border-t border-border">
          <p className="text-xs text-red-600 dark:text-red-400 flex items-start gap-1">
            <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
            <span>{compliance.issues.join('; ')}</span>
          </p>
        </div>
      )}
    </div>
  );
}

export default function PackageComplianceCard({
  packageCompliance,
}: PackageComplianceCardProps) {
  const allPackages = Object.keys(packageCompliance);

  // Calculate summary
  const summary = { compliant: 0, nonCompliant: 0, unknown: 0 };
  allPackages.forEach(pkgId => {
    const c = packageCompliance[pkgId];
    if (c) {
      if (c.status === 'COMPLIANT') summary.compliant++;
      else if (c.status === 'NON_COMPLIANT') summary.nonCompliant++;
      else summary.unknown++;
    }
  });

  const hasNonCompliant = allPackages.some(
    pkgId => packageCompliance[pkgId]?.status === 'NON_COMPLIANT'
  );

  return (
    <div className="mb-6">
      {hasNonCompliant && (
        <Card className="mb-4 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <ShieldAlert className="w-6 h-6 text-red-600 dark:text-red-400" />
              <div>
                <h4 className="font-semibold text-red-800 dark:text-red-300">Compliance Warning</h4>
                <p className="text-sm text-red-700 dark:text-red-400">
                  BEmONC6 package has compliance issues that require attention.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              BEmONC6 Compliance
            </CardTitle>

            <div className="flex items-center gap-2">
              {summary.compliant > 0 && (
                <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 hover:bg-emerald-100">
                  Compliant
                </Badge>
              )}
              {summary.nonCompliant > 0 && (
                <Badge className="bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400 hover:bg-red-100">
                  Non-Compliant
                </Badge>
              )}
              {summary.unknown > 0 && (
                <Badge className="bg-muted text-muted-foreground hover:bg-muted">
                  Unknown
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {allPackages.map(pkgId => (
              <ComplianceDetail
                key={pkgId}
                packageId={pkgId}
                compliance={packageCompliance[pkgId]}
              />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
