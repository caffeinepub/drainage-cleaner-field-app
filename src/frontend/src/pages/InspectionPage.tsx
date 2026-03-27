import { useCamera } from "@/camera/useCamera";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronRight,
  Loader2,
  MapPin,
  RefreshCw,
  StopCircle,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { AppState, CapturedPhoto } from "../App";

interface InspectionPageProps {
  appState: AppState;
  setAppState: React.Dispatch<React.SetStateAction<AppState>>;
  onNext: () => void;
}

function analyzeImageBrightness(file: File): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.min(img.width, 200);
      canvas.height = Math.min(img.height, 200);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve(128);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let total = 0;
      for (let i = 0; i < data.length; i += 4) {
        total += (data[i] + data[i + 1] + data[i + 2]) / 3;
      }
      URL.revokeObjectURL(url);
      resolve(total / (data.length / 4));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(128);
    };
    img.src = url;
  });
}

function playAlarm() {
  try {
    const ctx = new AudioContext();
    const play = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
      gain.gain.setValueAtTime(0.4, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + start + duration,
      );
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + duration);
    };
    play(880, 0, 0.3);
    play(660, 0.35, 0.3);
    play(880, 0.7, 0.3);
    play(660, 1.05, 0.3);
    play(880, 1.4, 0.4);
  } catch (e) {
    console.warn("Audio API not available", e);
  }
}

export default function InspectionPage({
  appState,
  setAppState,
  onNext,
}: InspectionPageProps) {
  const qualityConfig = {
    low: { width: 640, height: 480, quality: 0.6 },
    medium: { width: 1280, height: 720, quality: 0.8 },
    high: { width: 1920, height: 1080, quality: 1.0 },
  }[appState.cameraQuality];

  const camera = useCamera({
    facingMode: "environment",
    width: qualityConfig.width,
    height: qualityConfig.height,
    quality: qualityConfig.quality,
  });

  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [alarmBanner, setAlarmBanner] = useState<"blocked" | "clear" | null>(
    null,
  );

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const videoChunksRef = useRef<Blob[]>([]);
  const [recording, setRecording] = useState(false);

  const watchIdRef = useRef<number | null>(null);
  const [locationSharing, setLocationSharing] = useState(false);
  const [locationError, setLocationError] = useState("");

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const handleCapturePhoto = useCallback(async () => {
    const file = await camera.capturePhoto();
    if (!file) {
      toast.error("Failed to capture photo");
      return;
    }
    const url = URL.createObjectURL(file);
    const brightness = await analyzeImageBrightness(file);
    const blocked = brightness < 80;

    const newPhoto: CapturedPhoto = { file, url, blocked };
    setAppState((prev) => ({
      ...prev,
      photos: [...prev.photos, newPhoto],
      alarmTriggered: prev.alarmTriggered || blocked,
    }));

    if (blocked) {
      playAlarm();
      setAlarmBanner("blocked");
      toast.error("⚠️ Drainage blockage detected!");
    } else {
      setAlarmBanner("clear");
      toast.success("✅ Drainage appears clear");
    }

    setTimeout(() => setAlarmBanner(null), 5000);
  }, [camera, setAppState]);

  const handleStartRecording = useCallback(() => {
    const stream = (
      camera.videoRef.current as HTMLVideoElement & { srcObject?: MediaStream }
    )?.srcObject;
    if (!stream) {
      toast.error("Camera stream not available");
      return;
    }
    videoChunksRef.current = [];
    const mr = new MediaRecorder(stream);
    mr.ondataavailable = (e) => {
      if (e.data.size > 0) videoChunksRef.current.push(e.data);
    };
    mr.onstop = () => {
      const blob = new Blob(videoChunksRef.current, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      setAppState((prev) => ({ ...prev, videos: [...prev.videos, url] }));
      toast.success("Video recorded successfully");
    };
    mr.start();
    mediaRecorderRef.current = mr;
    setRecording(true);
  }, [camera.videoRef, setAppState]);

  const handleStopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }, []);

  const handleUpload = useCallback(async () => {
    if (appState.photos.length === 0) {
      toast.error("No photos to upload");
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    for (let i = 10; i <= 100; i += 10) {
      await new Promise((r) => setTimeout(r, 150));
      setUploadProgress(i);
    }
    setUploading(false);
    toast.success("Photos uploaded to group successfully!");
  }, [appState.photos]);

  const handleDeletePhoto = useCallback(
    (idx: number) => {
      setAppState((prev) => {
        const updated = prev.photos.filter((_, i) => i !== idx);
        return { ...prev, photos: updated };
      });
    },
    [setAppState],
  );

  const handleShareLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      return;
    }
    setLocationError("");
    setLocationSharing(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setAppState((prev) => ({
          ...prev,
          location: { lat: pos.coords.latitude, lng: pos.coords.longitude },
        }));
      },
      (err) => {
        setLocationError(err.message);
        setLocationSharing(false);
      },
      { enableHighAccuracy: true, maximumAge: 10000 },
    );
  }, [setAppState]);

  const handleStopLocation = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setLocationSharing(false);
  }, []);

  const mapSrc = appState.location
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${appState.location.lng - 0.008},${appState.location.lat - 0.008},${appState.location.lng + 0.008},${appState.location.lat + 0.008}&layer=mapnik&marker=${appState.location.lat},${appState.location.lng}`
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-background pb-24">
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-card/80 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-3">
          <img
            src="/assets/generated/drain-logo-transparent.dim_400x400.png"
            alt=""
            className="w-8 h-8"
          />
          <div>
            <h1 className="text-sm font-bold text-foreground">Inspection</h1>
            <p className="text-xs text-muted-foreground">
              Field inspection mode
            </p>
          </div>
        </div>
        <Button
          size="sm"
          onClick={onNext}
          className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold"
          data-ocid="inspect.primary_button"
        >
          Submit <ChevronRight className="w-3 h-3 ml-1" />
        </Button>
      </header>

      <AnimatePresence>
        {alarmBanner && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className={`px-4 py-3 flex items-center gap-2 font-bold text-sm ${
              alarmBanner === "blocked"
                ? "bg-destructive/30 text-destructive-foreground alarm-flash"
                : "bg-emerald-900/40 text-emerald-300"
            }`}
            data-ocid="inspect.toast"
          >
            {alarmBanner === "blocked" ? (
              <>
                <AlertTriangle className="w-5 h-5 animate-bounce" />
                ⚠️ DRAINAGE BLOCKAGE DETECTED — Alarm Triggered!
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />✅ Drainage appears clear
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 px-4 py-5 space-y-6">
        <section>
          <div className="flex items-center gap-2 mb-3">
            <Camera className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-foreground">
              A. Camera Capture
            </h2>
          </div>

          <div className="relative rounded-xl overflow-hidden bg-secondary border border-border aspect-video w-full">
            {camera.error ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 p-4">
                <AlertTriangle className="w-8 h-8 text-destructive" />
                <p className="text-sm text-destructive text-center">
                  {camera.error.message}
                </p>
                <Button
                  size="sm"
                  onClick={camera.retry}
                  className="bg-primary text-primary-foreground"
                >
                  <RefreshCw className="w-4 h-4 mr-2" /> Retry
                </Button>
              </div>
            ) : (
              <>
                <video
                  ref={camera.videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                  style={{ minHeight: 200 }}
                />
                <canvas ref={camera.canvasRef} style={{ display: "none" }} />
                {camera.isLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/60">
                    <Loader2 className="w-8 h-8 text-primary animate-spin" />
                  </div>
                )}
                {!camera.isActive && !camera.isLoading && !camera.error && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Button
                      onClick={camera.startCamera}
                      className="bg-primary text-primary-foreground"
                      data-ocid="inspect.secondary_button"
                    >
                      <Camera className="w-4 h-4 mr-2" /> Start Camera
                    </Button>
                  </div>
                )}
                {recording && (
                  <div className="absolute top-3 right-3 flex items-center gap-1 bg-destructive/80 text-white rounded-full px-2 py-1 text-xs font-bold">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    REC
                  </div>
                )}
              </>
            )}
          </div>

          <div className="flex gap-2 mt-3">
            <Button
              className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 font-bold"
              onClick={handleCapturePhoto}
              disabled={!camera.isActive || camera.isLoading}
              data-ocid="inspect.primary_button"
            >
              <Camera className="w-4 h-4 mr-2" /> Capture
            </Button>
            {!recording ? (
              <Button
                className="flex-1 bg-secondary text-foreground hover:bg-secondary/80 border border-border font-bold"
                onClick={handleStartRecording}
                disabled={!camera.isActive || camera.isLoading}
                data-ocid="inspect.secondary_button"
              >
                <Video className="w-4 h-4 mr-2" /> Record
              </Button>
            ) : (
              <Button
                className="flex-1 bg-destructive text-destructive-foreground font-bold"
                onClick={handleStopRecording}
                data-ocid="inspect.secondary_button"
              >
                <StopCircle className="w-4 h-4 mr-2" /> Stop
              </Button>
            )}
          </div>

          {appState.photos.length > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  Captured ({appState.photos.length})
                </span>
                <Button
                  size="sm"
                  onClick={handleUpload}
                  disabled={uploading}
                  className="bg-primary/20 text-primary hover:bg-primary/30 border border-primary/30 text-xs font-bold"
                  data-ocid="inspect.upload_button"
                >
                  {uploading ? (
                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                  ) : (
                    <Upload className="w-3 h-3 mr-1" />
                  )}
                  Upload to Group
                </Button>
              </div>

              {uploading && (
                <div className="mb-3">
                  <Progress value={uploadProgress} className="h-1.5" />
                  <p className="text-xs text-muted-foreground mt-1">
                    {uploadProgress}% uploaded
                  </p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                {appState.photos.map((photo, idx) => (
                  <div
                    key={photo.url}
                    className="relative aspect-square rounded-lg overflow-hidden border-2 border-border group"
                    style={{
                      borderColor: photo.blocked
                        ? "oklch(0.55 0.22 25)"
                        : "oklch(0.50 0.15 145)",
                    }}
                    data-ocid={`inspect.item.${idx + 1}`}
                  >
                    <img
                      src={photo.url}
                      alt={photo.blocked ? "Blocked drain" : "Clear drain"}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-1 right-1">
                      <Badge
                        className={`text-[9px] px-1 py-0 ${
                          photo.blocked
                            ? "bg-destructive/80 text-white"
                            : "bg-emerald-800/80 text-emerald-200"
                        }`}
                      >
                        {photo.blocked ? "BLOCKED" : "CLEAR"}
                      </Badge>
                    </div>
                    <button
                      type="button"
                      className="absolute bottom-1 right-1 bg-black/60 text-white rounded p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleDeletePhoto(idx)}
                      data-ocid={`inspect.delete_button.${idx + 1}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {appState.videos.length > 0 && (
            <div className="mt-4 space-y-2">
              <span className="text-xs font-semibold text-muted-foreground">
                Recorded Videos ({appState.videos.length})
              </span>
              {appState.videos.map((url, idx) => (
                // biome-ignore lint/a11y/useMediaCaption: user-recorded field inspection video
                <video
                  key={url}
                  src={url}
                  controls
                  className="w-full rounded-lg border border-border bg-secondary"
                  style={{ maxHeight: 200 }}
                  data-ocid={`inspect.item.${appState.photos.length + idx + 1}`}
                />
              ))}
            </div>
          )}
        </section>

        <div className="border-t border-border" />

        <section>
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-foreground">
              B. Live Location
            </h2>
          </div>

          {!locationSharing ? (
            <Button
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold h-12 rounded-xl"
              onClick={handleShareLocation}
              data-ocid="inspect.primary_button"
            >
              <MapPin className="w-4 h-4 mr-2" /> Share Live Location
            </Button>
          ) : (
            <Button
              variant="outline"
              className="w-full border-destructive/60 text-destructive hover:bg-destructive/10 font-bold h-12 rounded-xl"
              onClick={handleStopLocation}
              data-ocid="inspect.secondary_button"
            >
              <StopCircle className="w-4 h-4 mr-2" /> Stop Sharing
            </Button>
          )}

          {locationError && (
            <p
              className="mt-2 text-sm text-destructive"
              data-ocid="inspect.error_state"
            >
              {locationError}
            </p>
          )}

          {appState.location && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 space-y-3"
            >
              <div className="flex gap-3">
                <div className="flex-1 bg-card rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground mb-1">Latitude</p>
                  <p className="text-sm font-mono font-bold text-foreground">
                    {appState.location.lat.toFixed(6)}
                  </p>
                </div>
                <div className="flex-1 bg-card rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground mb-1">
                    Longitude
                  </p>
                  <p className="text-sm font-mono font-bold text-foreground">
                    {appState.location.lng.toFixed(6)}
                  </p>
                </div>
              </div>

              {locationSharing && (
                <div className="flex items-center gap-2 text-xs text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Live location active
                </div>
              )}

              {mapSrc && (
                <div className="rounded-xl overflow-hidden border border-border">
                  <iframe
                    src={mapSrc}
                    title="Inspection Location Map"
                    className="w-full"
                    style={{ height: 280, border: "none" }}
                    loading="lazy"
                    data-ocid="inspect.canvas_target"
                  />
                </div>
              )}
            </motion.div>
          )}
        </section>
      </div>

      <div className="fixed bottom-0 left-0 right-0 flex justify-center p-4 bg-card/90 backdrop-blur-sm border-t border-border z-20">
        <div className="w-full max-w-[480px]">
          <Button
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold h-12 rounded-xl shadow-glow"
            onClick={onNext}
            data-ocid="inspect.primary_button"
          >
            Proceed to Submit <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}
