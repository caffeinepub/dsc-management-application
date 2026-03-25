import type { DscRecord } from "@/backend";
import { type DscSummaryRow, exportDscSummaryToExcel } from "@/lib/excelExport";
import { Building2, FileText, Users } from "lucide-react";
import React from "react";
import {
  useGetAllDscRecords,
  useGetInwardHistory,
  useGetOutwardHistory,
} from "../hooks/useQueries";

// ─── Per-DSC status tracker ───────────────────────────────────────────────────

interface SingleDscStatusProps {
  identifier: string;
  onStatus: (identifier: string, isOut: boolean) => void;
}

function SingleDscStatus({ identifier, onStatus }: SingleDscStatusProps) {
  const outwardQuery = useGetOutwardHistory(identifier);
  const inwardQuery = useGetInwardHistory(identifier);

  React.useEffect(() => {
    if (outwardQuery.data && inwardQuery.data) {
      const outCount = outwardQuery.data.length;
      const inCount = inwardQuery.data.length;
      onStatus(identifier, outCount > inCount);
    }
  }, [outwardQuery.data, inwardQuery.data, identifier, onStatus]);

  return null;
}

// ─── Main counters component ──────────────────────────────────────────────────

export default function DscCounters() {
  const { data: allRecords = [] } = useGetAllDscRecords();
  const [statusMap, setStatusMap] = React.useState<Record<string, boolean>>({});

  const handleStatus = React.useCallback(
    (identifier: string, isOut: boolean) => {
      setStatusMap((prev) => {
        if (prev[identifier] === isOut) return prev;
        return { ...prev, [identifier]: isOut };
      });
    },
    [],
  );

  const withClientRecords = allRecords.filter(
    (r) => statusMap[r.identifier] === true,
  );
  const inOfficeRecords = allRecords.filter(
    (r) => statusMap[r.identifier] !== true,
  );

  function buildSummaryRows(
    records: DscRecord[],
    defaultReason: string,
  ): DscSummaryRow[] {
    return records.map((r) => ({
      name: r.identifier,
      panNumber: r.panNumber || "N/A",
      reason: defaultReason,
      date: new Date(Number(r.validTo) / 1_000_000).toLocaleDateString("en-IN"),
    }));
  }

  const handleExportTotal = () => {
    const rows = allRecords.map((r) => ({
      name: r.identifier,
      panNumber: r.panNumber || "N/A",
      reason: statusMap[r.identifier] === true ? "With Client" : "In Office",
      date: new Date(Number(r.validTo) / 1_000_000).toLocaleDateString("en-IN"),
    }));
    exportDscSummaryToExcel(
      rows,
      `All_DSC_${new Date().toISOString().split("T")[0]}.xlsx`,
    );
  };

  const handleExportInOffice = () => {
    const rows = buildSummaryRows(inOfficeRecords, "In Office");
    exportDscSummaryToExcel(
      rows,
      `DSC_In_Office_${new Date().toISOString().split("T")[0]}.xlsx`,
    );
  };

  const handleExportWithClient = () => {
    const rows = buildSummaryRows(withClientRecords, "With Client");
    exportDscSummaryToExcel(
      rows,
      `DSC_With_Client_${new Date().toISOString().split("T")[0]}.xlsx`,
    );
  };

  const inOfficePercent =
    allRecords.length > 0
      ? Math.round((inOfficeRecords.length / allRecords.length) * 100)
      : 0;

  return (
    <>
      {/* Hidden status trackers */}
      {allRecords.map((r) => (
        <SingleDscStatus
          key={r.identifier}
          identifier={r.identifier}
          onStatus={handleStatus}
        />
      ))}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-4">
        {/* Total DSC */}
        <button
          type="button"
          onClick={handleExportTotal}
          title="Click to download Excel report"
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 p-6 shadow-xl hover:scale-[1.02] transition-transform duration-200 cursor-pointer text-left group"
          data-ocid="counters.primary_button"
        >
          <FileText className="absolute top-4 right-4 h-16 w-16 text-white opacity-10 group-hover:opacity-20 transition-opacity" />
          <p className="text-xs font-semibold text-blue-200 uppercase tracking-widest mb-1">
            Total DSC
          </p>
          <p className="text-5xl font-bold text-white mb-3">
            {allRecords.length}
          </p>
          <p className="text-xs text-blue-200 flex items-center gap-1">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-300" />
            Click to export Excel
          </p>
        </button>

        {/* DSC in Office */}
        <button
          type="button"
          onClick={handleExportInOffice}
          title="Click to download Excel report"
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-green-700 p-6 shadow-xl hover:scale-[1.02] transition-transform duration-200 cursor-pointer text-left group"
          data-ocid="counters.secondary_button"
        >
          <Building2 className="absolute top-4 right-4 h-16 w-16 text-white opacity-10 group-hover:opacity-20 transition-opacity" />
          <p className="text-xs font-semibold text-emerald-100 uppercase tracking-widest mb-1">
            DSC in Office
          </p>
          <p className="text-5xl font-bold text-white mb-3">
            {inOfficeRecords.length}
          </p>
          <p className="text-xs text-emerald-100 flex items-center gap-1">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-200" />
            Click to export Excel
          </p>
        </button>

        {/* DSC with Client */}
        <button
          type="button"
          onClick={handleExportWithClient}
          title="Click to download Excel report"
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 p-6 shadow-xl hover:scale-[1.02] transition-transform duration-200 cursor-pointer text-left group"
          data-ocid="counters.button"
        >
          <Users className="absolute top-4 right-4 h-16 w-16 text-white opacity-10 group-hover:opacity-20 transition-opacity" />
          <p className="text-xs font-semibold text-amber-100 uppercase tracking-widest mb-1">
            DSC with Client
          </p>
          <p className="text-5xl font-bold text-white mb-3">
            {withClientRecords.length}
          </p>
          <p className="text-xs text-amber-100 flex items-center gap-1">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-200" />
            Click to export Excel
          </p>
        </button>
      </div>

      {/* Distribution bar */}
      {allRecords.length > 0 && (
        <div className="rounded-2xl bg-card border border-border p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-foreground">
              DSC Distribution
            </p>
            <p className="text-xs text-muted-foreground">
              {allRecords.length} total
            </p>
          </div>
          <div className="relative h-3 rounded-full bg-amber-100 dark:bg-amber-900/30 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-700"
              style={{ width: `${inOfficePercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between mt-2.5">
            <span className="text-xs font-medium text-emerald-600 flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
              In Office — {inOfficeRecords.length}
            </span>
            <span className="text-xs font-medium text-amber-600 flex items-center gap-1.5">
              With Client — {withClientRecords.length}
              <span className="inline-block w-2 h-2 rounded-full bg-amber-500" />
            </span>
          </div>
        </div>
      )}
    </>
  );
}
