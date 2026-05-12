"use client";

import { useEffect, useState } from "react";
import { Trophy, Medal, Crown, Zap, Award, TrendingUp, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/utils/supabase/client";
import { MOCK_LEADERBOARD, type LeaderboardEntry, getLevelTitle } from "@/lib/game-store";

interface LeaderboardProps {
  userPoints: number;
  userLevel: number;
}

export function Leaderboard({ userPoints, userLevel }: LeaderboardProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>(MOCK_LEADERBOARD);
  const supabaseReady = process.env.NEXT_PUBLIC_SUPABASE_SCHEMA_READY === "true";

  useEffect(() => {
    if (!supabaseReady) {
      return;
    }

    const loadLeaderboard = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from("player_profiles")
          .select("name,points,level,badges")
          .order("points", { ascending: false })
          .limit(10);

        if (data && data.length > 0) {
          setEntries(
            data.map((entry, index) => ({
              rank: index + 1,
              name: String(entry.name || `Defender ${index + 1}`),
              points: Number(entry.points || 0),
              level: Number(entry.level || 1),
              badges: Array.isArray(entry.badges) ? entry.badges.length : Number(entry.badges || 0),
            }))
          );
        }
      } catch (error) {
        console.warn("Leaderboard sync skipped:", error);
      }
    };

    void loadLeaderboard();
  }, [supabaseReady]);

  const userRank = entries.filter(entry => entry.points > userPoints).length + 1;

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="h-5 w-5 text-yellow-500" />;
      case 2:
        return <Medal className="h-5 w-5 text-gray-400" />;
      case 3:
        return <Medal className="h-5 w-5 text-amber-600" />;
      default:
        return <span className="text-sm font-bold text-muted-foreground w-5 text-center">{rank}</span>;
    }
  };

  const getRankBg = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-gradient-to-r from-yellow-500/10 via-yellow-500/5 to-transparent border-yellow-500/30";
      case 2:
        return "bg-gradient-to-r from-gray-400/10 via-gray-400/5 to-transparent border-gray-400/30";
      case 3:
        return "bg-gradient-to-r from-amber-600/10 via-amber-600/5 to-transparent border-amber-600/30";
      default:
        return "bg-card border-border";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Trophy className="h-6 w-6 text-suspicious" />
            Global Leaderboard
          </h2>
          <p className="text-muted-foreground mt-1">
            Top cyber defenders from around the world
          </p>
        </div>
      </div>

      {/* User Stats Card */}
      <Card className="bg-gradient-to-r from-primary/10 via-card to-primary/5 border-primary/30">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="p-4 rounded-full bg-primary/20">
                  <User className="h-8 w-8 text-primary" />
                </div>
                <div className="absolute -bottom-1 -right-1 bg-background rounded-full px-2 py-0.5 border border-primary">
                  <span className="text-xs font-bold text-primary">#{userRank}</span>
                </div>
              </div>
              <div>
                <p className="text-lg font-bold text-foreground">You</p>
                <p className="text-sm text-muted-foreground">{getLevelTitle(userLevel)}</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">{userPoints.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                  <Zap className="h-3 w-3" />
                  Points
                </p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-suspicious">{userLevel}</p>
                <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                  <Award className="h-3 w-3" />
                  Level
                </p>
              </div>
              <div className="text-center hidden sm:block">
                <p className="text-2xl font-bold text-foreground">#{userRank}</p>
                <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  Rank
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Top 3 Podium */}
      <div className="grid grid-cols-3 gap-4">
        {entries.slice(0, 3).map((entry, index) => {
          const positions = [1, 0, 2]; // Reorder for podium display (2nd, 1st, 3rd)
          const actualEntry = entries[positions[index]];
          const isFirst = positions[index] === 0;

          return (
            <Card
              key={actualEntry.rank}
              className={`${getRankBg(actualEntry.rank)} ${isFirst ? "md:-mt-4" : ""}`}
            >
              <CardContent className="p-4 text-center">
                <div className="flex justify-center mb-2">
                  {getRankIcon(actualEntry.rank)}
                </div>
                <p className="font-bold text-foreground truncate">{actualEntry.name}</p>
                <p className="text-xl font-bold text-primary mt-1">{actualEntry.points.toLocaleString()}</p>
                <div className="flex items-center justify-center gap-2 mt-2 text-xs text-muted-foreground">
                  <span>Lv.{actualEntry.level}</span>
                  <span>•</span>
                  <span>{actualEntry.badges} badges</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Full Leaderboard */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground">Rankings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {entries.map((entry) => (
              <div
                key={entry.rank}
                className={`flex items-center justify-between p-4 rounded-lg border ${getRankBg(entry.rank)}`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-8 flex justify-center">
                    {getRankIcon(entry.rank)}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{entry.name}</p>
                    <p className="text-xs text-muted-foreground">{getLevelTitle(entry.level)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-6 text-sm">
                  <div className="text-right hidden sm:block">
                    <p className="font-bold text-foreground">{entry.points.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">points</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-foreground">Lv.{entry.level}</p>
                    <p className="text-xs text-muted-foreground">{entry.badges} badges</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Call to Action */}
      <Card className="bg-secondary/50 border-border">
        <CardContent className="p-6 text-center">
          <Trophy className="h-12 w-12 text-suspicious mx-auto mb-4" />
          <h3 className="text-lg font-bold text-foreground mb-2">Climb the Ranks!</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Complete simulations, scan suspicious URLs, and maintain your streak to earn more points and climb the global leaderboard.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
