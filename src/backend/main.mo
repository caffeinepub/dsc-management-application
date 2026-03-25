import Time "mo:core/Time";
import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";

actor {

  public type UserProfile = {
    name : Text;
  };

  public type DscRecord = {
    identifier : Text;
    panNumber : Text;
    aadhaarNumber : Text;
    email : Text;
    phone : Text;
    validFrom : Time.Time;
    validTo : Time.Time;
    panAttachment : ?Text;
    aadhaarAttachment : ?Text;
  };

  public type OutwardEntry = {
    clientName : Text;
    outwardDate : Time.Time;
    handoverPerson : Text;
    receiverPerson : Text;
    purposeRemark : Text;
    email1 : Text;
    email2 : Text;
  };

  public type InwardEntry = {
    returnDate : Time.Time;
    returnPerson : Text;
    receiverPerson : Text;
    email1 : Text;
    email2 : Text;
  };

  public type RenewalEntry = {
    newExpiryDate : Time.Time;
    clientEmail : Text;
    remarks : Text;
  };

  public type Error = {
    #notFound : Text;
    #serverError : Text;
    #validationError : Text;
  };

  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // Shared stores — all users share the same data (no-login mode)
  let dscRecords = Map.empty<Text, DscRecord>();
  let outwardHistory = Map.empty<Text, List.List<OutwardEntry>>();
  let inwardHistory = Map.empty<Text, List.List<InwardEntry>>();
  let renewalHistory = Map.empty<Text, List.List<RenewalEntry>>();

  // Retained for upgrade compatibility — these were per-user stores in previous versions
  let userProfiles = Map.empty<Principal, UserProfile>();
  let userDscRecords = Map.empty<Principal, Map.Map<Text, DscRecord>>();
  let userOutwardHistory = Map.empty<Principal, Map.Map<Text, List.List<OutwardEntry>>>();
  let userInwardHistory = Map.empty<Principal, Map.Map<Text, List.List<InwardEntry>>>();
  let userRenewalHistory = Map.empty<Principal, Map.Map<Text, List.List<RenewalEntry>>>();

  // User profile stub for API compatibility
  public shared (msg) func saveCallerUserProfile(profile : UserProfile) : async () {
    ignore profile;
    ignore msg;
  };

  public shared query (msg) func getCallerUserProfile() : async ?UserProfile {
    ignore msg;
    null;
  };

  public shared (msg) func saveUserProfile(name : Text) : async () {
    ignore name;
    ignore msg;
  };

  public shared query (msg) func getUserProfile(user : Principal) : async ?UserProfile {
    ignore user;
    ignore msg;
    null;
  };

  // DSC CRUD — shared store
  public shared func createDsc(
    identifier : Text,
    panNumber : Text,
    aadhaarNumber : Text,
    email : Text,
    phone : Text,
    validFrom : Time.Time,
    validTo : Time.Time,
    panAttachment : ?Text,
    aadhaarAttachment : ?Text,
  ) : async () {
    let record : DscRecord = {
      identifier;
      panNumber;
      aadhaarNumber;
      email;
      phone;
      validFrom;
      validTo;
      panAttachment;
      aadhaarAttachment;
    };
    dscRecords.add(identifier, record);
    outwardHistory.add(identifier, List.empty<OutwardEntry>());
    inwardHistory.add(identifier, List.empty<InwardEntry>());
    renewalHistory.add(identifier, List.empty<RenewalEntry>());
  };

  public shared func updateDsc(
    identifier : Text,
    panNumber : Text,
    aadhaarNumber : Text,
    email : Text,
    phone : Text,
    validFrom : Time.Time,
    validTo : Time.Time,
    panAttachment : ?Text,
    aadhaarAttachment : ?Text,
  ) : async ?Error {
    switch (dscRecords.get(identifier)) {
      case (null) { ?#notFound("DSC record not found") };
      case (?_) {
        let record : DscRecord = {
          identifier;
          panNumber;
          aadhaarNumber;
          email;
          phone;
          validFrom;
          validTo;
          panAttachment;
          aadhaarAttachment;
        };
        dscRecords.add(identifier, record);
        null;
      };
    };
  };

  public shared func deleteDsc(identifier : Text) : async ?Error {
    switch (dscRecords.get(identifier)) {
      case (null) { ?#notFound("DSC record not found") };
      case (?_) {
        dscRecords.remove(identifier);
        null;
      };
    };
  };

  public query func getDsc(identifier : Text) : async { #ok : DscRecord; #err : Error } {
    switch (dscRecords.get(identifier)) {
      case (?record) { #ok(record) };
      case (null) { #err(#notFound("DSC record not found")) };
    };
  };

  public query func getAllDscRecords() : async [DscRecord] {
    dscRecords.values().toArray();
  };

  public query func getExpiringDscRecords() : async [DscRecord] {
    let currentTime = Time.now();
    let thirtyDaysInNanoseconds : Int = 30 * 86400 * 1_000_000_000;
    let upperLimit = currentTime + thirtyDaysInNanoseconds;
    dscRecords.values().toArray().filter(
      func(record : DscRecord) : Bool {
        record.validTo <= upperLimit and record.validTo >= currentTime
      }
    );
  };

  // Outward
  public shared func addOutwardEntry(identifier : Text, entry : OutwardEntry) : async ?Error {
    switch (outwardHistory.get(identifier)) {
      case (null) { ?#notFound("DSC record not found") };
      case (?entries) {
        entries.add(entry);
        null;
      };
    };
  };

  public query func getOutwardHistory(identifier : Text) : async { #ok : [OutwardEntry]; #err : Error } {
    switch (outwardHistory.get(identifier)) {
      case (?entries) { #ok(entries.toArray()) };
      case (null) { #err(#notFound("DSC record not found")) };
    };
  };

  // Inward
  public shared func addInwardEntry(identifier : Text, entry : InwardEntry) : async ?Error {
    switch (inwardHistory.get(identifier)) {
      case (null) { ?#notFound("DSC record not found") };
      case (?entries) {
        entries.add(entry);
        null;
      };
    };
  };

  public query func getInwardHistory(identifier : Text) : async { #ok : [InwardEntry]; #err : Error } {
    switch (inwardHistory.get(identifier)) {
      case (?entries) { #ok(entries.toArray()) };
      case (null) { #err(#notFound("DSC record not found")) };
    };
  };

  // Renewal
  public shared func addRenewalEntry(identifier : Text, entry : RenewalEntry) : async ?Error {
    switch (renewalHistory.get(identifier)) {
      case (null) { ?#notFound("DSC record not found") };
      case (?entries) {
        entries.add(entry);
        null;
      };
    };
  };

  public query func getRenewalHistory(identifier : Text) : async { #ok : [RenewalEntry]; #err : Error } {
    switch (renewalHistory.get(identifier)) {
      case (?entries) { #ok(entries.toArray()) };
      case (null) { #err(#notFound("DSC record not found")) };
    };
  };

  // Suppress unused variable warnings for retained upgrade-compatibility stores
  public query func _legacyStoreCheck() : async Bool {
    let _ = userProfiles;
    let _ = userDscRecords;
    let _ = userOutwardHistory;
    let _ = userInwardHistory;
    let _ = userRenewalHistory;
    true;
  };
};
