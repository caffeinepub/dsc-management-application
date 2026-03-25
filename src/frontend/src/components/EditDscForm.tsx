import type { DscRecord } from "@/backend";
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
import { useUpdateDsc } from "@/hooks/useQueries";
import { Download, Loader2, Pencil, Upload } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface EditDscFormProps {
  dscRecord: DscRecord;
}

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

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function EditDscForm({ dscRecord }: EditDscFormProps) {
  const [open, setOpen] = useState(false);

  const [panNumber, setPanNumber] = useState(dscRecord.panNumber);
  const [aadhaarNumber, setAadhaarNumber] = useState(dscRecord.aadhaarNumber);
  const [email, setEmail] = useState(dscRecord.email);
  const [phone, setPhone] = useState(dscRecord.phone);
  const [validFrom, setValidFrom] = useState(
    new Date(Number(dscRecord.validFrom) / 1_000_000)
      .toISOString()
      .split("T")[0],
  );
  const [validTo, setValidTo] = useState(
    new Date(Number(dscRecord.validTo) / 1_000_000).toISOString().split("T")[0],
  );
  const [panAttachment, setPanAttachment] = useState<string | null>(
    dscRecord.panAttachment ?? null,
  );
  const [aadhaarAttachment, setAadhaarAttachment] = useState<string | null>(
    dscRecord.aadhaarAttachment ?? null,
  );
  const [panFileName, setPanFileName] = useState<string>("");
  const [aadhaarFileName, setAadhaarFileName] = useState<string>("");

  const updateDsc = useUpdateDsc();

  useEffect(() => {
    if (open) {
      setPanNumber(dscRecord.panNumber);
      setAadhaarNumber(dscRecord.aadhaarNumber);
      setEmail(dscRecord.email);
      setPhone(dscRecord.phone);
      setValidFrom(
        new Date(Number(dscRecord.validFrom) / 1_000_000)
          .toISOString()
          .split("T")[0],
      );
      setValidTo(
        new Date(Number(dscRecord.validTo) / 1_000_000)
          .toISOString()
          .split("T")[0],
      );
      setPanAttachment(dscRecord.panAttachment ?? null);
      setAadhaarAttachment(dscRecord.aadhaarAttachment ?? null);
      setPanFileName("");
      setAadhaarFileName("");
    }
  }, [open, dscRecord]);

  const handlePanFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const b64 = await fileToBase64(file);
    setPanAttachment(b64);
    setPanFileName(file.name);
  };

  const handleAadhaarFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const b64 = await fileToBase64(file);
    setAadhaarAttachment(b64);
    setAadhaarFileName(file.name);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = await updateDsc.mutateAsync({
        identifier: dscRecord.identifier,
        panNumber: panNumber.trim(),
        aadhaarNumber: aadhaarNumber.trim(),
        email: email.trim(),
        phone: phone.trim(),
        validFrom: BigInt(new Date(validFrom).getTime()) * 1_000_000n,
        validTo: BigInt(new Date(validTo).getTime()) * 1_000_000n,
        panAttachment: panAttachment,
        aadhaarAttachment: aadhaarAttachment,
      });
      if (result && "__kind__" in result) {
        toast.error("Failed to update DSC record.");
        return;
      }
      toast.success("DSC record updated successfully.");
      setOpen(false);
    } catch {
      toast.error("Failed to update DSC record.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-1 text-gray-700 border-gray-300 hover:bg-gray-50"
        >
          <Pencil className="h-4 w-4" />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent
        style={{ backgroundColor: "#ffffff", background: "#ffffff" }}
        className="max-w-lg bg-white border border-gray-200 shadow-xl max-h-[90vh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle className="text-gray-900">Edit DSC Record</DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 mt-2"
          style={{ backgroundColor: "#ffffff" }}
        >
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm font-medium text-blue-800">
              DSC: {dscRecord.identifier}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-gray-700 text-sm font-medium">
                PAN Number
              </Label>
              <Input
                value={panNumber}
                onChange={(e) => setPanNumber(e.target.value)}
                className="mt-1 bg-white border-gray-300"
                placeholder="PAN Number"
              />
            </div>
            <div>
              <Label className="text-gray-700 text-sm font-medium">
                Aadhaar Number
              </Label>
              <Input
                value={aadhaarNumber}
                onChange={(e) => setAadhaarNumber(e.target.value)}
                className="mt-1 bg-white border-gray-300"
                placeholder="Aadhaar Number"
              />
            </div>
            <div>
              <Label className="text-gray-700 text-sm font-medium">Email</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 bg-white border-gray-300"
                placeholder="Email"
              />
            </div>
            <div>
              <Label className="text-gray-700 text-sm font-medium">Phone</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 bg-white border-gray-300"
                placeholder="Phone"
              />
            </div>
            <div>
              <Label className="text-gray-700 text-sm font-medium">
                Valid From
              </Label>
              <Input
                type="date"
                value={validFrom}
                onChange={(e) => setValidFrom(e.target.value)}
                className="mt-1 bg-white border-gray-300"
              />
            </div>
            <div>
              <Label className="text-gray-700 text-sm font-medium">
                Valid To
              </Label>
              <Input
                type="date"
                value={validTo}
                onChange={(e) => setValidTo(e.target.value)}
                className="mt-1 bg-white border-gray-300"
              />
            </div>
          </div>

          {/* PAN Attachment */}
          <div
            className="border border-gray-200 rounded-lg p-3 space-y-2"
            style={{ backgroundColor: "#ffffff" }}
          >
            <Label className="text-gray-700 text-sm font-medium">
              PAN Card Document
            </Label>
            {panAttachment && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 flex-1">
                  {panFileName
                    ? panFileName
                    : `Stored file (${getFileInfo(panAttachment).extension.toUpperCase()})`}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1 bg-white border-blue-300 text-blue-700 hover:bg-blue-50 text-xs"
                  onClick={() =>
                    downloadAttachment(
                      panAttachment,
                      `PAN_${dscRecord.identifier}`,
                    )
                  }
                >
                  <Download className="h-3 w-3" />
                  Download ({getFileInfo(panAttachment).extension.toUpperCase()}
                  )
                </Button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 cursor-pointer text-xs text-blue-700 border border-blue-300 rounded px-2 py-1 bg-white hover:bg-blue-50">
                <Upload className="h-3 w-3" />
                {panAttachment ? "Replace PAN" : "Upload PAN"}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={handlePanFileChange}
                />
              </label>
              {panAttachment && (
                <button
                  type="button"
                  className="text-xs text-red-500 hover:text-red-700"
                  onClick={() => {
                    setPanAttachment(null);
                    setPanFileName("");
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          {/* Aadhaar Attachment */}
          <div
            className="border border-gray-200 rounded-lg p-3 space-y-2"
            style={{ backgroundColor: "#ffffff" }}
          >
            <Label className="text-gray-700 text-sm font-medium">
              Aadhaar Card Document
            </Label>
            {aadhaarAttachment && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 flex-1">
                  {aadhaarFileName
                    ? aadhaarFileName
                    : `Stored file (${getFileInfo(aadhaarAttachment).extension.toUpperCase()})`}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1 bg-white border-green-300 text-green-700 hover:bg-green-50 text-xs"
                  onClick={() =>
                    downloadAttachment(
                      aadhaarAttachment,
                      `Aadhaar_${dscRecord.identifier}`,
                    )
                  }
                >
                  <Download className="h-3 w-3" />
                  Download (
                  {getFileInfo(aadhaarAttachment).extension.toUpperCase()})
                </Button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 cursor-pointer text-xs text-green-700 border border-green-300 rounded px-2 py-1 bg-white hover:bg-green-50">
                <Upload className="h-3 w-3" />
                {aadhaarAttachment ? "Replace Aadhaar" : "Upload Aadhaar"}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={handleAadhaarFileChange}
                />
              </label>
              {aadhaarAttachment && (
                <button
                  type="button"
                  className="text-xs text-red-500 hover:text-red-700"
                  onClick={() => {
                    setAadhaarAttachment(null);
                    setAadhaarFileName("");
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="flex-1 bg-white"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={updateDsc.isPending}
              className="flex-1 bg-blue-700 hover:bg-blue-800 text-white"
            >
              {updateDsc.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
