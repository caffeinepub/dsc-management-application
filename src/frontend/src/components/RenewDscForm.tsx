import type { DscRecord } from "@/backend";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAddRenewalEntry } from "@/hooks/useQueries";
import { CheckCircle2, Download, Loader2, Mail, RefreshCw } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { toast } from "sonner";

interface RenewDscFormProps {
  dscRecord: DscRecord;
}

// Extract MIME type and extension from a base64 data URI or raw base64
function getFileInfo(dataStr: string): { mimeType: string; extension: string } {
  if (dataStr.startsWith("data:")) {
    const match = dataStr.match(/^data:([^;]+);base64,/);
    if (match) {
      const mime = match[1];
      const extMap: Record<string, string> = {
        "image/jpeg": "jpg",
        "image/jpg": "jpg",
        "image/png": "png",
        "image/gif": "gif",
        "image/webp": "webp",
        "image/bmp": "bmp",
        "application/pdf": "pdf",
      };
      return { mimeType: mime, extension: extMap[mime] || "bin" };
    }
  }
  // Default fallback
  return { mimeType: "application/octet-stream", extension: "bin" };
}

function downloadAttachment(dataStr: string, filename: string) {
  const { mimeType, extension } = getFileInfo(dataStr);
  let base64Data = dataStr;
  if (dataStr.startsWith("data:")) {
    base64Data = dataStr.split(",")[1];
  }
  const byteChars = atob(base64Data);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.${extension}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function RenewDscForm({ dscRecord }: RenewDscFormProps) {
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [remarks, setRemarks] = useState("");

  const addRenewal = useAddRenewalEntry();

  const resetForm = () => {
    setRemarks("");
    setSubmitted(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const entry = {
      newExpiryDate: BigInt(dscRecord.validTo),
      clientEmail: dscRecord.email || "",
      remarks: remarks.trim(),
    };

    try {
      const result = await addRenewal.mutateAsync({
        identifier: dscRecord.identifier,
        entry,
      });
      if (result && "__kind__" in result) {
        toast.error("Failed to record renewal entry.");
        return;
      }
      setSubmitted(true);
      toast.success("Renewal entry recorded successfully.");
    } catch {
      toast.error("Failed to record renewal entry.");
    }
  };

  const buildRenewalGmailUrl = () => {
    const validToDate = new Date(
      Number(dscRecord.validTo) / 1_000_000,
    ).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

    const panInfo = getFileInfo(dscRecord.panAttachment || "");
    const aadhaarInfo = getFileInfo(dscRecord.aadhaarAttachment || "");

    const subject = `DSC Renewal Request – ${dscRecord.identifier} | Expiry: ${validToDate}`;

    const body = `Dear Sir/Madam,

I hope this communication finds you in good health.

We wish to bring to your kind attention that the Digital Signature Certificate (DSC) for the below-mentioned client is due for renewal. We request you to kindly initiate the renewal process at the earliest to avoid any inconvenience.

──────────────────────────────────────
DSC RENEWAL DETAILS
──────────────────────────────────────
DSC Identifier  : ${dscRecord.identifier}
PAN Number      : ${dscRecord.panNumber}
Aadhaar Number  : ${dscRecord.aadhaarNumber}
Current Expiry  : ${validToDate}
Remarks         : ${remarks.trim() || "N/A"}
──────────────────────────────────────

DOCUMENTS ATTACHED:
${dscRecord.panAttachment ? `• PAN Card (${panInfo.extension.toUpperCase()} format)` : "• PAN Card: Not available"}
${dscRecord.aadhaarAttachment ? `• Aadhaar Card (${aadhaarInfo.extension.toUpperCase()} format)` : "• Aadhaar Card: Not available"}

Note: Please find the PAN and Aadhaar documents attached separately. Kindly download them using the attachment buttons provided in the application before sending this email.

We request you to process the renewal at the earliest and revert with the updated DSC at your convenience.

Thanking you for your continued support and cooperation.

Yours faithfully,
DSC Management Team`;

    return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(dscRecord.email || "")}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) resetForm();
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-1 text-amber-700 border-amber-300 hover:bg-amber-50"
        >
          <RefreshCw className="h-4 w-4" />
          Renew
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg bg-white border border-gray-200 shadow-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-gray-900">Renew DSC</DialogTitle>
        </DialogHeader>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-sm font-medium text-amber-800">
                DSC: {dscRecord.identifier}
              </p>
              <p className="text-xs text-amber-700 mt-1">
                Expiry:{" "}
                {new Date(
                  Number(dscRecord.validTo) / 1_000_000,
                ).toLocaleDateString("en-IN")}
              </p>
            </div>

            {/* DSC Details */}
            <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-2 text-sm">
              <p className="font-medium text-gray-700 mb-2">DSC Details</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-gray-500">PAN:</span>{" "}
                  <span className="font-medium text-gray-800">
                    {dscRecord.panNumber}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Aadhaar:</span>{" "}
                  <span className="font-medium text-gray-800">
                    {dscRecord.aadhaarNumber}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Email:</span>{" "}
                  <span className="font-medium text-gray-800">
                    {dscRecord.email}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Phone:</span>{" "}
                  <span className="font-medium text-gray-800">
                    {dscRecord.phone}
                  </span>
                </div>
              </div>
            </div>

            {/* Document Downloads */}
            {(dscRecord.panAttachment || dscRecord.aadhaarAttachment) && (
              <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-2">
                <p className="text-sm font-medium text-gray-700">
                  Attached Documents
                </p>
                <div className="flex gap-2 flex-wrap">
                  {dscRecord.panAttachment && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1 bg-white border-blue-300 text-blue-700 hover:bg-blue-50"
                      onClick={() =>
                        downloadAttachment(
                          dscRecord.panAttachment!,
                          `PAN_${dscRecord.identifier}`,
                        )
                      }
                    >
                      <Download className="h-3 w-3" />
                      Download PAN (
                      {getFileInfo(
                        dscRecord.panAttachment,
                      ).extension.toUpperCase()}
                      )
                    </Button>
                  )}
                  {dscRecord.aadhaarAttachment && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1 bg-white border-green-300 text-green-700 hover:bg-green-50"
                      onClick={() =>
                        downloadAttachment(
                          dscRecord.aadhaarAttachment!,
                          `Aadhaar_${dscRecord.identifier}`,
                        )
                      }
                    >
                      <Download className="h-3 w-3" />
                      Download Aadhaar (
                      {getFileInfo(
                        dscRecord.aadhaarAttachment,
                      ).extension.toUpperCase()}
                      )
                    </Button>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  Download documents above and attach them manually to the Gmail
                  compose window.
                </p>
              </div>
            )}

            <div>
              <Label className="text-gray-700 text-sm font-medium">
                Remarks
              </Label>
              <Textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Enter renewal remarks or instructions"
                className="mt-1 bg-white border-gray-300"
                rows={3}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setOpen(false);
                  resetForm();
                }}
                className="flex-1 bg-white"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={addRenewal.isPending}
                className="flex-1 bg-amber-600 hover:bg-amber-700 text-white"
              >
                {addRenewal.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                    Saving...
                  </>
                ) : (
                  "Record Renewal"
                )}
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 mt-2">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-green-800">
                  Renewal Entry Recorded
                </p>
                <p className="text-sm text-green-700 mt-1">
                  Renewal for DSC <strong>{dscRecord.identifier}</strong> has
                  been recorded.
                </p>
              </div>
            </div>

            {/* Document Downloads on success screen */}
            {(dscRecord.panAttachment || dscRecord.aadhaarAttachment) && (
              <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-2">
                <p className="text-sm font-medium text-gray-700">
                  Download Documents for Email
                </p>
                <div className="flex gap-2 flex-wrap">
                  {dscRecord.panAttachment && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1 bg-white border-blue-300 text-blue-700 hover:bg-blue-50"
                      onClick={() =>
                        downloadAttachment(
                          dscRecord.panAttachment!,
                          `PAN_${dscRecord.identifier}`,
                        )
                      }
                    >
                      <Download className="h-3 w-3" />
                      PAN (
                      {getFileInfo(
                        dscRecord.panAttachment,
                      ).extension.toUpperCase()}
                      )
                    </Button>
                  )}
                  {dscRecord.aadhaarAttachment && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1 bg-white border-green-300 text-green-700 hover:bg-green-50"
                      onClick={() =>
                        downloadAttachment(
                          dscRecord.aadhaarAttachment!,
                          `Aadhaar_${dscRecord.identifier}`,
                        )
                      }
                    >
                      <Download className="h-3 w-3" />
                      Aadhaar (
                      {getFileInfo(
                        dscRecord.aadhaarAttachment,
                      ).extension.toUpperCase()}
                      )
                    </Button>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  Download and attach these documents to the Gmail compose
                  window.
                </p>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setOpen(false);
                  resetForm();
                }}
                className="flex-1 bg-white"
              >
                Close
              </Button>
              {dscRecord.email && (
                <Button
                  onClick={() => window.open(buildRenewalGmailUrl(), "_blank")}
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white gap-1"
                >
                  <Mail className="h-4 w-4" />
                  Send Renewal Email via Gmail
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
