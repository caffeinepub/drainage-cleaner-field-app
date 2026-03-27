import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronDown, Loader2, Phone, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

interface LoginPageProps {
  onSuccess: () => void;
}

const COUNTRY_CODES = [
  { code: "+91", flag: "🇮🇳", name: "India" },
  { code: "+1", flag: "🇺🇸", name: "USA" },
  { code: "+44", flag: "🇬🇧", name: "UK" },
  { code: "+61", flag: "🇦🇺", name: "Australia" },
  { code: "+971", flag: "🇦🇪", name: "UAE" },
];

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export default function LoginPage({ onSuccess }: LoginPageProps) {
  const [countryCode, setCountryCode] = useState("+91");
  const [showCountryList, setShowCountryList] = useState(false);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");

  const generatedOtpRef = useRef(generatedOtp);
  useEffect(() => {
    generatedOtpRef.current = generatedOtp;
  }, [generatedOtp]);

  const handleSendOtp = async () => {
    if (phone.length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    setSending(true);
    setError("");
    await new Promise((r) => setTimeout(r, 1200));
    const code = generateOTP();
    generatedOtpRef.current = code;
    setGeneratedOtp(code);
    setSending(false);
    setStep("otp");
  };

  const runVerify = useCallback(
    async (codeToVerify: string) => {
      if (codeToVerify.length !== 6) {
        setError("Please enter the 6-digit OTP.");
        return;
      }
      setVerifying(true);
      setError("");
      await new Promise((r) => setTimeout(r, 800));
      if (codeToVerify === generatedOtpRef.current) {
        onSuccess();
      } else {
        setVerifying(false);
        setError("Invalid OTP. Please try again.");
      }
    },
    [onSuccess],
  );

  // Auto-submit when OTP reaches exactly 6 digits
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional - only trigger on otp change
  useEffect(() => {
    if (otp.length === 6 && step === "otp" && !verifying) {
      runVerify(otp);
    }
  }, [otp]);

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    setOtp(pasted);
  };

  const handleUseDemoOtp = () => {
    setOtp(generatedOtp);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 blueprint-bg">
      {/* Logo */}
      <motion.div
        className="flex flex-col items-center mb-10"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <img
          src="/assets/generated/drain-logo-transparent.dim_400x400.png"
          alt="DrainClear"
          className="w-20 h-20 object-contain mb-3"
        />
        <h1 className="text-2xl font-bold text-foreground">DrainClear</h1>
        <p className="text-sm text-primary font-medium">
          Professional Drainage Inspection
        </p>
      </motion.div>

      {/* Card */}
      <motion.div
        className="w-full max-w-sm bg-card rounded-2xl border border-border p-6 shadow-[0_8px_40px_oklch(0_0_0_/_40%)]"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        data-ocid="login.card"
      >
        {step === "phone" ? (
          <>
            <div className="flex items-center gap-2 mb-6">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <Phone className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Enter Mobile Number
                </h2>
                <p className="text-xs text-muted-foreground">
                  We'll send you a verification code
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label className="text-muted-foreground text-xs mb-1.5 block">
                  Mobile Number
                </Label>
                <div className="flex gap-2">
                  <div className="relative">
                    <button
                      type="button"
                      className="flex items-center gap-1 h-10 px-3 rounded-lg bg-secondary border border-border text-sm font-medium text-foreground hover:border-primary/50 transition-colors"
                      onClick={() => setShowCountryList(!showCountryList)}
                      data-ocid="login.select"
                    >
                      {COUNTRY_CODES.find((c) => c.code === countryCode)?.flag}{" "}
                      {countryCode}
                      <ChevronDown className="w-3 h-3 text-muted-foreground" />
                    </button>
                    {showCountryList && (
                      <div className="absolute top-12 left-0 z-50 w-44 bg-card border border-border rounded-lg shadow-xl overflow-hidden">
                        {COUNTRY_CODES.map((c) => (
                          <button
                            key={c.code}
                            type="button"
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-secondary transition-colors"
                            onClick={() => {
                              setCountryCode(c.code);
                              setShowCountryList(false);
                            }}
                          >
                            {c.flag} {c.name} ({c.code})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <Input
                    type="tel"
                    placeholder="Enter 10-digit number"
                    value={phone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    className="flex-1 bg-secondary/60 border-border focus:border-primary text-foreground placeholder:text-muted-foreground"
                    data-ocid="login.input"
                  />
                </div>
              </div>

              {error && (
                <p
                  className="text-destructive text-sm"
                  data-ocid="login.error_state"
                >
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sending || phone.length < 10}
                className="w-full bg-primary text-primary-foreground font-bold h-12 rounded-xl shadow-glow disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] transition-transform"
                style={{ touchAction: "manipulation" }}
                data-ocid="login.submit_button"
              >
                {sending ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Sending OTP...
                  </span>
                ) : (
                  "Send OTP"
                )}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-6">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Verify OTP
                </h2>
                <p className="text-xs text-muted-foreground">
                  Sent to {countryCode} {phone}
                </p>
              </div>
            </div>

            {/* Demo OTP display with tap-to-use */}
            <button
              type="button"
              onClick={handleUseDemoOtp}
              className="w-full mb-4 p-3 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-between active:bg-primary/20 transition-colors"
              style={{ touchAction: "manipulation" }}
            >
              <span className="text-xs text-muted-foreground">
                Demo OTP (tap to use):
              </span>
              <Badge className="bg-primary/20 text-primary border-primary/30 font-mono text-base tracking-widest">
                {generatedOtp}
              </Badge>
            </button>

            <div className="space-y-4">
              <div>
                <Label className="text-muted-foreground text-xs mb-1.5 block">
                  Enter 6-digit OTP
                </Label>
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder="000000"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  onPaste={handleOtpPaste}
                  className="bg-secondary/60 border-border focus:border-primary text-foreground text-center text-2xl font-mono tracking-[0.4em] placeholder:text-muted-foreground placeholder:text-base"
                  data-ocid="login.input"
                />
              </div>

              {error && (
                <p
                  className="text-destructive text-sm"
                  data-ocid="login.error_state"
                >
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={() => runVerify(otp)}
                disabled={verifying || otp.length < 6}
                className="w-full bg-primary text-primary-foreground font-bold h-12 rounded-xl shadow-glow disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] transition-transform"
                style={{ touchAction: "manipulation" }}
                data-ocid="login.confirm_button"
              >
                {verifying ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Verifying...
                  </span>
                ) : (
                  "Verify & Login"
                )}
              </button>

              <button
                type="button"
                className="w-full text-sm text-muted-foreground hover:text-primary transition-colors"
                onClick={() => {
                  setStep("phone");
                  setOtp("");
                  setError("");
                }}
                style={{ touchAction: "manipulation" }}
                data-ocid="login.secondary_button"
              >
                ← Change number
              </button>
            </div>
          </>
        )}
      </motion.div>

      <p className="mt-8 text-xs text-muted-foreground text-center">
        Secure login for authorized field personnel only
      </p>

      <div className="mt-auto pt-12 text-center text-xs text-muted-foreground">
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
