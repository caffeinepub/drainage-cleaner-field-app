import { Toaster } from "@/components/ui/sonner";
import { useState } from "react";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import GuestFormPage, { InvalidInvitePage } from "./pages/GuestFormPage";
import InspectionPage from "./pages/InspectionPage";
import LoginPage from "./pages/LoginPage";
import SplashPage from "./pages/SplashPage";
import SubmitPage from "./pages/SubmitPage";

export type AppPage = "splash" | "login" | "inspect" | "submit" | "admin";

export interface CapturedPhoto {
  file: File;
  url: string;
  blocked: boolean;
}

export interface AppState {
  photos: CapturedPhoto[];
  videos: string[];
  location: { lat: number; lng: number } | null;
  alarmTriggered: boolean;
  cameraQuality: "low" | "medium" | "high";
  notifications: boolean;
  submitted: boolean;
}

function getInviteCode(): string | null {
  const params = new URLSearchParams(window.location.search);
  return params.get("code");
}

export default function App() {
  const inviteCode = getInviteCode();
  const [page, setPage] = useState<AppPage>("splash");
  const [appState, setAppState] = useState<AppState>({
    photos: [],
    videos: [],
    location: null,
    alarmTriggered: false,
    cameraQuality: "high",
    notifications: true,
    submitted: false,
  });

  // Guest form: if URL has ?code= skip app entirely
  if (inviteCode !== null) {
    return (
      <div className="min-h-screen bg-background flex justify-center">
        <div className="w-full max-w-[480px] relative">
          {inviteCode ? (
            <GuestFormPage inviteCode={inviteCode} />
          ) : (
            <InvalidInvitePage />
          )}
        </div>
        <Toaster richColors position="top-center" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex justify-center">
      <div className="w-full max-w-[480px] relative">
        {page === "splash" && (
          <SplashPage onComplete={() => setPage("login")} />
        )}
        {page === "login" && <LoginPage onSuccess={() => setPage("inspect")} />}
        {page === "inspect" && (
          <InspectionPage
            appState={appState}
            setAppState={setAppState}
            onNext={() => setPage("submit")}
          />
        )}
        {page === "submit" && (
          <SubmitPage
            appState={appState}
            setAppState={setAppState}
            onLogout={() => {
              setAppState({
                photos: [],
                videos: [],
                location: null,
                alarmTriggered: false,
                cameraQuality: "high",
                notifications: true,
                submitted: false,
              });
              setPage("login");
            }}
            onBack={() => setPage("inspect")}
            onAdminPanel={() => setPage("admin")}
          />
        )}
        {page === "admin" && (
          <AdminDashboardPage onBack={() => setPage("submit")} />
        )}
      </div>
      <Toaster richColors position="top-center" />
    </div>
  );
}
