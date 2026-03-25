import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useDeleteDsc } from "@/hooks/useQueries";
import { Loader2, Trash2 } from "lucide-react";
import React from "react";
import { toast } from "sonner";

interface DeleteDscConfirmationProps {
  identifier: string;
}

export default function DeleteDscConfirmation({
  identifier,
}: DeleteDscConfirmationProps) {
  const deleteDsc = useDeleteDsc();

  const handleDelete = async () => {
    try {
      await deleteDsc.mutateAsync(identifier);
      toast.success(`DSC "${identifier}" deleted successfully.`);
    } catch (_err) {
      toast.error("Failed to delete DSC record.");
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm" className="gap-1">
          <Trash2 className="h-4 w-4" />
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent
        style={{ backgroundColor: "#ffffff", background: "#ffffff" }}
        className="bg-white border border-gray-200 shadow-xl"
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="text-gray-900">
            Delete DSC Record
          </AlertDialogTitle>
          <AlertDialogDescription className="text-gray-600">
            Are you sure you want to permanently delete the DSC record for{" "}
            <span className="font-semibold text-gray-800">"{identifier}"</span>?
            This action cannot be undone and will remove all associated outward,
            inward, and renewal history.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="bg-white text-gray-700 border-gray-300 hover:bg-gray-50">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={deleteDsc.isPending}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            {deleteDsc.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
                Deleting...
              </>
            ) : (
              "Delete Permanently"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
