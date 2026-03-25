import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, Loader2, Paperclip, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { toast } from "sonner";
import { useCreateDsc } from "../hooks/useQueries";

interface AddDscInlineProps {
  onSuccess?: () => void;
}

function dateToNano(dateStr: string): bigint {
  return BigInt(new Date(dateStr).getTime()) * 1_000_000n;
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function downloadFile(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function AddDscInline({ onSuccess }: AddDscInlineProps) {
  const createDsc = useCreateDsc();

  const [form, setForm] = useState({
    identifier: "",
    panNumber: "",
    aadhaarNumber: "",
    email: "",
    phone: "",
    validFrom: "",
    validTo: "",
  });
  const [panFile, setPanFile] = useState<File | null>(null);
  const [aadhaarFile, setAadhaarFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.identifier.trim()) e.identifier = "Identifier is required";
    if (!form.panNumber.trim()) e.panNumber = "PAN number is required";
    if (!form.aadhaarNumber.trim())
      e.aadhaarNumber = "Aadhaar number is required";
    if (!form.validFrom) e.validFrom = "Valid from date is required";
    if (!form.validTo) e.validTo = "Valid to date is required";
    if (form.validFrom && form.validTo && form.validFrom >= form.validTo)
      e.validTo = "Expiry must be after start date";
    return e;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});

    let panAttachment: string | null = null;
    let aadhaarAttachment: string | null = null;
    try {
      if (panFile) panAttachment = await fileToBase64(panFile);
      if (aadhaarFile) aadhaarAttachment = await fileToBase64(aadhaarFile);
    } catch {
      toast.error("Failed to process file attachments");
      return;
    }

    try {
      await createDsc.mutateAsync({
        identifier: form.identifier.trim(),
        panNumber: form.panNumber.trim().toUpperCase(),
        aadhaarNumber: form.aadhaarNumber.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        validFrom: dateToNano(form.validFrom),
        validTo: dateToNano(form.validTo),
        panAttachment,
        aadhaarAttachment,
      });
      toast.success("DSC record created successfully");
      setForm({
        identifier: "",
        panNumber: "",
        aadhaarNumber: "",
        email: "",
        phone: "",
        validFrom: "",
        validTo: "",
      });
      setPanFile(null);
      setAadhaarFile(null);
      onSuccess?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create DSC record",
      );
    }
  };

  const field = (
    key: keyof typeof form,
    label: string,
    placeholder: string,
    type = "text",
  ) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={key}>{label}</Label>
      <Input
        id={key}
        type={type}
        placeholder={placeholder}
        value={form[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        className={errors[key] ? "border-destructive" : ""}
      />
      {errors[key] && <p className="text-xs text-destructive">{errors[key]}</p>}
    </div>
  );

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Add New DSC Record</CardTitle>
        <CardDescription>
          Fill in the details to register a new Digital Signature Certificate.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field("identifier", "DSC Identifier *", "e.g. DSC-001")}
            {field("panNumber", "PAN Number *", "e.g. ABCDE1234F")}
            {field("aadhaarNumber", "Aadhaar Number *", "e.g. 1234 5678 9012")}
            {field("email", "Email Address", "client@example.com", "email")}
            {field("phone", "Phone Number", "+91 98765 43210", "tel")}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field("validFrom", "Valid From *", "", "date")}
            {field("validTo", "Valid To *", "", "date")}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* PAN Card Attachment */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="panFile">PAN Card Attachment</Label>
              <div className="flex items-center gap-2 flex-wrap">
                <label
                  htmlFor="panFile"
                  className="flex items-center gap-2 cursor-pointer px-3 py-2 rounded-md border border-border text-sm text-muted-foreground hover:bg-muted transition-colors"
                >
                  <Paperclip className="h-4 w-4" />
                  {panFile ? panFile.name : "Choose file"}
                </label>
                <input
                  id="panFile"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => setPanFile(e.target.files?.[0] ?? null)}
                />
                {panFile && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1 text-blue-700 border-blue-300 hover:bg-blue-50"
                      onClick={() => downloadFile(panFile)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 text-destructive hover:text-destructive"
                      onClick={() => setPanFile(null)}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </>
                )}
              </div>
              {panFile && (
                <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                  {panFile.name}
                </p>
              )}
            </div>

            {/* Aadhaar Card Attachment */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="aadhaarFile">Aadhaar Card Attachment</Label>
              <div className="flex items-center gap-2 flex-wrap">
                <label
                  htmlFor="aadhaarFile"
                  className="flex items-center gap-2 cursor-pointer px-3 py-2 rounded-md border border-border text-sm text-muted-foreground hover:bg-muted transition-colors"
                >
                  <Paperclip className="h-4 w-4" />
                  {aadhaarFile ? aadhaarFile.name : "Choose file"}
                </label>
                <input
                  id="aadhaarFile"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => setAadhaarFile(e.target.files?.[0] ?? null)}
                />
                {aadhaarFile && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1 text-orange-700 border-orange-300 hover:bg-orange-50"
                      onClick={() => downloadFile(aadhaarFile)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 text-destructive hover:text-destructive"
                      onClick={() => setAadhaarFile(null)}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </>
                )}
              </div>
              {aadhaarFile && (
                <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                  {aadhaarFile.name}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              disabled={createDsc.isPending}
              className="gap-2"
            >
              {createDsc.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              {createDsc.isPending ? "Creating…" : "Create DSC Record"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
