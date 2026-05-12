"use client";

import { useState, useEffect } from "react";
import { 
  Shield, Target, Eye, Flame, Award, Search, 
  ArrowRight, TrendingUp, CheckCircle2, AlertTriangle, XCircle, MapPinned, Siren
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { UserStats, getNextLevelProgress, getLevelTitle, BADGES, calculateCyberCreditScore, getCyberCreditRating } from "@/lib/game-store";
import { getRegionalThreatPulse, getRegionalThreatPulseFromSupabase, type RegionalThreatCluster } from "@/lib/phishing-scanner";

interface DashboardProps {
  stats: UserStats;
  onNavigate: (view: string) => void;
}

const PHONE_HASH_KEY = "vict_phone_hash";
const SHARE_CONSENT_KEY = "vict_share_with_institutions";

const iconMap: Record<string, React.ElementType> = {
  Search, Eye, Target, Shield, Flame, Award, Star: Award, GraduationCap: Award
};

export function Dashboard({ stats, onNavigate }: DashboardProps) {
  const [threatPulse, setThreatPulse] = useState<RegionalThreatCluster[]>([]);
  const [isLoadingThreatPulse, setIsLoadingThreatPulse] = useState(true);
  const [shareConsent, setShareConsent] = useState(false);
  const [hasLinkedPhone, setHasLinkedPhone] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isLinkingPhone, setIsLinkingPhone] = useState(false);
  const [phoneStatus, setPhoneStatus] = useState<"idle" | "saved" | "missing" | "error">("idle");

  useEffect(() => {
    // Fetch live threat data from Supabase, fallback to static data
    void (async () => {
      setIsLoadingThreatPulse(true);
      try {
        const liveThreatData = await getRegionalThreatPulseFromSupabase();
        setThreatPulse(liveThreatData);
      } catch (error) {
        console.error("Failed to fetch threat pulse:", error);
        setThreatPulse(getRegionalThreatPulse());
      } finally {
        setIsLoadingThreatPulse(false);
      }
    })();
  }, []);

  useEffect(() => {
    const savedConsent = localStorage.getItem(SHARE_CONSENT_KEY);
    if (savedConsent !== null) {
      setShareConsent(savedConsent === "true");
    }

    const savedPhoneHash = localStorage.getItem(PHONE_HASH_KEY);
    if (savedPhoneHash) {
      setHasLinkedPhone(true);
      setPhoneStatus("saved");
    }
  }, []);

  async function hashPhoneNumber(value: string): Promise<string> {
    const digitsOnly = value.replace(/\D/g, "");
    const encoded = new TextEncoder().encode(digitsOnly);
    const digest = await crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  const handleLinkPhone = async () => {
    setIsLinkingPhone(true);
    setPhoneStatus("idle");

    try {
      const phoneHash = await hashPhoneNumber(phoneNumber);
      if (!phoneHash) {
        setPhoneStatus("missing");
        return;
      }

      localStorage.setItem(PHONE_HASH_KEY, phoneHash);
      setHasLinkedPhone(true);
      setPhoneNumber("");
      setPhoneStatus("saved");

      if (shareConsent) {
        await handleConsentChange(true);
      }
    } catch (error) {
      console.error("Failed to link phone:", error);
      setPhoneStatus("error");
    } finally {
      setIsLinkingPhone(false);
    }
  };

  const handleConsentChange = async (checked: boolean) => {
    setShareConsent(checked);
    localStorage.setItem(SHARE_CONSENT_KEY, String(checked));

    const phoneHash = localStorage.getItem(PHONE_HASH_KEY);
    if (!phoneHash) {
      return;
    }

    try {
      await fetch("/api/v1/score/consent", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone_hash: phoneHash,
          share_with_institutions: checked,
        }),
      });
    } catch (error) {
      console.error("Failed to update score consent:", error);
    }
  };

  const levelProgress = getNextLevelProgress(stats.points);
  const levelTitle = getLevelTitle(stats.level);
  const cyberCredit = calculateCyberCreditScore(stats);
  const creditRating = getCyberCreditRating(cyberCredit);

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-secondary via-background to-secondary border border-border p-8 md:p-12">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />
        <div className="relative z-10">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <p className="text-primary font-mono text-sm mb-2">Welcome, Cyber Defender</p>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
                {levelTitle}
              </h1>
              <p className="text-muted-foreground max-w-md">
                Train your cyber senses to detect and avoid phishing attacks, scam messages, and social engineering threats.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button size="lg" onClick={() => onNavigate("scanner")} className="gap-2">
                <Search className="h-5 w-5" />
                Open Sentinel
              </Button>
              <Button size="lg" variant="outline" onClick={() => onNavigate("simulations")} className="gap-2">
                <Target className="h-5 w-5" />
                Start Training
              </Button>
            </div>
          </div>

          {/* Level Progress */}
          <div className="mt-8 max-w-md">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-muted-foreground">Level {stats.level} Progress</span>
              <span className="text-foreground font-mono">{stats.points} / {levelProgress.next} XP</span>
            </div>
            <Progress value={levelProgress.progress} className="h-2" />
          </div>
        </div>
      </div>

      {/* Cyber-Credit Score Card */}
      <Card className="bg-gradient-to-br from-card via-card to-secondary border-2 border-primary/30">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">VICT Cyber-Credit Score</p>
              <div className="flex items-baseline gap-3">
                <span className="text-5xl font-bold text-foreground">{cyberCredit}</span>
                <span className={`text-lg font-semibold ${creditRating.color}`}>{creditRating.label}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Digital Trust Rating - Recognized by institutions
              </p>
            </div>
            <div className="relative w-24 h-24">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-muted"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeDasharray={`${((cyberCredit - 300) / 550) * 251} 251`}
                  strokeLinecap="round"
                  className="text-primary"
                />
              </svg>
              <Shield className="absolute inset-0 m-auto h-8 w-8 text-primary" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-primary/10">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.points.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Total Points</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-safe/10">
                <CheckCircle2 className="h-6 w-6 text-safe" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.scansCompleted}</p>
                <p className="text-sm text-muted-foreground">Scans Done</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-suspicious/10">
                <Target className="h-6 w-6 text-suspicious" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.simulationsCompleted}</p>
                <p className="text-sm text-muted-foreground">Simulations</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-dangerous/10">
                <Flame className="h-6 w-6 text-dangerous" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.streak}</p>
                <p className="text-sm text-muted-foreground">Day Streak</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <MapPinned className="h-5 w-5 text-primary" />
            South India Scam Pulse
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {isLoadingThreatPulse ? "Loading live threat feed..." : "Community heatfeed of WhatsApp, UPI, and SMS scams across districts."}
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {isLoadingThreatPulse ? (
            <div className="p-4 text-center text-muted-foreground">
              <div className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
              <p className="mt-2 text-sm">Fetching live threat data...</p>
            </div>
          ) : threatPulse.length > 0 ? (
            threatPulse.map((cluster) => (
              <div key={`${cluster.state}-${cluster.district}`} className="p-4 rounded-xl border border-border bg-secondary/30">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-2">
                  <div>
                    <p className="font-semibold text-foreground">{cluster.district}, {cluster.state}</p>
                    <p className="text-xs text-muted-foreground">{cluster.activeCampaign}</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="px-2 py-1 rounded bg-dangerous/10 text-dangerous uppercase">{cluster.riskScore}% Risk</span>
                    <span className="px-2 py-1 rounded bg-primary/10 text-primary uppercase">{cluster.channel}</span>
                    <span className="text-muted-foreground">{cluster.reports24h} reports / 24h</span>
                  </div>
                </div>
                <Progress value={cluster.riskScore} className="h-1.5 mb-2 [&>div]:bg-dangerous" />
                <div className="flex items-start gap-2 text-xs text-muted-foreground">
                  <Siren className="h-3.5 w-3.5 text-suspicious mt-0.5" />
                  <span>{cluster.sampleBait}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="p-4 text-center text-muted-foreground">
              <p className="text-sm">No active threats reported yet. Stay vigilant!</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group" onClick={() => onNavigate("scanner")}>
          <CardContent className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
                <Search className="h-6 w-6 text-primary" />
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">WhatsApp / UPI Sentinel</h3>
            <p className="text-sm text-muted-foreground">
              Scan links, messages, and OCR text with Tanglish-aware detection.
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:border-suspicious/50 transition-colors cursor-pointer group" onClick={() => onNavigate("simulations")}>
          <CardContent className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 rounded-xl bg-suspicious/10 group-hover:bg-suspicious/20 transition-colors">
                <AlertTriangle className="h-6 w-6 text-suspicious" />
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-suspicious transition-colors" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Training Simulations</h3>
            <p className="text-sm text-muted-foreground">
              Practice identifying scams with realistic scenarios and earn points.
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:border-safe/50 transition-colors cursor-pointer group" onClick={() => onNavigate("leaderboard")}>
          <CardContent className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 rounded-xl bg-safe/10 group-hover:bg-safe/20 transition-colors">
                <Award className="h-6 w-6 text-safe" />
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-safe transition-colors" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Leaderboard</h3>
            <p className="text-sm text-muted-foreground">
              See how you rank against other cyber defenders worldwide.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Badges Section */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <Award className="h-5 w-5 text-primary" />
            Achievements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
            {BADGES.map((badge) => {
              const isUnlocked = stats.badges.some((b) => b.id === badge.id);
              const IconComponent = iconMap[badge.icon] || Shield;
              
              return (
                <div
                  key={badge.id}
                  className={`flex flex-col items-center p-4 rounded-xl transition-all ${
                    isUnlocked 
                      ? "bg-primary/10 border border-primary/30" 
                      : "bg-secondary/50 border border-border opacity-50"
                  }`}
                  title={badge.description}
                >
                  <IconComponent className={`h-8 w-8 mb-2 ${isUnlocked ? "text-primary" : "text-muted-foreground"}`} />
                  <span className={`text-xs text-center font-medium ${isUnlocked ? "text-foreground" : "text-muted-foreground"}`}>
                    {badge.name}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Institution Sharing
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Link a phone number locally, then opt in to let verified institutions query your score.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Phone number for score matching</p>
              <Input
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                placeholder="+91 98765 43210"
                inputMode="tel"
                autoComplete="tel"
              />
              <p className="text-xs text-muted-foreground">
                The app stores only a SHA-256 hash locally and never keeps the raw phone number.
              </p>
            </div>
            <Button onClick={handleLinkPhone} disabled={!phoneNumber.trim() || isLinkingPhone}>
              {isLinkingPhone ? "Linking..." : "Link phone"}
            </Button>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-secondary/30 p-4">
            <div>
              <p className="font-semibold text-foreground text-sm">Share score with institutions</p>
              <p className="text-xs text-muted-foreground mt-1">
                Allow verified banks and NBFCs to query your Cyber-Credit score.
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                {phoneStatus === "saved"
                  ? "Phone hash linked locally."
                  : phoneStatus === "missing"
                    ? "Enter a valid phone number to link your score."
                    : phoneStatus === "error"
                      ? "Could not hash the phone number."
                      : "Link a phone number first to enable consent syncing."}
              </p>
            </div>
            <Switch checked={shareConsent} onCheckedChange={handleConsentChange} disabled={!hasLinkedPhone} />
          </div>
        </CardContent>
      </Card>

      {/* Threat Types Info */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-safe/5 border border-safe/20">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle2 className="h-5 w-5 text-safe" />
            <span className="font-semibold text-safe">Safe</span>
          </div>
          <p className="text-sm text-muted-foreground">
            URL/message appears legitimate with no suspicious indicators detected.
          </p>
        </div>
        <div className="p-4 rounded-xl bg-suspicious/5 border border-suspicious/20">
          <div className="flex items-center gap-3 mb-2">
            <AlertTriangle className="h-5 w-5 text-suspicious" />
            <span className="font-semibold text-suspicious">Suspicious</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Some warning signs detected. Proceed with caution and verify the source.
          </p>
        </div>
        <div className="p-4 rounded-xl bg-dangerous/5 border border-dangerous/20">
          <div className="flex items-center gap-3 mb-2">
            <XCircle className="h-5 w-5 text-dangerous" />
            <span className="font-semibold text-dangerous">Dangerous</span>
          </div>
          <p className="text-sm text-muted-foreground">
            High risk of phishing or scam. Do not click, share info, or proceed.
          </p>
        </div>
      </div>
    </div>
  );
}
