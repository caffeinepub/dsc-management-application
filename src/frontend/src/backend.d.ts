import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface RenewalEntry {
    newExpiryDate: Time;
    clientEmail: string;
    remarks: string;
}
export interface InwardEntry {
    receiverPerson: string;
    email1: string;
    email2: string;
    returnPerson: string;
    returnDate: Time;
}
export type Time = bigint;
export type Error_ = {
    __kind__: "serverError";
    serverError: string;
} | {
    __kind__: "validationError";
    validationError: string;
} | {
    __kind__: "notFound";
    notFound: string;
};
export interface OutwardEntry {
    outwardDate: Time;
    receiverPerson: string;
    clientName: string;
    handoverPerson: string;
    email1: string;
    email2: string;
    purposeRemark: string;
}
export interface UserProfile {
    name: string;
}
export interface DscRecord {
    validFrom: Time;
    validTo: Time;
    email: string;
    panAttachment?: string;
    panNumber: string;
    aadhaarNumber: string;
    phone: string;
    identifier: string;
    aadhaarAttachment?: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addInwardEntry(identifier: string, entry: InwardEntry): Promise<Error_ | null>;
    addOutwardEntry(identifier: string, entry: OutwardEntry): Promise<Error_ | null>;
    addRenewalEntry(identifier: string, entry: RenewalEntry): Promise<Error_ | null>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createDsc(identifier: string, panNumber: string, aadhaarNumber: string, email: string, phone: string, validFrom: Time, validTo: Time, panAttachment: string | null, aadhaarAttachment: string | null): Promise<void>;
    deleteDsc(identifier: string): Promise<Error_ | null>;
    getAllDscRecords(): Promise<Array<DscRecord>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getDsc(identifier: string): Promise<{
        __kind__: "ok";
        ok: DscRecord;
    } | {
        __kind__: "err";
        err: Error_;
    }>;
    getExpiringDscRecords(): Promise<Array<DscRecord>>;
    getInwardHistory(identifier: string): Promise<{
        __kind__: "ok";
        ok: Array<InwardEntry>;
    } | {
        __kind__: "err";
        err: Error_;
    }>;
    getOutwardHistory(identifier: string): Promise<{
        __kind__: "ok";
        ok: Array<OutwardEntry>;
    } | {
        __kind__: "err";
        err: Error_;
    }>;
    getRenewalHistory(identifier: string): Promise<{
        __kind__: "ok";
        ok: Array<RenewalEntry>;
    } | {
        __kind__: "err";
        err: Error_;
    }>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    updateDsc(identifier: string, panNumber: string, aadhaarNumber: string, email: string, phone: string, validFrom: Time, validTo: Time, panAttachment: string | null, aadhaarAttachment: string | null): Promise<Error_ | null>;
}
