import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export interface Location {
    latitude: number;
    longitude: number;
}
export interface InspectionReportSummary {
    user: Principal;
    timestamp: Time;
    location: Location;
    remarks: string;
}
export type Time = bigint;
export interface CreateReportRequest {
    location: Location;
    remarks: string;
    images: Array<ExternalBlob>;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    _initializeAccessControlWithSecret(secret: string): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    claimFirstAdmin(): Promise<void>;
    createInspectionReport(reportId: string, request: CreateReportRequest): Promise<void>;
    deleteReport(reportId: string): Promise<void>;
    getAllReports(): Promise<Array<InspectionReportSummary>>;
    getCallerUserRole(): Promise<UserRole>;
    getCameraQualitySetting(): Promise<string>;
    getInspectionReport(reportId: string): Promise<InspectionReportSummary>;
    getLatestReports(maxCount: bigint): Promise<Array<InspectionReportSummary>>;
    getReportImages(reportId: string): Promise<Array<ExternalBlob>>;
    getUserReports(user: Principal): Promise<Array<InspectionReportSummary>>;
    isCallerAdmin(): Promise<boolean>;
    queryReportsByLocation(minLatitude: number, maxLatitude: number, minLongitude: number, maxLongitude: number): Promise<Array<InspectionReportSummary>>;
    updateCameraQualitySetting(quality: string): Promise<void>;
    updateReport(reportId: string, location: Location, remarks: string, images: Array<ExternalBlob>): Promise<void>;
}
