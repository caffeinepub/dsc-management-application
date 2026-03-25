import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertTriangle,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  Loader2,
  Menu,
  PlusCircle,
  Search,
  Table2,
  X,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { toast } from "sonner";
import type { DscRecord } from "../backend";
import {
  useGetAllDscRecords,
  useGetExpiringDscRecords,
  useGetInwardHistory,
  useGetOutwardHistory,
} from "../hooks/useQueries";
import {
  downloadDscExcel,
  exportExpiringDscsToExcel,
} from "../lib/excelExport";
import AddDscInline from "./AddDscInline";
import DeleteDscConfirmation from "./DeleteDscConfirmation";
import DscCounters from "./DscCounters";
import EditDscForm from "./EditDscForm";
import InwardDscForm from "./InwardDscForm";
import OutwardDscForm from "./OutwardDscForm";
import OutwardHistoryView from "./OutwardHistoryView";
import RenewDscForm from "./RenewDscForm";

type ActiveSection = "overview" | "records" | "add";

// ── DscRow ─────────────────────────────────────────────────────────────────────

interface DscRowProps {
  record: DscRecord;
  onHistory: (identifier: string) => void;
}

function DscRow({ record, onHistory }: DscRowProps) {
  const { data: outwardEntries = [], isLoading: outwardLoading } =
    useGetOutwardHistory(record.identifier);
  const { data: inwardEntries = [], isLoading: inwardLoading } =
    useGetInwardHistory(record.identifier);

  const isLoading = outwardLoading || inwardLoading;
  const isOutward = outwardEntries.length > inwardEntries.length;

  const expiryMs = Number(record.validTo) / 1_000_000;
  const now = Date.now();
  const daysUntilExpiry = Math.ceil((expiryMs - now) / (1000 * 60 * 60 * 24));
  const isExpired = daysUntilExpiry < 0;
  const isExpiringSoon = daysUntilExpiry >= 0 && daysUntilExpiry <= 30;

  return (
    <TableRow>
      <TableCell className="font-medium">{record.identifier}</TableCell>
      <TableCell>{record.panNumber}</TableCell>
      <TableCell className="hidden md:table-cell">
        {record.email || "—"}
      </TableCell>
      <TableCell className="hidden lg:table-cell">
        {record.phone || "—"}
      </TableCell>
      <TableCell className="hidden lg:table-cell">
        {new Date(Number(record.validFrom) / 1_000_000).toLocaleDateString(
          "en-IN",
        )}
      </TableCell>
      <TableCell>
        <span
          className={
            isExpired
              ? "text-destructive font-semibold"
              : isExpiringSoon
                ? "text-warning font-semibold"
                : ""
          }
        >
          {new Date(expiryMs).toLocaleDateString("en-IN")}
        </span>
        {isExpired && (
          <Badge variant="destructive" className="ml-2 text-xs">
            Expired
          </Badge>
        )}
        {isExpiringSoon && !isExpired && (
          <Badge
            variant="outline"
            className="ml-2 text-xs border-warning text-warning"
          >
            Expiring Soon
          </Badge>
        )}
      </TableCell>
      <TableCell>
        {isLoading ? (
          <Badge variant="outline" className="text-xs">
            <Loader2 className="h-3 w-3 animate-spin mr-1" />
            Loading
          </Badge>
        ) : isOutward ? (
          <Badge className="bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700">
            With Client
          </Badge>
        ) : (
          <Badge className="bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-700">
            In Office
          </Badge>
        )}
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1 flex-wrap">
          {isLoading ? (
            <Skeleton className="h-8 w-20" />
          ) : isOutward ? (
            <InwardDscForm dscRecord={record} />
          ) : (
            <OutwardDscForm dscRecord={record} />
          )}
          <Button
            size="sm"
            variant="ghost"
            className="text-xs h-7 px-2"
            onClick={() => onHistory(record.identifier)}
          >
            <History className="h-3 w-3 mr-1" />
            History
          </Button>
          <RenewDscForm dscRecord={record} />
          <EditDscForm dscRecord={record} />
          <DeleteDscConfirmation identifier={record.identifier} />
        </div>
      </TableCell>
    </TableRow>
  );
}

// ── Main Dashboard ─────────────────────────────────────────────────────────────

export default function DscDashboard() {
  const { data: records = [], isLoading } = useGetAllDscRecords();
  const { data: expiringRecords = [] } = useGetExpiringDscRecords();
  const { refetch: fetchExpiring, isFetching: fetchingExpiry } =
    useGetExpiringDscRecords();

  const [activeSection, setActiveSection] = useState<ActiveSection>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [selectedIdentifier, setSelectedIdentifier] = useState<string>("");
  const [search, setSearch] = useState("");

  const handleHistory = (identifier: string) => {
    setSelectedIdentifier(identifier);
    setHistoryOpen(true);
  };

  const handleExportAll = () => {
    if (records.length === 0) {
      toast.error("No DSC records to export");
      return;
    }
    downloadDscExcel(records);
    toast.success("Excel file downloaded");
  };

  const handleExpiryReport = async () => {
    const result = await fetchExpiring();
    const expiring = result.data ?? [];
    exportExpiringDscsToExcel(expiring);
    if (expiring.length === 0) {
      toast.info("No DSCs expiring within 30 days");
    } else {
      toast.success(
        `Expiry report downloaded (${expiring.length} record${
          expiring.length !== 1 ? "s" : ""
        })`,
      );
    }
  };

  const filteredRecords = records.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.identifier.toLowerCase().includes(q) ||
      (r.panNumber || "").toLowerCase().includes(q)
    );
  });

  const navItems: {
    id: ActiveSection | "expiry" | "export";
    label: string;
    icon: React.ReactNode;
    action?: () => void;
  }[] = [
    {
      id: "overview",
      label: "Overview",
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      id: "records",
      label: "All Records",
      icon: <Table2 className="h-4 w-4" />,
    },
    {
      id: "add",
      label: "Add DSC",
      icon: <PlusCircle className="h-4 w-4" />,
    },
    {
      id: "expiry",
      label: "Expiry Report",
      icon: fetchingExpiry ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <AlertTriangle className="h-4 w-4" />
      ),
      action: handleExpiryReport,
    },
    {
      id: "export",
      label: "Export All",
      icon: <FileSpreadsheet className="h-4 w-4" />,
      action: handleExportAll,
    },
  ];

  const handleNavClick = (item: (typeof navItems)[number]) => {
    if (item.action) {
      item.action();
    } else {
      setActiveSection(item.id as ActiveSection);
    }
    setSidebarOpen(false);
  };

  return (
    <div className="flex min-h-[calc(100vh-64px)] bg-background">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          onKeyDown={(e) => e.key === "Escape" && setSidebarOpen(false)}
          role="button"
          tabIndex={-1}
          aria-label="Close sidebar"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-16 h-[calc(100vh-4rem)] w-52 flex-shrink-0 bg-slate-800 text-white flex flex-col z-30 transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-slate-700">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
            Navigation
          </span>
          <button
            type="button"
            className="lg:hidden text-slate-400 hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Nav items */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
          {navItems.map((item) => {
            const isActive =
              !item.action && activeSection === (item.id as ActiveSection);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-700 hover:text-white"
                }`}
                data-ocid={`nav.${item.id}.link`}
              >
                {item.icon}
                {item.label}
                {item.id === "records" && records.length > 0 && (
                  <span className="ml-auto text-xs bg-slate-600 text-slate-200 rounded-full px-1.5 py-0.5">
                    {records.length}
                  </span>
                )}
                {item.id === "expiry" && expiringRecords.length > 0 && (
                  <span className="ml-auto text-xs bg-red-500 text-white rounded-full px-1.5 py-0.5">
                    {expiringRecords.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar footer hint */}
        <div className="px-4 py-3 border-t border-slate-700">
          <p className="text-xs text-slate-500">DSC Management v46</p>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0">
        {/* Mobile top bar */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="text-muted-foreground hover:text-foreground"
            data-ocid="nav.menu.button"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-medium text-foreground capitalize">
            {activeSection === "overview"
              ? "Overview"
              : activeSection === "records"
                ? "All Records"
                : "Add DSC"}
          </span>
        </div>

        {/* Mobile horizontal tab bar */}
        <div className="lg:hidden overflow-x-auto border-b border-border bg-card">
          <div className="flex gap-1 px-4 py-2 min-w-max">
            {navItems.map((item) => {
              const isActive =
                !item.action && activeSection === (item.id as ActiveSection);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                  data-ocid={`mobile.${item.id}.tab`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          {/* Overview section */}
          {activeSection === "overview" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-foreground mb-1">
                  Dashboard Overview
                </h2>
                <p className="text-sm text-muted-foreground">
                  Summary of all Digital Signature Certificates
                </p>
              </div>

              <DscCounters />

              {/* Expiring soon */}
              <div className="rounded-2xl border border-red-200 dark:border-red-800/50 bg-card shadow-sm overflow-hidden">
                <div className="flex items-center gap-2 px-5 py-4 bg-red-50 dark:bg-red-950/30 border-b border-red-200 dark:border-red-800/50">
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                  <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">
                    Expiring Soon (Next 30 Days)
                  </h3>
                  {expiringRecords.length > 0 && (
                    <Badge className="ml-auto bg-red-500 text-white border-0 text-xs">
                      {expiringRecords.length}
                    </Badge>
                  )}
                </div>
                {expiringRecords.length === 0 ? (
                  <div
                    className="py-8 text-center text-sm text-muted-foreground"
                    data-ocid="expiry.empty_state"
                  >
                    No DSCs expiring in the next 30 days
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Identifier</TableHead>
                          <TableHead>PAN</TableHead>
                          <TableHead>Expires On</TableHead>
                          <TableHead>Days Left</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {expiringRecords.map((record, idx) => {
                          const expiryMs = Number(record.validTo) / 1_000_000;
                          const daysLeft = Math.ceil(
                            (expiryMs - Date.now()) / (1000 * 60 * 60 * 24),
                          );
                          return (
                            <TableRow
                              key={record.identifier}
                              data-ocid={`expiry.item.${idx + 1}`}
                            >
                              <TableCell className="font-medium">
                                {record.identifier}
                              </TableCell>
                              <TableCell>{record.panNumber || "—"}</TableCell>
                              <TableCell className="text-red-600 font-medium">
                                {new Date(expiryMs).toLocaleDateString("en-IN")}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant="outline"
                                  className="border-red-400 text-red-600 text-xs"
                                >
                                  {daysLeft}d
                                </Badge>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* All Records section */}
          {activeSection === "records" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-0.5">
                    All Records
                    <Badge className="ml-2 text-xs" variant="secondary">
                      {records.length}
                    </Badge>
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Manage all DSC entries
                  </p>
                </div>
              </div>

              {/* Search */}
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or PAN…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 text-black"
                  data-ocid="records.search_input"
                />
              </div>

              {isLoading ? (
                <div className="space-y-3">
                  {[...Array(4)].map((_, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: skeleton loader order is stable
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : filteredRecords.length === 0 ? (
                <div
                  className="text-center py-16 text-muted-foreground"
                  data-ocid="records.empty_state"
                >
                  <p className="text-lg font-medium">
                    {search ? "No matching records" : "No DSC records found"}
                  </p>
                  <p className="text-sm mt-1">
                    {search
                      ? "Try a different search term."
                      : 'Add your first DSC using "Add DSC".'}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border overflow-x-auto shadow-sm">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Identifier</TableHead>
                        <TableHead>PAN Number</TableHead>
                        <TableHead className="hidden md:table-cell">
                          Email
                        </TableHead>
                        <TableHead className="hidden lg:table-cell">
                          Phone
                        </TableHead>
                        <TableHead className="hidden lg:table-cell">
                          Valid From
                        </TableHead>
                        <TableHead>Valid To</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRecords.map((record, idx) => (
                        <DscRow
                          key={record.identifier}
                          record={record}
                          onHistory={handleHistory}
                          data-ocid={`records.item.${idx + 1}`}
                        />
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}

          {/* Add DSC section */}
          {activeSection === "add" && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-foreground mb-0.5">
                  Add New DSC
                </h2>
                <p className="text-sm text-muted-foreground">
                  Register a new Digital Signature Certificate
                </p>
              </div>
              <AddDscInline />
            </div>
          )}
        </div>
      </div>

      <OutwardHistoryView
        identifier={selectedIdentifier}
        open={historyOpen}
        onOpenChange={setHistoryOpen}
      />
    </div>
  );
}
