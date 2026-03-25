import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  DscRecord,
  InwardEntry,
  OutwardEntry,
  RenewalEntry,
} from "../backend";
import { useActor } from "./useActor";

// ── DSC Records ───────────────────────────────────────────────────────────────

export function useGetAllDscRecords() {
  const { actor, isFetching } = useActor();

  return useQuery<DscRecord[]>({
    queryKey: ["allDscRecords"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllDscRecords();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetExpiringDscRecords() {
  const { actor, isFetching } = useActor();

  return useQuery<DscRecord[]>({
    queryKey: ["expiringDscRecords"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getExpiringDscRecords();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateDsc() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      identifier: string;
      panNumber: string;
      aadhaarNumber: string;
      email: string;
      phone: string;
      validFrom: bigint;
      validTo: bigint;
      panAttachment: string | null;
      aadhaarAttachment: string | null;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.createDsc(
        params.identifier,
        params.panNumber,
        params.aadhaarNumber,
        params.email,
        params.phone,
        params.validFrom,
        params.validTo,
        params.panAttachment,
        params.aadhaarAttachment,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allDscRecords"] });
    },
  });
}

export function useUpdateDsc() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      identifier: string;
      panNumber: string;
      aadhaarNumber: string;
      email: string;
      phone: string;
      validFrom: bigint;
      validTo: bigint;
      panAttachment: string | null;
      aadhaarAttachment: string | null;
    }) => {
      if (!actor) throw new Error("Actor not available");
      const result = await actor.updateDsc(
        params.identifier,
        params.panNumber,
        params.aadhaarNumber,
        params.email,
        params.phone,
        params.validFrom,
        params.validTo,
        params.panAttachment,
        params.aadhaarAttachment,
      );
      if (result !== null) throw new Error("Failed to update DSC");
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allDscRecords"] });
    },
  });
}

export function useDeleteDsc() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (identifier: string) => {
      if (!actor) throw new Error("Actor not available");
      const result = await actor.deleteDsc(identifier);
      if (result !== null) throw new Error("Failed to delete DSC");
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allDscRecords"] });
    },
  });
}

// ── Outward History ───────────────────────────────────────────────────────────

export function useGetOutwardHistory(identifier: string) {
  const { actor, isFetching } = useActor();

  return useQuery<OutwardEntry[]>({
    queryKey: ["outwardHistory", identifier],
    queryFn: async () => {
      if (!actor) return [];
      const result = await actor.getOutwardHistory(identifier);
      if (result.__kind__ === "err") {
        throw new Error(
          result.err.__kind__ === "notFound"
            ? result.err.notFound
            : result.err.__kind__ === "serverError"
              ? result.err.serverError
              : "Unknown error",
        );
      }
      return result.ok;
    },
    enabled: !!actor && !isFetching && !!identifier,
  });
}

export function useAddOutwardEntry() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { identifier: string; entry: OutwardEntry }) => {
      if (!actor) throw new Error("Actor not available");
      const result = await actor.addOutwardEntry(
        params.identifier,
        params.entry,
      );
      if (result !== null) {
        const errMsg =
          result.__kind__ === "notFound"
            ? result.notFound
            : result.__kind__ === "serverError"
              ? result.serverError
              : result.__kind__ === "validationError"
                ? result.validationError
                : "Unknown error";
        throw new Error(errMsg);
      }
      return result;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["outwardHistory", variables.identifier],
      });
      queryClient.invalidateQueries({
        queryKey: ["inwardHistory", variables.identifier],
      });
      queryClient.invalidateQueries({ queryKey: ["allDscRecords"] });
    },
  });
}

// ── Inward History ────────────────────────────────────────────────────────────

export function useGetInwardHistory(identifier: string) {
  const { actor, isFetching } = useActor();

  return useQuery<InwardEntry[]>({
    queryKey: ["inwardHistory", identifier],
    queryFn: async () => {
      if (!actor) return [];
      const result = await actor.getInwardHistory(identifier);
      if (result.__kind__ === "err") {
        throw new Error(
          result.err.__kind__ === "notFound"
            ? result.err.notFound
            : result.err.__kind__ === "serverError"
              ? result.err.serverError
              : "Unknown error",
        );
      }
      return result.ok;
    },
    enabled: !!actor && !isFetching && !!identifier,
  });
}

export function useAddInwardEntry() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { identifier: string; entry: InwardEntry }) => {
      if (!actor) throw new Error("Actor not available");
      const result = await actor.addInwardEntry(
        params.identifier,
        params.entry,
      );
      if (result !== null) {
        const errMsg =
          result.__kind__ === "notFound"
            ? result.notFound
            : result.__kind__ === "serverError"
              ? result.serverError
              : result.__kind__ === "validationError"
                ? result.validationError
                : "Unknown error";
        throw new Error(errMsg);
      }
      return result;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["outwardHistory", variables.identifier],
      });
      queryClient.invalidateQueries({
        queryKey: ["inwardHistory", variables.identifier],
      });
      queryClient.invalidateQueries({ queryKey: ["allDscRecords"] });
    },
  });
}

// ── Renewal History ───────────────────────────────────────────────────────────

export function useGetRenewalHistory(identifier: string) {
  const { actor, isFetching } = useActor();

  return useQuery<RenewalEntry[]>({
    queryKey: ["renewalHistory", identifier],
    queryFn: async () => {
      if (!actor) return [];
      const result = await actor.getRenewalHistory(identifier);
      if (result.__kind__ === "err") {
        throw new Error(
          result.err.__kind__ === "notFound"
            ? result.err.notFound
            : result.err.__kind__ === "serverError"
              ? result.err.serverError
              : "Unknown error",
        );
      }
      return result.ok;
    },
    enabled: !!actor && !isFetching && !!identifier,
  });
}

export function useAddRenewalEntry() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { identifier: string; entry: RenewalEntry }) => {
      if (!actor) throw new Error("Actor not available");
      const result = await actor.addRenewalEntry(
        params.identifier,
        params.entry,
      );
      if (result !== null) {
        const errMsg =
          result.__kind__ === "notFound"
            ? result.notFound
            : result.__kind__ === "serverError"
              ? result.serverError
              : result.__kind__ === "validationError"
                ? result.validationError
                : "Unknown error";
        throw new Error(errMsg);
      }
      return result;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["renewalHistory", variables.identifier],
      });
      queryClient.invalidateQueries({ queryKey: ["allDscRecords"] });
    },
  });
}
