import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircle, CheckCircle2, Loader2, MapPin, Send } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useActor } from "../hooks/useActor";

interface GuestFormPageProps {
  inviteCode: string;
}

export default function GuestFormPage({ inviteCode }: GuestFormPageProps) {
  const { actor } = useActor();
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [remarks, setRemarks] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setLocating(true);
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        setLocating(false);
      },
      () => setLocating(false),
    );
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter your name.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = JSON.stringify({ name, mobile, remarks, lat, lng });
      const reportId = `guest_${inviteCode}_${Date.now()}`;
      if (actor) {
        await actor.createInspectionReport(reportId, {
          location: { latitude: lat ?? 0, longitude: lng ?? 0 },
          remarks: payload,
          images: [],
        });
      }
      setSubmitted(true);
    } catch (e) {
      console.error(e);
      toast.error("Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center bg-background px-6 gap-6"
        data-ocid="guest.success_state"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 15 }}
          className="w-24 h-24 rounded-full bg-emerald-900/40 border-2 border-emerald-500 flex items-center justify-center"
        >
          <CheckCircle2 className="w-12 h-12 text-emerald-400" />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-center"
        >
          <h2 className="text-2xl font-bold text-foreground">
            Form Submitted!
          </h2>
          <p className="text-muted-foreground mt-2">
            Thank you. Your information has been recorded.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-30 px-4 py-4 bg-card/80 backdrop-blur-sm border-b border-border flex items-center gap-3">
        <img
          src="/assets/generated/drain-logo-transparent.dim_400x400.png"
          alt="DrainClear"
          className="w-7 h-7"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
        <div>
          <h1 className="text-sm font-bold text-foreground">DrainClear</h1>
          <p className="text-xs text-muted-foreground">Inspection Form</p>
        </div>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-1 px-5 py-6"
      >
        <div className="mb-6">
          <h2 className="text-xl font-bold text-foreground">
            Submit Your Details
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Fill in the form below to complete your submission.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <Label className="text-sm font-semibold text-foreground mb-2 block">
              Full Name *
            </Label>
            <Input
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-secondary/60 border-border focus:border-primary text-foreground placeholder:text-muted-foreground rounded-xl h-12"
              data-ocid="guest.input"
            />
          </div>

          <div>
            <Label className="text-sm font-semibold text-foreground mb-2 block">
              Mobile Number
            </Label>
            <Input
              placeholder="+1 234 567 8901"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              type="tel"
              className="bg-secondary/60 border-border focus:border-primary text-foreground placeholder:text-muted-foreground rounded-xl h-12"
              data-ocid="guest.input"
            />
          </div>

          <div>
            <Label className="text-sm font-semibold text-foreground mb-2 block">
              Location
              {locating && (
                <Loader2 className="inline w-3 h-3 ml-1 animate-spin" />
              )}
            </Label>
            <div className="flex items-center gap-2 bg-secondary/60 border border-border rounded-xl px-4 h-12">
              <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
              {lat !== null && lng !== null ? (
                <span className="text-sm text-foreground font-mono">
                  {lat.toFixed(5)}, {lng.toFixed(5)}
                </span>
              ) : (
                <span className="text-sm text-muted-foreground">
                  {locating ? "Detecting location..." : "Location unavailable"}
                </span>
              )}
            </div>
          </div>

          <div>
            <Label className="text-sm font-semibold text-foreground mb-2 block">
              Remarks
            </Label>
            <Textarea
              placeholder="Any observations or notes..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="bg-secondary/60 border-border focus:border-primary text-foreground placeholder:text-muted-foreground min-h-[100px] rounded-xl"
              data-ocid="guest.textarea"
            />
          </div>

          <Button
            type="submit"
            className="w-full bg-primary text-primary-foreground font-bold h-14 rounded-xl text-base shadow-glow"
            disabled={submitting}
            data-ocid="guest.submit_button"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Submitting...
              </>
            ) : (
              <>
                <Send className="w-5 h-5 mr-2" /> Submit Form
              </>
            )}
          </Button>
        </form>
      </motion.div>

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

export function InvalidInvitePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-6 gap-4">
      <AlertCircle className="w-14 h-14 text-destructive" />
      <h2 className="text-xl font-bold text-foreground">Invalid Invite Link</h2>
      <p className="text-sm text-muted-foreground text-center">
        This invite link is missing or invalid. Please request a valid link from
        the admin.
      </p>
    </div>
  );
}
