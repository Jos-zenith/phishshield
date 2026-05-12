"use client";

import { useState, useEffect, useCallback } from "react";
import { Header } from "@/components/vict/header";
import { Dashboard } from "@/components/vict/dashboard";
import { Scanner } from "@/components/vict/scanner";
import { Simulations } from "@/components/vict/simulations";
import { Leaderboard } from "@/components/vict/leaderboard";
import { createClient } from "@/utils/supabase/client";
import { 
  UserStats, 
  INITIAL_STATS, 
  calculateLevel, 
  calculateCyberCreditScore,
  BADGES,
  type Badge,
} from "@/lib/game-store";

// Storage key for persisting user data
const STORAGE_KEY = "vict_user_stats";
const PROFILE_ID_KEY = "vict_profile_id";
const PHONE_HASH_KEY = "vict_phone_hash";
const SUPABASE_SCHEMA_READY = process.env.NEXT_PUBLIC_SUPABASE_SCHEMA_READY === "true";

function withCyberCreditScore(stats: UserStats): UserStats {
  return {
    ...stats,
    cyberCreditScore: calculateCyberCreditScore(stats),
  };
}

type StoredBadge = Badge & { unlockedAt?: string };

function serializeStats(stats: UserStats) {
  return {
    ...stats,
    badges: stats.badges.map((badge) => ({
      ...badge,
      unlockedAt: badge.unlockedAt?.toISOString(),
    })),
  };
}

function hydrateBadges(badges: StoredBadge[] | null | undefined): Badge[] {
  return (badges || []).map((badge) => ({
    ...badge,
    unlockedAt: badge.unlockedAt ? new Date(badge.unlockedAt) : undefined,
  }));
}

export default function VICTApp() {
  const [currentView, setCurrentView] = useState("dashboard");
  const [stats, setStats] = useState<UserStats>(INITIAL_STATS);
  const [completedSimulations, setCompletedSimulations] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);

  useEffect(() => {
    if (!SUPABASE_SCHEMA_READY) {
      setIsLoaded(true);
      return;
    }

    const storedProfileId = localStorage.getItem(PROFILE_ID_KEY) || crypto.randomUUID();
    localStorage.setItem(PROFILE_ID_KEY, storedProfileId);
    setProfileId(storedProfileId);

    const savedStats = localStorage.getItem(STORAGE_KEY);
    const savedSimulations = localStorage.getItem(`${STORAGE_KEY}_simulations`);
    
    if (savedStats) {
      try {
        setStats(JSON.parse(savedStats));
      } catch (e) {
        console.error("Failed to load stats:", e);
      }
    }
    
    if (savedSimulations) {
      try {
        setCompletedSimulations(JSON.parse(savedSimulations));
      } catch (e) {
        console.error("Failed to load simulations:", e);
      }
    }

    const loadRemoteProfile = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from("player_profiles")
          .select("points,level,streak,scans_completed,simulations_completed,correct_answers,badges,cyber_credit_score,threats_reported,accuracy_rate,completed_simulations")
          .eq("id", storedProfileId)
          .maybeSingle();

        if (data) {
          setStats(withCyberCreditScore({
            points: Number(data.points ?? INITIAL_STATS.points),
            level: Number(data.level ?? INITIAL_STATS.level),
            streak: Number(data.streak ?? INITIAL_STATS.streak),
            scansCompleted: Number(data.scans_completed ?? INITIAL_STATS.scansCompleted),
            simulationsCompleted: Number(data.simulations_completed ?? INITIAL_STATS.simulationsCompleted),
            correctAnswers: Number(data.correct_answers ?? INITIAL_STATS.correctAnswers),
            badges: hydrateBadges((data.badges as StoredBadge[] | null | undefined) ?? []),
            cyberCreditScore: Number(data.cyber_credit_score ?? INITIAL_STATS.cyberCreditScore),
            threatsReported: Number(data.threats_reported ?? INITIAL_STATS.threatsReported),
            accuracyRate: Number(data.accuracy_rate ?? INITIAL_STATS.accuracyRate),
          }));

          if (Array.isArray(data.completed_simulations)) {
            setCompletedSimulations(data.completed_simulations as string[]);
          }
        }
      } catch (error) {
        console.warn("Remote profile load skipped:", error);
      } finally {
        setIsLoaded(true);
      }
    };

    void loadRemoteProfile();
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
      localStorage.setItem(`${STORAGE_KEY}_simulations`, JSON.stringify(completedSimulations));
    }
  }, [stats, completedSimulations, isLoaded]);

  useEffect(() => {
    if (!SUPABASE_SCHEMA_READY || !isLoaded || !profileId) {
      return;
    }

    const syncRemoteProfile = async () => {
      try {
        const supabase = createClient();
        const cyberCreditScore = calculateCyberCreditScore(stats);

        await supabase.from("player_profiles").upsert({
          id: profileId,
          points: stats.points,
          level: stats.level,
          streak: stats.streak,
          scans_completed: stats.scansCompleted,
          simulations_completed: stats.simulationsCompleted,
          correct_answers: stats.correctAnswers,
          badges: serializeStats(stats).badges,
          cyber_credit_score: cyberCreditScore,
          threats_reported: stats.threatsReported,
          accuracy_rate: stats.accuracyRate,
          completed_simulations: completedSimulations,
          updated_at: new Date().toISOString(),
        });

        const phoneHash = localStorage.getItem(PHONE_HASH_KEY);
        if (phoneHash) {
          await fetch("/api/v1/score/sync", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              phone_hash: phoneHash,
              score: cyberCreditScore,
              rating: "Computed from in-app training stats",
              accuracy_rate: stats.accuracyRate,
              simulations_completed: stats.simulationsCompleted,
              scans_completed: stats.scansCompleted,
              threats_reported: stats.threatsReported,
              user_id: profileId,
            }),
          });
        }
      } catch (error) {
        console.warn("Remote profile sync skipped:", error);
      }
    };

    void syncRemoteProfile();
  }, [completedSimulations, isLoaded, profileId, stats]);

  const addPoints = (points: number) => {
    setStats((prev) => {
      const newPoints = prev.points + points;
      const newLevel = calculateLevel(newPoints);
      const newBadges = [...prev.badges];
      
      // Check for level-based badges
      if (newLevel >= 5 && !newBadges.some(b => b.id === 'cyber-defender')) {
        const badge = BADGES.find(b => b.id === 'cyber-defender');
        if (badge) newBadges.push({ ...badge, unlockedAt: new Date() });
      }
      
      return withCyberCreditScore({
        ...prev,
        points: newPoints,
        level: newLevel,
        badges: newBadges
      });
    });
  };

  const handleScanComplete = (points: number, earnedBadge?: boolean) => {
    setStats((prev) => {
      const newScans = prev.scansCompleted + 1;
      const newBadges = [...prev.badges];
      
      // First scan badge
      if (newScans === 1 && !newBadges.some(b => b.id === 'first-scan')) {
        const badge = BADGES.find(b => b.id === 'first-scan');
        if (badge) newBadges.push({ ...badge, unlockedAt: new Date() });
      }
      
      // Phishing spotter badge (5 scans)
      if (newScans === 5 && !newBadges.some(b => b.id === 'phishing-spotter')) {
        const badge = BADGES.find(b => b.id === 'phishing-spotter');
        if (badge) newBadges.push({ ...badge, unlockedAt: new Date() });
      }
      
      // Scam Hunter badge earned from Privacy Fog challenge
      if (earnedBadge && !newBadges.some(b => b.id === 'scam-hunter')) {
        const badge = BADGES.find(b => b.id === 'scam-hunter');
        if (badge) newBadges.push({ ...badge, unlockedAt: new Date() });
      }
      
      return withCyberCreditScore({
        ...prev,
        scansCompleted: newScans,
        badges: newBadges
      });
    });
    addPoints(points);
  };

  const handleSimulationComplete = useCallback((simulationId: string, points: number, correct: boolean) => {
    if (!completedSimulations.includes(simulationId)) {
      setCompletedSimulations(prev => [...prev, simulationId]);
    }
    
    setStats((prev) => {
      const newSimulations = prev.simulationsCompleted + 1;
      const newCorrect = correct ? prev.correctAnswers + 1 : prev.correctAnswers;
      const newBadges = [...prev.badges];
      const newAccuracyRate = newSimulations > 0 ? (newCorrect / newSimulations) * 100 : 0;
      
      // Scam hunter badge (10 correct)
      if (newCorrect >= 10 && !newBadges.some(b => b.id === 'scam-hunter')) {
        const badge = BADGES.find(b => b.id === 'scam-hunter');
        if (badge) newBadges.push({ ...badge, unlockedAt: new Date() });
      }
      
      // OTP Guardian badge
      if (simulationId === 'sim-6' && correct && !newBadges.some(b => b.id === 'otp-guardian')) {
        const badge = BADGES.find(b => b.id === 'otp-guardian');
        if (badge) newBadges.push({ ...badge, unlockedAt: new Date() });
      }
      
      // Educator badge (all simulations completed)
      if (completedSimulations.length + 1 >= 8 && !newBadges.some(b => b.id === 'educator')) {
        const badge = BADGES.find(b => b.id === 'educator');
        if (badge) newBadges.push({ ...badge, unlockedAt: new Date() });
      }
      
      return withCyberCreditScore({
        ...prev,
        simulationsCompleted: newSimulations,
        correctAnswers: newCorrect,
        badges: newBadges,
        accuracyRate: newAccuracyRate
      });
    });
    addPoints(points);
  }, [completedSimulations]);

  const renderView = () => {
    switch (currentView) {
      case "dashboard":
        return <Dashboard stats={stats} onNavigate={setCurrentView} />;
      case "scanner":
        return <Scanner onScanComplete={handleScanComplete} />;
      case "simulations":
        return (
          <Simulations 
            completedSimulations={completedSimulations}
            onComplete={handleSimulationComplete}
          />
        );
      case "leaderboard":
        return <Leaderboard userPoints={stats.points} userLevel={stats.level} />;
      default:
        return <Dashboard stats={stats} onNavigate={setCurrentView} />;
    }
  };

  // Loading state
  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading VICT...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header 
        currentView={currentView}
        onNavigate={setCurrentView}
        points={stats.points}
        level={stats.level}
      />
      <main className="container mx-auto px-4 py-8">
        {renderView()}
      </main>
      
      {/* Footer */}
      <footer className="border-t border-border mt-12">
        <div className="container mx-auto px-4 py-8">
          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-primary font-bold text-lg">VICT</span>
              </div>
              <p className="text-muted-foreground text-sm">
                Virtual Intelligence Cyber Trainer - Building cyber-immune citizens through proactive defense.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-2">Advanced Features</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>Tanglish + Dialect Scam Archetype Detection</li>
                <li>WhatsApp / UPI / SMS Sentinel Analysis</li>
                <li>Village-Level Scam Pulse Map</li>
                <li>OCR Text Threat Extraction</li>
                <li>Cyber-Credit Score System</li>
                <li>Localized Threat Simulations</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-2">Impact</h4>
              <p className="text-sm text-muted-foreground">
                Transforming passive awareness into active cyber defense - one user at a time protects the entire community.
              </p>
            </div>
          </div>
          <div className="mt-6 pt-6 border-t border-border text-center">
            <p className="text-xs text-muted-foreground">
              Gameathon 2026 - System Nominal Team
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
