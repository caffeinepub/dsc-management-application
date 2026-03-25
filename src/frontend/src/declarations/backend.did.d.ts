/* eslint-disable */

// @ts-nocheck

import type { ActorMethod } from '@icp-sdk/core/agent';
import type { IDL } from '@icp-sdk/core/candid';

export interface DscRecord {
  'validFrom' : Time,
  'validTo' : Time,
  'email' : string,
  'panAttachment' : [] | [string],
  'panNumber' : string,
  'aadhaarNumber' : string,
  'phone' : string,
  'identifier' : string,
  'aadhaarAttachment' : [] | [string],
}
export type Error = { 'serverError' : string } |
  { 'validationError' : string } |
  { 'notFound' : string };
export interface InwardEntry {
  'receiverPerson' : string,
  'email1' : string,
  'email2' : string,
  'returnPerson' : string,
  'returnDate' : Time,
}
export interface OutwardEntry {
  'outwardDate' : Time,
  'receiverPerson' : string,
  'clientName' : string,
  'handoverPerson' : string,
  'email1' : string,
  'email2' : string,
  'purposeRemark' : string,
}
export interface RenewalEntry {
  'newExpiryDate' : Time,
  'clientEmail' : string,
  'remarks' : string,
}
export type Time = bigint;
export interface _SERVICE {
  'addInwardEntry' : ActorMethod<[string, InwardEntry], [] | [Error]>,
  'addOutwardEntry' : ActorMethod<[string, OutwardEntry], [] | [Error]>,
  'addRenewalEntry' : ActorMethod<[string, RenewalEntry], [] | [Error]>,
  'createDsc' : ActorMethod<
    [
      string,
      string,
      string,
      string,
      string,
      Time,
      Time,
      [] | [string],
      [] | [string],
    ],
    undefined
  >,
  'deleteDsc' : ActorMethod<[string], [] | [Error]>,
  'getAllDscRecords' : ActorMethod<[], Array<DscRecord>>,
  'getDsc' : ActorMethod<[string], { 'ok' : DscRecord } | { 'err' : Error }>,
  'getExpiringDscRecords' : ActorMethod<[], Array<DscRecord>>,
  'getInwardHistory' : ActorMethod<
    [string],
    { 'ok' : Array<InwardEntry> } |
      { 'err' : Error }
  >,
  'getOutwardHistory' : ActorMethod<
    [string],
    { 'ok' : Array<OutwardEntry> } |
      { 'err' : Error }
  >,
  'getRenewalHistory' : ActorMethod<
    [string],
    { 'ok' : Array<RenewalEntry> } |
      { 'err' : Error }
  >,
  'updateDsc' : ActorMethod<
    [
      string,
      string,
      string,
      string,
      string,
      Time,
      Time,
      [] | [string],
      [] | [string],
    ],
    [] | [Error]
  >,
}
export declare const idlService: IDL.ServiceClass;
export declare const idlInitArgs: IDL.Type[];
export declare const idlFactory: IDL.InterfaceFactory;
export declare const init: (args: { IDL: typeof IDL }) => IDL.Type[];
