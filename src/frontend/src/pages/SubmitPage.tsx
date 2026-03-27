import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronLeft,
  Image,
  Info,
  Loader2,
  LogOut,
  MapPin,
  Send,
  Settings,
  Shield,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import type { AppState } from "../App";
import { ExternalBlob } from "../backend";
import { useActor } from "../hooks/useActor";

interface SubmitPageProps {
  appState: AppState;
  setAppState: React.Dispatch<React.SetStateAction<AppState>>;
  onLogout: () => void;
  onBack: () => void;
  onAdminPanel?: () => void;
}

export default function SubmitPage({
  appState,
  setAppState,
  onLogout,
  onBack,
  onAdminPanel,
}: SubmitPageProps) {
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [savingQuality, setSavingQuality] = useState(false);
  const { actor } = useActor();

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (actor) {
        const reportId = `report_${Date.now()}`;
        const images: ExternalBlob[] = await Promise.all(
          appState.photos.map(async (photo) => {
            const buf = await photo.file.arrayBuffer();
            return ExternalBlob.fromBytes(new Uint8Array(buf));
          }),
        );
        await actor.createInspectionReport(reportId, {
          location: appState.location
            ? {
                latitude: appState.location.lat,
                longitude: appState.location.lng,
              }
            : { latitude: 0, longitude: 0 },
          remarks,
          images,
        });
      }
      setSubmitted(true);
      setAppState((prev) => ({ ...prev, submitted: true }));
      toast.success("Inspection submitted successfully!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQualityChange = async (quality: "low" | "medium" | "high") => {
    setAppState((prev) => ({ ...prev, cameraQuality: quality }));
    setSavingQuality(true);
    try {
      if (actor) await actor.updateCameraQualitySetting(quality);
    } catch (e) {
      console.error(e);
    } finally {
      setSavingQuality(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-30 flex items-center gap-3 px-4 py-3 bg-card/80 backdrop-blur-sm border-b border-border">
        <button
          type="button"
          onClick={onBack}
          className="text-muted-foreground hover:text-foreground transition-colors"
          data-ocid="submit.secondary_button"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <img
          src="/assets/generated/drain-logo-transparent.dim_400x400.png"
          alt=""
          className="w-7 h-7"
        />
        <div className="flex-1">
          <h1 className="text-sm font-bold text-foreground">
            Submit & Settings
          </h1>
          <p className="text-xs text-muted-foreground">
            Review and finalize inspection
          </p>
        </div>
        {onAdminPanel && (
          <button
            type="button"
            onClick={onAdminPanel}
            className="flex items-center gap-1.5 text-xs font-bold text-primary bg-primary/10 border border-primary/30 rounded-lg px-3 py-1.5 hover:bg-primary/20 transition-colors"
            data-ocid="submit.primary_button"
          >
            <Shield className="w-3.5 h-3.5" /> Admin
          </button>
        )}
      </header>

      <div className="flex-1 px-4 py-5">
        <Tabs defaultValue="submit" className="w-full">
          <TabsList className="w-full bg-secondary/60 border border-border mb-6 rounded-xl">
            <TabsTrigger
              value="submit"
              className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-bold rounded-lg"
              data-ocid="submit.tab"
            >
              <Send className="w-4 h-4 mr-2" /> Submit
            </TabsTrigger>
            <TabsTrigger
              value="settings"
              className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-bold rounded-lg"
              data-ocid="submit.tab"
            >
              <Settings className="w-4 h-4 mr-2" /> Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="submit">
            <AnimatePresence mode="wait">
              {!submitted ? (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-5"
                >
                  <div className="bg-card rounded-xl border border-border p-4">
                    <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-3">
                      Inspection Summary
                    </h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm text-foreground">
                          <Image className="w-4 h-4 text-primary" />
                          Photos Taken
                        </div>
                        <Badge className="bg-primary/20 text-primary border-primary/30 font-bold">
                          {appState.photos.length}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm text-foreground">
                          <MapPin className="w-4 h-4 text-primary" />
                          Location Captured
                        </div>
                        <Badge
                          className={`font-bold ${
                            appState.location
                              ? "bg-emerald-900/40 text-emerald-300 border-emerald-800"
                              : "bg-muted text-muted-foreground border-border"
                          }`}
                        >
                          {appState.location ? "Yes" : "No"}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm text-foreground">
                          <AlertTriangle className="w-4 h-4 text-destructive" />
                          Alarm Triggered
                        </div>
                        <Badge
                          className={`font-bold ${
                            appState.alarmTriggered
                              ? "bg-destructive/30 text-destructive-foreground border-destructive/50"
                              : "bg-emerald-900/40 text-emerald-300 border-emerald-800"
                          }`}
                        >
                          {appState.alarmTriggered ? "⚠️ Yes" : "✅ No"}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {appState.photos.filter((p) => p.blocked).length > 0 && (
                    <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-3 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-destructive-foreground">
                        {appState.photos.filter((p) => p.blocked).length}{" "}
                        drainage inspection(s) indicate potential blockage.
                        Immediate action may be required.
                      </p>
                    </div>
                  )}

                  <div>
                    <Label className="text-sm font-semibold text-foreground mb-2 block">
                      Field Remarks
                    </Label>
                    <Textarea
                      placeholder="Add your remarks here... (observations, findings, recommended actions)"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      className="bg-secondary/60 border-border focus:border-primary text-foreground placeholder:text-muted-foreground min-h-[120px] rounded-xl"
                      data-ocid="submit.textarea"
                    />
                  </div>

                  {appState.photos.length > 0 && (
                    <div>
                      <Label className="text-sm font-semibold text-foreground mb-2 block">
                        Evidence ({appState.photos.length})
                      </Label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {appState.photos.map((photo, idx) => (
                          <div
                            key={photo.url}
                            className="aspect-square rounded-lg overflow-hidden border border-border"
                            data-ocid={`submit.item.${idx + 1}`}
                          >
                            <img
                              src={photo.url}
                              alt={
                                photo.blocked ? "Blocked drain" : "Clear drain"
                              }
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <Button
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold h-14 rounded-xl text-lg shadow-glow"
                    onClick={handleSubmit}
                    disabled={submitting}
                    data-ocid="submit.submit_button"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 w-5 h-5 animate-spin" />{" "}
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5 mr-2" /> SUBMIT INSPECTION
                      </>
                    )}
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center justify-center gap-6 py-16"
                  data-ocid="submit.success_state"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                    className="w-24 h-24 rounded-full bg-emerald-900/40 border-2 border-emerald-500 flex items-center justify-center"
                  >
                    <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                  </motion.div>
                  <div className="text-center">
                    <h2 className="text-2xl font-bold text-foreground">
                      Submitted!
                    </h2>
                    <p className="text-muted-foreground mt-2">
                      Inspection report has been submitted successfully.
                    </p>
                  </div>
                  <div className="bg-card rounded-xl border border-border p-4 w-full">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Report ID</span>
                      <span className="font-mono text-primary text-xs">
                        RPT-{Date.now().toString().slice(-8)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-2">
                      <span className="text-muted-foreground">Evidence</span>
                      <span className="text-foreground font-bold">
                        {appState.photos.length} items
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-2">
                      <span className="text-muted-foreground">Timestamp</span>
                      <span className="text-foreground font-bold">
                        {new Date().toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    className="border-border text-foreground hover:bg-secondary"
                    onClick={onBack}
                    data-ocid="submit.secondary_button"
                  >
                    <Camera className="w-4 h-4 mr-2" /> New Inspection
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </TabsContent>

          <TabsContent value="settings">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              <div className="bg-card rounded-xl border border-border p-4">
                <div className="flex items-center gap-2 mb-4">
                  <Camera className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-bold text-foreground">
                    Camera Quality
                  </h3>
                  {savingQuality && (
                    <Loader2 className="w-3 h-3 text-muted-foreground animate-spin ml-auto" />
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(["low", "medium", "high"] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      className={`py-3 rounded-lg text-sm font-bold border transition-all ${
                        appState.cameraQuality === q
                          ? "bg-primary text-primary-foreground border-primary shadow-glow"
                          : "bg-secondary/60 text-muted-foreground border-border hover:border-primary/50"
                      }`}
                      onClick={() => handleQualityChange(q)}
                      data-ocid="submit.toggle"
                    >
                      {q.charAt(0).toUpperCase() + q.slice(1)}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {appState.cameraQuality === "low" &&
                    "640×480 — Saves data, faster upload"}
                  {appState.cameraQuality === "medium" &&
                    "1280×720 — Balanced quality"}
                  {appState.cameraQuality === "high" &&
                    "1920×1080 — Best quality, larger files"}
                </p>
              </div>

              <div className="bg-card rounded-xl border border-border p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                      <AlertTriangle className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        Alarm Notifications
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Sound alert on blockage detection
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={appState.notifications}
                    onCheckedChange={(v) =>
                      setAppState((prev) => ({ ...prev, notifications: v }))
                    }
                    data-ocid="submit.switch"
                  />
                </div>
              </div>

              <div className="bg-card rounded-xl border border-border p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Info className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-bold text-foreground">
                    Session Info
                  </h3>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Captures</span>
                    <span className="text-foreground font-bold">
                      {appState.photos.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Videos</span>
                    <span className="text-foreground font-bold">
                      {appState.videos.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Location</span>
                    <span className="text-foreground font-bold">
                      {appState.location ? "Captured" : "Not captured"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Blockages</span>
                    <span
                      className={`font-bold ${appState.alarmTriggered ? "text-destructive" : "text-emerald-400"}`}
                    >
                      {appState.alarmTriggered ? "⚠️ Yes" : "✅ No"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-card rounded-xl border border-border p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Info className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-bold text-foreground">About</h3>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">App</span>
                    <span className="text-foreground font-bold">
                      DrainClear
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Version</span>
                    <span className="text-foreground font-mono">v2.0.0</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Platform</span>
                    <span className="text-foreground">Internet Computer</span>
                  </div>
                </div>
              </div>

              <Button
                variant="outline"
                className="w-full border-destructive/50 text-destructive hover:bg-destructive/10 font-bold h-12 rounded-xl"
                onClick={onLogout}
                data-ocid="submit.delete_button"
              >
                <LogOut className="w-4 h-4 mr-2" /> Clear Session & Logout
              </Button>
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>

      <div className="py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()}.{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-primary transition-colors"
        >
          Built with ♥ using caffeine.ai
        </a>
      </div>
    </div>
  );
}
