import type { DscRecord, InwardEntry } from "@/backend";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAddInwardEntry } from "@/hooks/useQueries";
import {
  AlertCircle,
  ArrowDownLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const AUTO_CLOSE_SECONDS = 45;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface InwardDscFormProps {
  dscRecord: DscRecord;
}

export default function InwardDscForm({ dscRecord }: InwardDscFormProps) {
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [lastEntry, setLastEntry] = useState<InwardEntry | null>(null);
  const [lastRemarks, setLastRemarks] = useState("");
  const [countdown, setCountdown] = useState(AUTO_CLOSE_SECONDS);

  const [returnPerson, setReturnPerson] = useState("");
  const [receiverPerson, setReceiverPerson] = useState("");
  const [remarks, setRemarks] = useState("");
  const [email1, setEmail1] = useState(dscRecord.email || "");
  const [email2, setEmail2] = useState("");
  const [returnDate, setReturnDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );

  // Validation error states
  const [email1Error, setEmail1Error] = useState("");
  const [email2Error, setEmail2Error] = useState("");

  const addInward = useAddInwardEntry();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Start countdown when submitted becomes true
  useEffect(() => {
    if (submitted) {
      setCountdown(AUTO_CLOSE_SECONDS);
      intervalRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current!);
            intervalRef.current = null;
            setOpen(false);
            resetForm();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted]);

  const resetForm = () => {
    setReturnPerson("");
    setReceiverPerson("");
    setRemarks("");
    setEmail1(dscRecord.email || "");
    setEmail2("");
    setReturnDate(new Date().toISOString().split("T")[0]);
    setSubmitted(false);
    setEmailSent(false);
    setLastEntry(null);
    setLastRemarks("");
    setCountdown(AUTO_CLOSE_SECONDS);
    setEmail1Error("");
    setEmail2Error("");
  };

  const stopCountdownAndClose = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setOpen(false);
    resetForm();
  };

  const validateEmails = (): boolean => {
    let valid = true;

    // Email 1 is mandatory
    if (!email1.trim()) {
      setEmail1Error("Email 1 is required.");
      valid = false;
    } else if (!EMAIL_REGEX.test(email1.trim())) {
      setEmail1Error("Please enter a valid email address.");
      valid = false;
    } else {
      setEmail1Error("");
    }

    // Email 2 is optional but must be valid if provided
    if (email2.trim() && !EMAIL_REGEX.test(email2.trim())) {
      setEmail2Error("Please enter a valid email address.");
      valid = false;
    } else {
      setEmail2Error("");
    }

    return valid;
  };

  const openGmailCompose = (entry: InwardEntry, entryRemarks: string) => {
    const dateStr = new Date(
      Number(entry.returnDate) / 1_000_000,
    ).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

    const subject = `DSC Return Acknowledgment - ${dscRecord.identifier}`;

    const body = [
      `Dear ${entry.returnPerson},`,
      "",
      "I hope this message finds you well.",
      "",
      `This is to formally acknowledge the receipt of the Digital Signature Certificate (DSC) bearing Identifier ${dscRecord.identifier}, which has been duly returned and received on ${dateStr}.`,
      "",
      "Details of the DSC Return are as follows:",
      "",
      `  DSC Identifier   : ${dscRecord.identifier}`,
      `  Returned By      : ${entry.returnPerson}`,
      `  Received By      : ${entry.receiverPerson}`,
      `  Date of Return   : ${dateStr}`,
      `  Remarks          : ${entryRemarks || "N/A"}`,
      "",
      "We confirm that the above DSC has been safely received and the return has been duly recorded in our system. The DSC is now back in our custody.",
      "",
      "We appreciate your prompt return of the DSC. Should you require the DSC again or have any queries, please do not hesitate to contact us.",
      "",
      "Thanking you for your cooperation.",
      "",
      "Yours sincerely,",
      "",
      `${entry.receiverPerson}`,
      "DSC Management Team",
    ].join("\n");

    const toAddresses = [entry.email1, entry.email2].filter(Boolean).join(",");

    const mailtoUrl =
      `mailto:${encodeURIComponent(toAddresses)}` +
      `?subject=${encodeURIComponent(subject)}` +
      `&body=${encodeURIComponent(body)}`;

    // Use authuser=0 to open with the default logged-in Gmail account
    const gmailUrl = `https://mail.google.com/mail/?authuser=0&view=cm&fs=1&to=${encodeURIComponent(toAddresses)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    const newTab = window.open(gmailUrl, "_blank");
    if (!newTab) {
      window.location.href = mailtoUrl;
    }
    setEmailSent(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnPerson.trim() || !receiverPerson.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }

    if (!validateEmails()) {
      toast.error("Please fix the email errors before submitting.");
      return;
    }

    const entry: InwardEntry = {
      returnDate: BigInt(new Date(returnDate).getTime()) * 1_000_000n,
      returnPerson: returnPerson.trim(),
      receiverPerson: receiverPerson.trim(),
      email1: email1.trim(),
      email2: email2.trim(),
    };

    const currentRemarks = remarks.trim();

    try {
      const result = await addInward.mutateAsync({
        identifier: dscRecord.identifier,
        entry,
      });
      if (result && "__kind__" in result) {
        toast.error("Failed to record inward entry.");
        return;
      }
      setLastEntry(entry);
      setLastRemarks(currentRemarks);
      setSubmitted(true);
      toast.success("Inward entry recorded. Opening email window...");
      // Automatically open Gmail compose window after successful entry recording
      openGmailCompose(entry, currentRemarks);
    } catch {
      toast.error("Failed to record inward entry.");
    }
  };

  // Determine if closing should be blocked (only block if email not sent)
  const isCloseBlocked = submitted && !emailSent;

  const handleOpenChange = (v: boolean) => {
    if (!v && isCloseBlocked) {
      toast.warning(
        "Sending the acknowledgment email is mandatory. Please open the email before closing.",
        {
          duration: 4000,
        },
      );
      return;
    }
    if (!v) {
      stopCountdownAndClose();
      return;
    }
    setOpen(v);
  };

  // Progress percentage for countdown bar
  const progressPct = submitted ? (countdown / AUTO_CLOSE_SECONDS) * 100 : 100;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-1 text-green-700 border-green-300 hover:bg-green-50"
        >
          <ArrowDownLeft className="h-4 w-4" />
          Inward
        </Button>
      </DialogTrigger>
      <DialogContent
        className="max-w-lg bg-white border border-gray-200 shadow-xl max-h-[90vh] overflow-y-auto"
        onInteractOutside={(e) => {
          if (isCloseBlocked) {
            e.preventDefault();
            toast.warning(
              "Sending the acknowledgment email is mandatory. Please open the email before closing.",
              {
                duration: 4000,
              },
            );
          }
        }}
        onEscapeKeyDown={(e) => {
          if (isCloseBlocked) {
            e.preventDefault();
            toast.warning(
              "Sending the acknowledgment email is mandatory. Please open the email before closing.",
              {
                duration: 4000,
              },
            );
          }
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-gray-900 flex items-center gap-2">
            Record DSC Inward
            {isCloseBlocked && (
              <span className="inline-flex items-center gap-1 text-xs font-normal text-red-600 bg-red-50 border border-red-200 rounded-full px-2 py-0.5">
                <Lock className="h-3 w-3" />
                Email Required
              </span>
            )}
            {submitted && emailSent && (
              <span className="inline-flex items-center gap-1 text-xs font-normal text-green-600 bg-green-50 border border-green-200 rounded-full px-2 py-0.5">
                <Clock className="h-3 w-3" />
                Closes in {countdown}s
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-sm font-medium text-green-800">
                DSC: {dscRecord.identifier}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-gray-700 text-sm font-medium">
                  Returned By *
                </Label>
                <Input
                  value={returnPerson}
                  onChange={(e) => setReturnPerson(e.target.value)}
                  placeholder="Person returning DSC"
                  className="mt-1 bg-white border-gray-300"
                  required
                />
              </div>
              <div>
                <Label className="text-gray-700 text-sm font-medium">
                  Received By *
                </Label>
                <Input
                  value={receiverPerson}
                  onChange={(e) => setReceiverPerson(e.target.value)}
                  placeholder="Person receiving DSC"
                  className="mt-1 bg-white border-gray-300"
                  required
                />
              </div>
              <div className="col-span-2">
                <Label className="text-gray-700 text-sm font-medium">
                  Return Date *
                </Label>
                <Input
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="mt-1 bg-white border-gray-300"
                  required
                />
              </div>
              <div className="col-span-2">
                <Label className="text-gray-700 text-sm font-medium">
                  Remarks
                </Label>
                <Textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter any remarks"
                  className="mt-1 bg-white border-gray-300"
                  rows={2}
                />
              </div>
              <div>
                <Label className="text-gray-700 text-sm font-medium">
                  Email 1 <span className="text-red-600">*</span>
                </Label>
                <Input
                  type="email"
                  value={email1}
                  onChange={(e) => {
                    setEmail1(e.target.value);
                    if (email1Error) setEmail1Error("");
                  }}
                  onBlur={() => {
                    if (!email1.trim()) {
                      setEmail1Error("Email 1 is required.");
                    } else if (!EMAIL_REGEX.test(email1.trim())) {
                      setEmail1Error("Please enter a valid email address.");
                    } else {
                      setEmail1Error("");
                    }
                  }}
                  placeholder="Primary email (required)"
                  className={`mt-1 bg-white ${email1Error ? "border-red-500 focus-visible:ring-red-500" : "border-gray-300"}`}
                  required
                />
                {email1Error && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3 flex-shrink-0" />
                    {email1Error}
                  </p>
                )}
              </div>
              <div>
                <Label className="text-gray-700 text-sm font-medium">
                  Email 2
                </Label>
                <Input
                  type="email"
                  value={email2}
                  onChange={(e) => {
                    setEmail2(e.target.value);
                    if (email2Error) setEmail2Error("");
                  }}
                  onBlur={() => {
                    if (email2.trim() && !EMAIL_REGEX.test(email2.trim())) {
                      setEmail2Error("Please enter a valid email address.");
                    } else {
                      setEmail2Error("");
                    }
                  }}
                  placeholder="Secondary email (optional)"
                  className={`mt-1 bg-white ${email2Error ? "border-red-500 focus-visible:ring-red-500" : "border-gray-300"}`}
                />
                {email2Error && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3 flex-shrink-0" />
                    {email2Error}
                  </p>
                )}
              </div>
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
                disabled={addInward.isPending}
                className="flex-1 bg-green-700 hover:bg-green-800 text-white"
              >
                {addInward.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                    Saving...
                  </>
                ) : (
                  "Record Inward"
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
                  Inward Entry Recorded
                </p>
                <p className="text-sm text-green-700 mt-1">
                  DSC <strong>{dscRecord.identifier}</strong> has been marked as
                  returned by <strong>{lastEntry?.returnPerson}</strong>.
                </p>
              </div>
            </div>

            {lastEntry && (
              <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-2 text-sm">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-gray-500">Returned By:</span>{" "}
                    <span className="font-medium text-gray-800">
                      {lastEntry.returnPerson}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Received By:</span>{" "}
                    <span className="font-medium text-gray-800">
                      {lastEntry.receiverPerson}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Date:</span>{" "}
                    <span className="font-medium text-gray-800">
                      {new Date(
                        Number(lastEntry.returnDate) / 1_000_000,
                      ).toLocaleDateString("en-IN")}
                    </span>
                  </div>
                  {lastRemarks && (
                    <div className="col-span-2">
                      <span className="text-gray-500">Remarks:</span>{" "}
                      <span className="font-medium text-gray-800">
                        {lastRemarks}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Countdown timer bar */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <Clock className="h-4 w-4 text-green-500" />
                  <span>
                    {emailSent
                      ? `Window closes automatically in ${countdown} second${countdown !== 1 ? "s" : ""}`
                      : `Auto-close in ${countdown} second${countdown !== 1 ? "s" : ""} after sending email`}
                  </span>
                </div>
                <span className="text-sm font-bold text-green-700">
                  {countdown}s
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full transition-all duration-1000 ease-linear"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Email status section */}
            {!emailSent ? (
              <div className="bg-red-50 border-2 border-red-300 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-bold text-red-700">
                    Mandatory Step — Email Required
                  </p>
                  <p className="text-xs text-red-600 mt-1">
                    The email window was opened automatically. If it did not
                    open, click the button below. You must send the
                    acknowledgment email before closing this window.
                  </p>
                  <Button
                    onClick={() =>
                      lastEntry && openGmailCompose(lastEntry, lastRemarks)
                    }
                    className="mt-3 w-full bg-red-600 hover:bg-red-700 text-white gap-2"
                    size="sm"
                  >
                    <Mail className="h-4 w-4" />
                    Open Email Again
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-green-800">
                    Email Window Opened
                  </p>
                  <p className="text-xs text-green-700 mt-1">
                    The Gmail compose window has been opened. Please complete
                    and send the email.
                  </p>
                  <Button
                    onClick={() =>
                      lastEntry && openGmailCompose(lastEntry, lastRemarks)
                    }
                    variant="outline"
                    className="mt-3 w-full border-green-300 text-green-700 hover:bg-green-50 gap-2"
                    size="sm"
                  >
                    <Mail className="h-4 w-4" />
                    Open Email Again
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            )}

            <Button
              variant="outline"
              onClick={stopCountdownAndClose}
              disabled={isCloseBlocked}
              className="w-full bg-white"
            >
              {isCloseBlocked ? (
                <>
                  <Lock className="h-4 w-4 mr-1" />
                  Send Email to Close
                </>
              ) : (
                "Close"
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
