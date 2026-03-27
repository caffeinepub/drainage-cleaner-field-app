import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Runtime "mo:core/Runtime";
import Array "mo:core/Array";
import Iter "mo:core/Iter";
import Order "mo:core/Order";
import Int "mo:core/Int";
import Time "mo:core/Time";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";
import MixinStorage "blob-storage/Mixin";
import Storage "blob-storage/Storage";

actor {
  include MixinStorage();
  // Inspection Report Management
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  type Location = {
    latitude : Float;
    longitude : Float;
  };

  type InspectionReport = {
    location : Location;
    remarks : Text;
    timestamp : Time.Time;
    user : Principal;
    images : [Storage.ExternalBlob];
  };

  // Derived type without images for queries
  type InspectionReportSummary = {
    location : Location;
    remarks : Text;
    timestamp : Time.Time;
    user : Principal;
  };

  module InspectionReport {
    public func compare(report1 : InspectionReport, report2 : InspectionReport) : Order.Order {
      Int.compare(report1.timestamp, report2.timestamp);
    };
  };

  type CameraQualitySetting = {
    quality : Text; // "low", "medium", "high"
  };

  // Store reports by unique id
  let reports = Map.empty<Text, InspectionReport>();

  // Store user camera quality settings
  let cameraSettings = Map.empty<Principal, CameraQualitySetting>();

  func getReportInternal(reportId : Text) : InspectionReport {
    switch (reports.get(reportId)) {
      case (null) { Runtime.trap("Report not found") };
      case (?report) { report };
    };
  };

  public type CreateReportRequest = {
    location : Location;
    remarks : Text;
    images : [Storage.ExternalBlob];
  };

  func toSummary(report : InspectionReport) : InspectionReportSummary {
    {
      location = report.location;
      remarks = report.remarks;
      timestamp = report.timestamp;
      user = report.user;
    };
  };

  // First-time admin claim — no secret needed, works only once
  public shared ({ caller }) func claimFirstAdmin() : async () {
    if (caller.isAnonymous()) {
      Runtime.trap("Cannot claim admin anonymously");
    };
    if (accessControlState.adminAssigned) {
      Runtime.trap("Admin already assigned");
    };
    accessControlState.userRoles.add(caller, #admin);
    accessControlState.adminAssigned := true;
  };

  public shared ({ caller }) func createInspectionReport(reportId : Text, request : CreateReportRequest) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can create reports");
    };

    let report : InspectionReport = {
      location = request.location;
      remarks = request.remarks;
      timestamp = Time.now();
      user = caller;
      images = request.images;
    };
    reports.add(reportId, report);
  };

  public query ({ caller }) func getInspectionReport(reportId : Text) : async InspectionReportSummary {
    let report = getReportInternal(reportId);
    if (caller != report.user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only the report owner or an admin can view this report");
    };
    toSummary(report);
  };

  public query ({ caller }) func getReportImages(reportId : Text) : async [Storage.ExternalBlob] {
    let report = getReportInternal(reportId);
    if (caller != report.user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only the report owner or an admin can view this report");
    };
    report.images;
  };

  public shared ({ caller }) func updateCameraQualitySetting(quality : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can update camera settings");
    };
    let validQualities = ["low", "medium", "high"];
    if (not validQualities.find(func(q) { Text.equal(q, quality) }).isSome()) {
      Runtime.trap("Invalid quality setting");
    };
    let setting : CameraQualitySetting = {
      quality;
    };
    cameraSettings.add(caller, setting);
  };

  public query ({ caller }) func getCameraQualitySetting() : async Text {
    switch (cameraSettings.get(caller)) {
      case (null) { "medium" };
      case (?setting) { setting.quality };
    };
  };

  public query ({ caller }) func getAllReports() : async [InspectionReportSummary] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can fetch all reports");
    };
    reports.values().toArray().sort().map(func(r) { toSummary(r) });
  };

  public query ({ caller }) func queryReportsByLocation(minLatitude : Float, maxLatitude : Float, minLongitude : Float, maxLongitude : Float) : async [InspectionReportSummary] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can query reports by location");
    };
    reports.values().map(func(r) { r }).toArray().filter(func(report) { report.location.latitude >= minLatitude and report.location.latitude <= maxLatitude and report.location.longitude >= minLongitude and report.location.longitude <= maxLongitude }).map(func(r) { toSummary(r) });
  };

  public query ({ caller }) func getUserReports(user : Principal) : async [InspectionReportSummary] {
    if (not AccessControl.isAdmin(accessControlState, caller) and caller != user) {
      Runtime.trap("Unauthorized: Only the report owner or an admin can view this user's reports");
    };
    reports.values().map(func(r) { r }).toArray().filter(func(report) { report.user == user }).map(func(r) { toSummary(r) });
  };

  public shared ({ caller }) func deleteReport(reportId : Text) : async () {
    let report = getReportInternal(reportId);
    if (not AccessControl.isAdmin(accessControlState, caller) and caller != report.user) {
      Runtime.trap("Unauthorized: Only the report owner or an admin can delete this report");
    };
    reports.remove(reportId);
  };

  public query ({ caller }) func getLatestReports(maxCount : Nat) : async [InspectionReportSummary] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can fetch latest reports");
    };
    let sortedReports = reports.values().toArray().sort();
    let limitedReports = sortedReports.sliceToArray(0, if (maxCount < sortedReports.size()) { maxCount } else {
      sortedReports.size();
    });
    limitedReports.map(func(r) { toSummary(r) });
  };

  public shared ({ caller }) func updateReport(reportId : Text, location : Location, remarks : Text, images : [Storage.ExternalBlob]) : async () {
    let existingReport = getReportInternal(reportId);
    if (caller != existingReport.user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only the report owner or an admin can update this report");
    };
    let newReport : InspectionReport = {
      location;
      remarks;
      timestamp = Time.now();
      user = existingReport.user;
      images;
    };
    reports.add(reportId, newReport);
  };
};
