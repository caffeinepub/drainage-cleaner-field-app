import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Bell,
  ChevronLeft,
  Copy,
  Download,
  Key,
  Link,
  Loader2,
  RefreshCw,
  Shield,
  Users,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useGetAllReports } from "../hooks/useQueries";

const LAST_SEEN_KEY = "drainclear_admin_last_seen_count";
const PIN_KEY = "drainclear_admin_pin";

interface AdminDashboardPageProps {
  onBack: () => void;
}

function generateCode() {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

function getStoredCodes(): string[] {
  try {
    return JSON.parse(localStorage.getItem("drainclear_invite_codes") ?? "[]");
  } catch {
    return [];
  }
}

function saveCode(code: string) {
  const codes = getStoredCodes();
  codes.push(code);
  localStorage.setItem("drainclear_invite_codes", JSON.stringify(codes));
}

function parseReportName(raw: string) {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed;
  } catch {
    /* empty */
  }
  return { name: raw, mobile: "—", remarks: "—", lat: null, lng: null };
}

type PinScreen = "enter" | "set" | "change";

export default function AdminDashboardPage({
  onBack,
}: AdminDashboardPageProps) {
  const storedPin = localStorage.getItem(PIN_KEY);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinScreen, setPinScreen] = useState<PinScreen>(
    storedPin ? "enter" : "set",
  );

  // PIN input state
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinError, setPinError] = useState("");

  // Dashboard state
  const {
    data: reports = [],
    isLoading: reportsLoading,
    refetch,
  } = useGetAllReports();

  const [inviteCodes, setInviteCodes] = useState<string[]>(getStoredCodes);
  const [newBadgeCount, setNewBadgeCount] = useState(0);
  const prevCountRef = useRef<number>(0);

  useEffect(() => {
    if (!isUnlocked) return;
    const lastSeen = Number.parseInt(
      localStorage.getItem(LAST_SEEN_KEY) ?? "0",
      10,
    );
    const current = reports.length;
    if (current > lastSeen) {
      setNewBadgeCount(current - lastSeen);
    }
  }, [reports.length, isUnlocked]);

  useEffect(() => {
    if (!isUnlocked) return;
    if (prevCountRef.current === 0) {
      prevCountRef.current = reports.length;
      return;
    }
    if (reports.length > prevCountRef.current) {
      const diff = reports.length - prevCountRef.current;
      toast.success(`${diff} new submission${diff > 1 ? "s" : ""} received!`, {
        icon: "🔔",
      });
      setNewBadgeCount((p) => p + diff);
    }
    prevCountRef.current = reports.length;
  }, [reports.length, isUnlocked]);

  function markAllSeen() {
    localStorage.setItem(LAST_SEEN_KEY, String(reports.length));
    setNewBadgeCount(0);
  }

  function handleUnlock() {
    const stored = localStorage.getItem(PIN_KEY);
    if (pin === stored) {
      setIsUnlocked(true);
      setPinError("");
      setPin("");
    } else {
      setPinError("Incorrect PIN. Please try again.");
    }
  }

  function handleSetPin() {
    if (pin.length !== 4) {
      setPinError("PIN must be exactly 4 digits.");
      return;
    }
    if (pin !== confirmPin) {
      setPinError("PINs do not match. Please try again.");
      return;
    }
    localStorage.setItem(PIN_KEY, pin);
    toast.success("PIN set successfully!");
    setPin("");
    setConfirmPin("");
    setPinError("");
    if (pinScreen === "change") {
      setPinScreen("enter");
    } else {
      setIsUnlocked(true);
    }
  }

  function handleLock() {
    setIsUnlocked(false);
    setPin("");
    setPinError("");
    setPinScreen(localStorage.getItem(PIN_KEY) ? "enter" : "set");
  }

  function handleGenerateLink() {
    const code = generateCode();
    saveCode(code);
    setInviteCodes(getStoredCodes());
    const url = `${window.location.origin}?code=${code}`;
    navigator.clipboard.writeText(url).then(() => {
      toast.success("Invite link copied to clipboard!", { icon: "🔗" });
    });
  }

  function copyLink(code: string) {
    const url = `${window.location.origin}?code=${code}`;
    navigator.clipboard.writeText(url).then(() => {
      toast.success("Link copied!");
    });
  }

  function downloadCSV() {
    const rows = [
      ["Name", "Mobile", "Remarks", "Latitude", "Longitude", "Timestamp"],
      ...reports.map((r) => {
        const d = parseReportName(r.remarks);
        return [
          d.name ?? "—",
          d.mobile ?? "—",
          d.remarks ?? r.remarks,
          r.location.latitude,
          r.location.longitude,
          new Date(Number(r.timestamp) / 1_000_000).toISOString(),
        ];
      }),
    ];
    const csv = rows.map((row) => row.map(String).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `drainclear-submissions-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("CSV downloaded!");
  }

  // PIN screens
  if (!isUnlocked) {
    const isSetMode = pinScreen === "set" || pinScreen === "change";

    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-xs space-y-6"
        >
          {/* Icon + Title */}
          <div className="text-center">
            <div className="w-20 h-20 rounded-full bg-primary/10 border-2 border-primary/40 flex items-center justify-center mx-auto mb-4">
              <Shield className="w-9 h-9 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">
              {isSetMode
                ? pinScreen === "change"
                  ? "Change PIN"
                  : "Set Admin PIN"
                : "Admin Panel"}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {isSetMode
                ? "Create a 4-digit PIN to secure the admin dashboard."
                : "Enter your 4-digit PIN to continue."}
            </p>
          </div>

          {/* PIN Inputs */}
          <div className="space-y-3">
            <Input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="Enter 4-digit PIN"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                setPinError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  isSetMode ? handleSetPin() : handleUnlock();
                }
              }}
              className="text-center text-xl tracking-[0.5em] h-14 border-border rounded-xl font-bold"
              data-ocid="admin.input"
            />
            {isSetMode && (
              <Input
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="Confirm PIN"
                value={confirmPin}
                onChange={(e) => {
                  setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                  setPinError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSetPin();
                }}
                className="text-center text-xl tracking-[0.5em] h-14 border-border rounded-xl font-bold"
                data-ocid="admin.input"
              />
            )}
          </div>

          {/* Error */}
          {pinError && (
            <p
              className="text-destructive text-sm text-center"
              data-ocid="admin.error_state"
            >
              {pinError}
            </p>
          )}

          {/* Action Button */}
          <Button
            className="w-full bg-primary text-primary-foreground font-bold h-12 rounded-xl text-base"
            onClick={isSetMode ? handleSetPin : handleUnlock}
            data-ocid="admin.primary_button"
          >
            {isSetMode ? (
              <>
                <Key className="w-4 h-4 mr-2" /> Set PIN
              </>
            ) : (
              <>
                <Shield className="w-4 h-4 mr-2" /> Unlock
              </>
            )}
          </Button>

          {/* Back / Cancel */}
          <button
            type="button"
            onClick={
              pinScreen === "change"
                ? () => {
                    setIsUnlocked(true);
                    setPinScreen("enter");
                    setPin("");
                    setPinError("");
                  }
                : onBack
            }
            className="w-full text-muted-foreground text-sm hover:text-foreground transition-colors flex items-center justify-center gap-1 py-2"
            data-ocid="admin.secondary_button"
          >
            <ChevronLeft className="w-4 h-4" />
            {pinScreen === "change" ? "Cancel" : "Back"}
          </button>
        </motion.div>
      </div>
    );
  }

  // Dashboard
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 flex items-center gap-3 px-4 py-3 bg-card/80 backdrop-blur-sm border-b border-border">
        <button
          type="button"
          onClick={onBack}
          className="text-muted-foreground hover:text-foreground transition-colors"
          data-ocid="admin.secondary_button"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <Shield className="w-6 h-6 text-primary" />
        <div className="flex-1">
          <h1 className="text-sm font-bold text-foreground">Admin Dashboard</h1>
          <p className="text-xs text-muted-foreground">PIN Protected</p>
        </div>
        <button
          type="button"
          className="relative p-2 rounded-lg hover:bg-secondary transition-colors"
          onClick={markAllSeen}
          data-ocid="admin.toggle"
        >
          <Bell className="w-5 h-5 text-muted-foreground" />
          {newBadgeCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive rounded-full text-xs text-white flex items-center justify-center font-bold">
              {newBadgeCount}
            </span>
          )}
        </button>
        <button
          type="button"
          title="Change PIN"
          className="p-2 rounded-lg hover:bg-secondary transition-colors"
          onClick={() => {
            setPinScreen("change");
            setPin("");
            setConfirmPin("");
            setPinError("");
            setIsUnlocked(false);
          }}
          data-ocid="admin.edit_button"
        >
          <Key className="w-4 h-4 text-muted-foreground" />
        </button>
        <button
          type="button"
          title="Lock dashboard"
          className="p-2 rounded-lg hover:bg-secondary transition-colors"
          onClick={handleLock}
          data-ocid="admin.delete_button"
        >
          <Shield className="w-4 h-4 text-muted-foreground" />
        </button>
      </header>

      <div className="flex-1 px-4 py-5 space-y-5">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="bg-card border-border">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Users className="w-4 h-4 text-primary" />
                <span className="text-xs text-muted-foreground">
                  Submissions
                </span>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {reports.length}
              </p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Link className="w-4 h-4 text-primary" />
                <span className="text-xs text-muted-foreground">
                  Invite Links
                </span>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {inviteCodes.length}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            className="flex-1 bg-primary text-primary-foreground font-bold rounded-xl h-11"
            onClick={handleGenerateLink}
            data-ocid="admin.primary_button"
          >
            <Link className="w-4 h-4 mr-2" /> Generate Invite Link
          </Button>
          <Button
            variant="outline"
            className="rounded-xl h-11 border-border"
            onClick={downloadCSV}
            disabled={reports.length === 0}
            data-ocid="admin.secondary_button"
          >
            <Download className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            className="rounded-xl h-11 border-border"
            onClick={() => refetch()}
            data-ocid="admin.toggle"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>

        {/* Submissions Table */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" /> Submissions
              {newBadgeCount > 0 && (
                <Badge className="bg-destructive text-white text-xs ml-auto">
                  {newBadgeCount} new
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {reportsLoading ? (
              <div
                className="flex items-center justify-center py-10"
                data-ocid="admin.loading_state"
              >
                <Loader2 className="w-6 h-6 text-primary animate-spin" />
              </div>
            ) : reports.length === 0 ? (
              <div
                className="text-center py-10 text-muted-foreground text-sm"
                data-ocid="admin.empty_state"
              >
                No submissions yet.
              </div>
            ) : (
              <ScrollArea className="max-h-[320px]">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="text-xs text-muted-foreground">
                        #
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground">
                        Name
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground">
                        Mobile
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground">
                        Location
                      </TableHead>
                      <TableHead className="text-xs text-muted-foreground">
                        Time
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reports.map((r, idx) => {
                      const d = parseReportName(r.remarks);
                      const ts = new Date(Number(r.timestamp) / 1_000_000);
                      return (
                        <TableRow
                          key={`${r.timestamp}-${idx}`}
                          className="border-border"
                          data-ocid={`admin.item.${idx + 1}`}
                        >
                          <TableCell className="text-xs text-muted-foreground">
                            {idx + 1}
                          </TableCell>
                          <TableCell className="text-xs text-foreground font-medium">
                            {d.name ?? "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {d.mobile ?? "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {r.location.latitude.toFixed(4)},
                            {r.location.longitude.toFixed(4)}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {ts.toLocaleDateString()}
                            <br />
                            <span className="text-[10px]">
                              {ts.toLocaleTimeString()}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Invite Codes */}
        {inviteCodes.length > 0 && (
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                <Link className="w-4 h-4 text-primary" /> Generated Links
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {inviteCodes
                .slice()
                .reverse()
                .map((code, idx) => (
                  <div
                    key={code}
                    className="flex items-center justify-between bg-secondary/40 rounded-lg px-3 py-2"
                    data-ocid={`admin.item.${idx + 1}`}
                  >
                    <span className="font-mono text-xs text-primary">
                      {code}
                    </span>
                    <button
                      type="button"
                      className="text-muted-foreground hover:text-foreground transition-colors"
                      onClick={() => copyLink(code)}
                      data-ocid="admin.toggle"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                ))}
            </CardContent>
          </Card>
        )}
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
