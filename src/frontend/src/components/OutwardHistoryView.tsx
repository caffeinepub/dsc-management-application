import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowDownToLine, ArrowUpFromLine, Inbox } from "lucide-react";
import React from "react";
import { useGetInwardHistory, useGetOutwardHistory } from "../hooks/useQueries";

interface OutwardHistoryViewProps {
  identifier: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function OutwardHistoryView({
  identifier,
  open,
  onOpenChange,
}: OutwardHistoryViewProps) {
  const { data: outwardEntries = [], isLoading: outwardLoading } =
    useGetOutwardHistory(identifier);
  const { data: inwardEntries = [], isLoading: inwardLoading } =
    useGetInwardHistory(identifier);

  const isLoading = outwardLoading || inwardLoading;

  // Pair outward entries with their corresponding inward returns
  const pairedEntries = outwardEntries.map((outward, index) => ({
    outward,
    inward: inwardEntries[index] ?? null,
  }));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl bg-white">
        <SheetHeader>
          <SheetTitle>Outward / Inward History</SheetTitle>
          <SheetDescription>
            Complete movement history for DSC: <strong>{identifier}</strong>
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="h-[calc(100vh-120px)] mt-4 pr-2">
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: skeleton loader order is stable
                <Skeleton key={i} className="h-32 w-full" />
              ))}
            </div>
          ) : pairedEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
              <Inbox className="h-10 w-10 opacity-40" />
              <p className="text-sm">
                No outward/inward history found for this DSC.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {pairedEntries.map(({ outward, inward }, index) => (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: no stable ID available
                  key={index}
                  className="rounded-lg border border-gray-200 overflow-hidden shadow-sm"
                >
                  {/* Outward Section */}
                  <div
                    className="bg-amber-50 p-4 border-b border-amber-100"
                    style={{ backgroundColor: "#fffbeb" }}
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <ArrowUpFromLine className="h-4 w-4 text-amber-600" />
                      <Badge className="bg-amber-100 text-amber-800 border-amber-200">
                        Outward #{index + 1}
                      </Badge>
                      <span className="text-xs text-gray-500 ml-auto">
                        {new Date(
                          Number(outward.outwardDate) / 1_000_000,
                        ).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                      <div>
                        <span className="text-gray-500">Client:</span>{" "}
                        <span className="font-medium text-gray-900">
                          {outward.clientName}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500">Handed Over By:</span>{" "}
                        <span className="font-medium text-gray-900">
                          {outward.handoverPerson}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500">Received By:</span>{" "}
                        <span className="font-medium text-gray-900">
                          {outward.receiverPerson}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500">Email 1:</span>{" "}
                        <span className="font-medium text-gray-900">
                          {outward.email1 || "—"}
                        </span>
                      </div>
                      {outward.email2 && (
                        <div>
                          <span className="text-gray-500">Email 2:</span>{" "}
                          <span className="font-medium text-gray-900">
                            {outward.email2}
                          </span>
                        </div>
                      )}
                      <div className="col-span-2">
                        <span className="text-gray-500">Purpose:</span>{" "}
                        <span className="font-medium text-gray-900">
                          {outward.purposeRemark}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Inward Section */}
                  {inward ? (
                    <div className="p-4" style={{ backgroundColor: "#f0fdf4" }}>
                      <div className="flex items-center gap-2 mb-3">
                        <ArrowDownToLine className="h-4 w-4 text-green-600" />
                        <Badge className="bg-green-100 text-green-800 border-green-200">
                          Inward (Return)
                        </Badge>
                        <span className="text-xs text-gray-500 ml-auto">
                          {new Date(
                            Number(inward.returnDate) / 1_000_000,
                          ).toLocaleDateString("en-IN")}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                        <div>
                          <span className="text-gray-500">Returned By:</span>{" "}
                          <span className="font-medium text-gray-900">
                            {inward.returnPerson}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Received By:</span>{" "}
                          <span className="font-medium text-gray-900">
                            {inward.receiverPerson}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Email 1:</span>{" "}
                          <span className="font-medium text-gray-900">
                            {inward.email1 || "—"}
                          </span>
                        </div>
                        {inward.email2 && (
                          <div>
                            <span className="text-gray-500">Email 2:</span>{" "}
                            <span className="font-medium text-gray-900">
                              {inward.email2}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div
                      className="p-3 flex items-center gap-2 text-sm text-gray-500"
                      style={{ backgroundColor: "#f9fafb" }}
                    >
                      <ArrowDownToLine className="h-4 w-4 opacity-40" />
                      <span>
                        Not yet returned — DSC is currently with client
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
