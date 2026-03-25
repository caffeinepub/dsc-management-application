import type { DscRecord, OutwardEntry } from "@/backend";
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
import { useAddOutwardEntry } from "@/hooks/useQueries";
import {
  AlertCircle,
  ArrowUpRight,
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

interface OutwardDscFormProps {
  dscRecord: DscRecord;
}

export default function OutwardDscForm({ dscRecord }: OutwardDscFormProps) {
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [lastEntry, setLastEntry] = useState<OutwardEntry | null>(null);
  const [countdown, setCountdown] = useState(AUTO_CLOSE_SECONDS);

  const [clientName, setClientName] = useState("");
  const [handoverPerson, setHandoverPerson] = useState("");
  const [receiverPerson, setReceiverPerson] = useState("");
  const [purposeRemark, setPurposeRemark] = useState("");
  const [email1, setEmail1] = useState(dscRecord.email || "");
  const [email2, setEmail2] = useState("");
  const [outwardDate, setOutwardDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );

  // Validation error states
  const [email1Error, setEmail1Error] = useState("");
  const [email2Error, setEmail2Error] = useState("");

  const addOutward = useAddOutwardEntry();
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
    setClientName("");
    setHandoverPerson("");
    setReceiverPerson("");
    setPurposeRemark("");
    setEmail1(dscRecord.email || "");
    setEmail2("");
    setOutwardDate(new Date().toISOString().split("T")[0]);
    setSubmitted(false);
    setEmailSent(false);
    setLastEntry(null);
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

  const openGmailCompose = (entry: OutwardEntry) => {
    const dateStr = new Date(
      Number(entry.outwardDate) / 1_000_000,
    ).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

    const subject = `DSC Handover Notification - ${dscRecord.identifier}`;

    const body = [
      `Dear ${entry.receiverPerson},`,
      "",
      "I hope this message finds you well.",
      "",
      `This is to formally notify you that the Digital Signature Certificate (DSC) bearing Identifier ${dscRecord.identifier} has been handed over to you on ${dateStr}.`,
      "",
      "Details of the DSC Handover are as follows:",
      "",
      `  DSC Identifier   : ${dscRecord.identifier}`,
      `  Client Name      : ${entry.clientName}`,
      `  Purpose / Remark : ${entry.purposeRemark || "N/A"}`,
      `  Handed Over By   : ${entry.handoverPerson}`,
      `  Received By      : ${entry.receiverPerson}`,
      `  Date of Handover : ${dateStr}`,
      "",
      "You are kindly requested to acknowledge receipt of the above DSC by replying to this email at your earliest convenience. Please ensure that the DSC is kept in safe custody and used only for its intended purpose.",
      "",
      "Should you have any queries or concerns regarding this handover, please do not hesitate to contact us.",
      "",
      "Thanking you for your cooperation.",
      "",
      "Yours sincerely,",
      "",
      `${entry.handoverPerson}`,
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
    if (
      !clientName.trim() ||
      !handoverPerson.trim() ||
      !receiverPerson.trim()
    ) {
      toast.error("Please fill in all required fields.");
      return;
    }

    if (!validateEmails()) {
      toast.error("Please fix the email errors before submitting.");
      return;
    }

    const entry: OutwardEntry = {
      clientName: clientName.trim(),
      outwardDate: BigInt(new Date(outwardDate).getTime()) * 1_000_000n,
      handoverPerson: handoverPerson.trim(),
      receiverPerson: receiverPerson.trim(),
      purposeRemark: purposeRemark.trim(),
      email1: email1.trim(),
      email2: email2.trim(),
    };

    try {
      const result = await addOutward.mutateAsync({
        identifier: dscRecord.identifier,
        entry,
      });
      if (result && "__kind__" in result) {
        toast.error("Failed to record outward entry.");
        return;
      }
      setLastEntry(entry);
      setSubmitted(true);
      toast.success("Outward entry recorded. Opening email window...");
      // Automatically open Gmail compose window after successful entry recording
      openGmailCompose(entry);
    } catch {
      toast.error("Failed to record outward entry.");
    }
  };

  // Determine if closing should be blocked (only block if email not sent AND countdown > 0)
  const isCloseBlocked = submitted && !emailSent;

  const handleOpenChange = (v: boolean) => {
    if (!v && isCloseBlocked) {
      toast.warning(
        "Sending the notification email is mandatory. Please open the email before closing.",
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
          className="gap-1 text-blue-700 border-blue-300 hover:bg-blue-50"
        >
          <ArrowUpRight className="h-4 w-4" />
          Outward
        </Button>
      </DialogTrigger>
      <DialogContent
        className="max-w-lg bg-white border border-gray-200 shadow-xl max-h-[90vh] overflow-y-auto"
        onInteractOutside={(e) => {
          if (isCloseBlocked) {
            e.preventDefault();
            toast.warning(
              "Sending the notification email is mandatory. Please open the email before closing.",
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
              "Sending the notification email is mandatory. Please open the email before closing.",
              {
                duration: 4000,
              },
            );
          }
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-gray-900 flex items-center gap-2">
            Record DSC Outward
            {isCloseBlocked && (
              <span className="inline-flex items-center gap-1 text-xs font-normal text-red-600 bg-red-50 border border-red-200 rounded-full px-2 py-0.5">
                <Lock className="h-3 w-3" />
                Email Required
              </span>
            )}
            {submitted && emailSent && (
              <span className="inline-flex items-center gap-1 text-xs font-normal text-blue-600 bg-blue-50 border border-blue-200 rounded-full px-2 py-0.5">
                <Clock className="h-3 w-3" />
                Closes in {countdown}s
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm font-medium text-blue-800">
                DSC: {dscRecord.identifier}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label className="text-gray-700 text-sm font-medium">
                  Client Name *
                </Label>
                <Input
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Enter client name"
                  className="mt-1 bg-white border-gray-300"
                  required
                />
              </div>
              <div>
                <Label className="text-gray-700 text-sm font-medium">
                  Handover By *
                </Label>
                <Input
                  value={handoverPerson}
                  onChange={(e) => setHandoverPerson(e.target.value)}
                  placeholder="Person handing over"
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
                  placeholder="Person receiving"
                  className="mt-1 bg-white border-gray-300"
                  required
                />
              </div>
              <div className="col-span-2">
                <Label className="text-gray-700 text-sm font-medium">
                  Outward Date *
                </Label>
                <Input
                  type="date"
                  value={outwardDate}
                  onChange={(e) => setOutwardDate(e.target.value)}
                  className="mt-1 bg-white border-gray-300"
                  required
                />
              </div>
              <div className="col-span-2">
                <Label className="text-gray-700 text-sm font-medium">
                  Purpose / Remark
                </Label>
                <Textarea
                  value={purposeRemark}
                  onChange={(e) => setPurposeRemark(e.target.value)}
                  placeholder="Enter purpose or remarks"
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
                disabled={addOutward.isPending}
                className="flex-1 bg-blue-700 hover:bg-blue-800 text-white"
              >
                {addOutward.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                    Saving...
                  </>
                ) : (
                  "Record Outward"
                )}
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 mt-2">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-blue-800">
                  Outward Entry Recorded
                </p>
                <p className="text-sm text-blue-700 mt-1">
                  DSC <strong>{dscRecord.identifier}</strong> has been handed
                  over to <strong>{lastEntry?.receiverPerson}</strong>.
                </p>
              </div>
            </div>

            {lastEntry && (
              <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-2 text-sm">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-gray-500">Client:</span>{" "}
                    <span className="font-medium text-gray-800">
                      {lastEntry.clientName}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Handover By:</span>{" "}
                    <span className="font-medium text-gray-800">
                      {lastEntry.handoverPerson}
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
                        Number(lastEntry.outwardDate) / 1_000_000,
                      ).toLocaleDateString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Countdown timer bar */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <Clock className="h-4 w-4 text-blue-500" />
                  <span>
                    {emailSent
                      ? `Window closes automatically in ${countdown} second${countdown !== 1 ? "s" : ""}`
                      : `Auto-close in ${countdown} second${countdown !== 1 ? "s" : ""} after sending email`}
                  </span>
                </div>
                <span className="text-sm font-bold text-blue-700">
                  {countdown}s
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-1000 ease-linear"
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
                    open, click the button below. You must send the notification
                    email before closing this window.
                  </p>
                  <Button
                    onClick={() => lastEntry && openGmailCompose(lastEntry)}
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
                    onClick={() => lastEntry && openGmailCompose(lastEntry)}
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
