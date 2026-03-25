import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { RefreshCw } from "lucide-react";
import React, { useState } from "react";
import type { DscRecord } from "../backend";
import { useGetRenewalHistory } from "../hooks/useQueries";

interface RenewalHistoryTabProps {
  dscs: DscRecord[];
}

function nanoToDateStr(nano: bigint): string {
  const ms = Number(nano) / 1_000_000;
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function RenewalHistoryForDsc({ identifier }: { identifier: string }) {
  const { data: history, isLoading } = useGetRenewalHistory(identifier);

  if (isLoading) return <Skeleton className="h-16 w-full" />;
  if (!history || history.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-2 pl-1">
        No renewals recorded.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {history.map((entry, idx) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: no stable ID available
          key={idx}
          className="rounded-md border border-gray-200 p-3 text-sm space-y-1 shadow-sm"
          style={{ backgroundColor: "#ffffff" }}
        >
          <div className="flex items-center justify-between">
            <span className="font-medium text-gray-900">
              New Expiry: {nanoToDateStr(entry.newExpiryDate)}
            </span>
            <Badge variant="outline" className="text-xs">
              Renewal #{idx + 1}
            </Badge>
          </div>
          <div className="text-gray-600 space-y-0.5">
            {entry.clientEmail && <p>Email: {entry.clientEmail}</p>}
            {entry.remarks && <p>Remarks: {entry.remarks}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function RenewalHistoryTab({ dscs }: RenewalHistoryTabProps) {
  const [selectedId, setSelectedId] = useState<string>(
    dscs[0]?.identifier ?? "",
  );

  if (dscs.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <RefreshCw className="mx-auto h-10 w-10 mb-3 opacity-30" />
        <p className="font-medium">No DSC records found.</p>
        <p className="text-sm mt-1">
          Add a DSC record first to view renewal history.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex flex-col gap-1.5">
        <Label>Select DSC</Label>
        <Select value={selectedId} onValueChange={setSelectedId}>
          <SelectTrigger className="w-full sm:w-72">
            <SelectValue placeholder="Select a DSC…" />
          </SelectTrigger>
          <SelectContent>
            {dscs.map((dsc) => (
              <SelectItem key={dsc.identifier} value={dsc.identifier}>
                {dsc.identifier} — {dsc.panNumber}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedId && (
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
            Renewal History for {selectedId}
          </h3>
          <RenewalHistoryForDsc identifier={selectedId} />
        </div>
      )}
    </div>
  );
}
