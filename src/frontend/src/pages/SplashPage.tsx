import { CheckCircle, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

interface SplashPageProps {
  onComplete: () => void;
}

const STEPS = [
  "Initializing system...",
  "Loading inspection tools...",
  "Connecting to server...",
  "Ready!",
];

export default function SplashPage({ onComplete }: SplashPageProps) {
  const [visibleSteps, setVisibleSteps] = useState<number[]>([]);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [done, setDone] = useState(false);

  useEffect(() => {
    STEPS.forEach((_, i) => {
      setTimeout(
        () => {
          setVisibleSteps((prev) => [...prev, i]);
          setTimeout(() => {
            setCompletedSteps((prev) => [...prev, i]);
            if (i === STEPS.length - 1) {
              setDone(true);
              setTimeout(onComplete, 300);
            }
          }, 200);
        },
        i * 300 + 200,
      );
    });
  }, [onComplete]);

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden blueprint-bg">
      {/* Background pipe SVG art */}
      <svg
        className="absolute inset-0 w-full h-full opacity-10 pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <line
          x1="0"
          y1="30%"
          x2="35%"
          y2="30%"
          stroke="#EAB308"
          strokeWidth="2"
          strokeDasharray="8 6"
        />
        <line
          x1="35%"
          y1="30%"
          x2="35%"
          y2="70%"
          stroke="#EAB308"
          strokeWidth="2"
          strokeDasharray="8 6"
        />
        <line
          x1="65%"
          y1="70%"
          x2="100%"
          y2="70%"
          stroke="#EAB308"
          strokeWidth="2"
          strokeDasharray="8 6"
        />
        <line
          x1="65%"
          y1="30%"
          x2="65%"
          y2="70%"
          stroke="#EAB308"
          strokeWidth="2"
          strokeDasharray="8 6"
        />
        <line
          x1="65%"
          y1="30%"
          x2="100%"
          y2="30%"
          stroke="#EAB308"
          strokeWidth="2"
          strokeDasharray="8 6"
        />
        <circle
          cx="35%"
          cy="30%"
          r="6"
          fill="none"
          stroke="#EAB308"
          strokeWidth="2"
        />
        <circle
          cx="65%"
          cy="70%"
          r="6"
          fill="none"
          stroke="#EAB308"
          strokeWidth="2"
        />
        <line
          x1="10%"
          y1="85%"
          x2="10%"
          y2="100%"
          stroke="#EAB308"
          strokeWidth="3"
          strokeDasharray="6 4"
        />
        <line
          x1="90%"
          y1="0%"
          x2="90%"
          y2="15%"
          stroke="#EAB308"
          strokeWidth="3"
          strokeDasharray="6 4"
        />
      </svg>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-8 px-8">
        {/* Logo with pulsing ring */}
        <div className="relative flex items-center justify-center">
          <div
            className="absolute rounded-full border-2 border-primary/40 pulse-ring"
            style={{ width: 180, height: 180 }}
          />
          <div
            className="absolute rounded-full border border-primary/20 pulse-ring"
            style={{ width: 220, height: 220, animationDelay: "0.5s" }}
          />
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <img
              src="/assets/generated/drain-logo-transparent.dim_400x400.png"
              alt="DrainClear Logo"
              className="w-36 h-36 object-contain drop-shadow-[0_0_30px_oklch(0.85_0.20_85_/_50%)]"
            />
          </motion.div>
        </div>

        {/* Title */}
        <motion.div
          className="text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
        >
          <h1 className="text-5xl font-bold text-foreground tracking-tight">
            DrainClear
          </h1>
          <p className="mt-2 text-lg font-semibold text-primary">
            Professional Drainage Inspection
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Powered by smart detection technology
          </p>
        </motion.div>

        {/* Steps */}
        <div className="w-full max-w-xs space-y-3">
          <AnimatePresence>
            {visibleSteps.map((idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4 }}
                className="flex items-center gap-3 px-4 py-3 rounded-lg bg-card/60 border border-border"
              >
                <div className="flex-shrink-0">
                  {completedSteps.includes(idx) ? (
                    <CheckCircle className="w-5 h-5 text-primary" />
                  ) : (
                    <Loader2 className="w-5 h-5 text-muted-foreground animate-spin" />
                  )}
                </div>
                <span
                  className={`text-sm font-medium ${
                    completedSteps.includes(idx)
                      ? "text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {STEPS[idx]}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {done && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-primary font-bold text-lg"
          >
            ✓ System Ready
          </motion.div>
        )}
      </div>

      {/* Footer */}
      <div className="absolute bottom-6 text-center text-xs text-muted-foreground">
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
