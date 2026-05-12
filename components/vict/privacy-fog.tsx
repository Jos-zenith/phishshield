"use client";

import { useState, useEffect } from "react";
import { 
  ShieldX, AlertTriangle, CheckCircle2, XCircle, 
  Trophy, Zap, Eye, EyeOff, ArrowRight
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { ScanResult } from "@/lib/phishing-scanner";

interface PrivacyFogProps {
  result: ScanResult;
  url: string;
  onComplete: (points: number, earnedBadge: boolean) => void;
  onDismiss: () => void;
}

// The "0.5 Second Shield" - Privacy Fog with Active Learning
export function PrivacyFog({ result, url, onComplete, onDismiss }: PrivacyFogProps) {
  const [stage, setStage] = useState<'warning' | 'challenge' | 'result'>('warning');
  const [selectedFlags, setSelectedFlags] = useState<string[]>([]);
  const [showAnswer, setShowAnswer] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [isTimerActive, setIsTimerActive] = useState(false);
  
  // All possible red flags (some correct, some decoys)
  const allFlags = [
    ...result.redFlags,
    // Add some decoy flags that look plausible but aren't actually present
    "Website loads slowly",
    "Uses a common domain name",
    "Has a contact page",
    "Shows company logo",
  ].filter((flag, index, self) => self.indexOf(flag) === index); // Remove duplicates
  
  const correctFlags = result.redFlags;
  const requiredCorrect = Math.min(3, correctFlags.length);
  
  // Timer for challenge mode
  useEffect(() => {
    if (stage === 'challenge' && isTimerActive && timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && stage === 'challenge') {
      handleSubmit();
    }
  }, [timeLeft, stage, isTimerActive, handleSubmit]);
  
  const startChallenge = () => {
    setStage('challenge');
    setIsTimerActive(true);
  };
  
  const toggleFlag = (flag: string) => {
    if (selectedFlags.includes(flag)) {
      setSelectedFlags(selectedFlags.filter(f => f !== flag));
    } else if (selectedFlags.length < 5) {
      setSelectedFlags([...selectedFlags, flag]);
    }
  };
  
  const handleSubmit = () => {
    setIsTimerActive(false);
    setShowAnswer(true);
    setStage('result');
  };
  
  const handleComplete = () => {
    // Calculate score
    const correctSelected = selectedFlags.filter(f => correctFlags.includes(f)).length;
    const incorrectSelected = selectedFlags.filter(f => !correctFlags.includes(f)).length;
    
    // Points: +10 per correct, -5 per incorrect, bonus for speed
    const basePoints = (correctSelected * 10) - (incorrectSelected * 5);
    const timeBonus = Math.floor(timeLeft / 3); // Bonus for remaining time
    const totalPoints = Math.max(0, basePoints + timeBonus);
    
    // Earn "Scam Hunter" badge if got all correct with no mistakes
    const earnedBadge = correctSelected >= requiredCorrect && incorrectSelected === 0;
    
    onComplete(totalPoints, earnedBadge);
  };
  
  const correctSelected = selectedFlags.filter(f => correctFlags.includes(f)).length;
  const incorrectSelected = selectedFlags.filter(f => !correctFlags.includes(f)).length;
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Blurred Background - The "Privacy Fog" */}
      <div 
        className="absolute inset-0 backdrop-blur-xl bg-background/80"
        style={{
          backgroundImage: `
            radial-gradient(circle at 20% 50%, rgba(239, 68, 68, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 80% 50%, rgba(239, 68, 68, 0.05) 0%, transparent 50%)
          `
        }}
      />
      
      {/* Warning Content */}
      <Card className="relative z-10 max-w-2xl w-full border-dangerous/50 bg-card shadow-2xl">
        <CardContent className="p-0">
          {/* Header - Always Visible */}
          <div className="p-6 border-b border-border bg-dangerous/10">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-dangerous/20">
                <ShieldX className="h-10 w-10 text-dangerous" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground">
                  STOP! Threat Detected
                </h2>
                <p className="text-muted-foreground mt-1">
                  VICT has intercepted a suspicious {result.riskLevel === 'dangerous' ? 'dangerous' : 'risky'} link
                </p>
              </div>
            </div>
          </div>
          
          {/* Stage: Warning */}
          {stage === 'warning' && (
            <div className="p-6 space-y-6">
              <div className="p-4 rounded-lg bg-dangerous/5 border border-dangerous/20">
                <p className="text-sm font-mono text-muted-foreground break-all">
                  {url}
                </p>
              </div>
              
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-suspicious" />
                  Why this is dangerous:
                </h3>
                <ul className="space-y-2">
                  {result.flags.slice(0, 4).map((flag, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <XCircle className="h-4 w-4 text-dangerous mt-0.5 shrink-0" />
                      {flag}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3">
                <Button 
                  variant="destructive" 
                  onClick={onDismiss}
                  className="flex-1"
                >
                  <EyeOff className="h-4 w-4 mr-2" />
                  Leave This Site
                </Button>
                <Button 
                  variant="outline" 
                  onClick={startChallenge}
                  className="flex-1 border-primary text-primary hover:bg-primary hover:text-primary-foreground"
                >
                  <Trophy className="h-4 w-4 mr-2" />
                  Take the Challenge (+Points)
                </Button>
              </div>
              
              <p className="text-xs text-center text-muted-foreground">
                Complete the Red Flag Challenge to earn points and the "Scam Hunter" badge!
              </p>
            </div>
          )}
          
          {/* Stage: Challenge - Active Learning Mini-Game */}
          {stage === 'challenge' && (
            <div className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-foreground">
                    Spot the Red Flags!
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Select {requiredCorrect}+ red flags to earn points
                  </p>
                </div>
                <div className="text-right">
                  <div className={`text-2xl font-bold ${timeLeft <= 10 ? 'text-dangerous' : 'text-primary'}`}>
                    {timeLeft}s
                  </div>
                  <Progress 
                    value={(timeLeft / 30) * 100} 
                    className="w-24 h-2 [&>div]:bg-primary"
                  />
                </div>
              </div>
              
              <div className="grid gap-2">
                {allFlags.slice(0, 8).map((flag, i) => {
                  const isSelected = selectedFlags.includes(flag);
                  return (
                    <button
                      key={i}
                      onClick={() => toggleFlag(flag)}
                      className={`p-3 rounded-lg border text-left text-sm transition-all ${
                        isSelected 
                          ? 'border-primary bg-primary/10 text-foreground' 
                          : 'border-border bg-secondary/50 text-muted-foreground hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                          isSelected ? 'border-primary bg-primary' : 'border-muted-foreground'
                        }`}>
                          {isSelected && <CheckCircle2 className="h-3 w-3 text-primary-foreground" />}
                        </div>
                        {flag}
                      </div>
                    </button>
                  );
                })}
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">
                  Selected: {selectedFlags.length}/5
                </span>
                <Button onClick={handleSubmit} disabled={selectedFlags.length === 0}>
                  Submit Answer
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          )}
          
          {/* Stage: Result */}
          {stage === 'result' && (
            <div className="p-6 space-y-6">
              <div className="text-center">
                {correctSelected >= requiredCorrect && incorrectSelected === 0 ? (
                  <>
                    <Trophy className="h-16 w-16 text-primary mx-auto mb-4" />
                    <h3 className="text-2xl font-bold text-foreground">Perfect Score!</h3>
                    <p className="text-primary font-semibold mt-1">
                      +Scam Hunter Badge Earned!
                    </p>
                  </>
                ) : correctSelected >= requiredCorrect ? (
                  <>
                    <CheckCircle2 className="h-16 w-16 text-safe mx-auto mb-4" />
                    <h3 className="text-2xl font-bold text-foreground">Great Job!</h3>
                    <p className="text-muted-foreground mt-1">
                      You identified the key red flags
                    </p>
                  </>
                ) : (
                  <>
                    <Eye className="h-16 w-16 text-suspicious mx-auto mb-4" />
                    <h3 className="text-2xl font-bold text-foreground">Keep Learning!</h3>
                    <p className="text-muted-foreground mt-1">
                      Review the correct answers below
                    </p>
                  </>
                )}
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-center">
                <div className="p-4 rounded-lg bg-safe/10 border border-safe/30">
                  <div className="text-3xl font-bold text-safe">{correctSelected}</div>
                  <div className="text-sm text-muted-foreground">Correct</div>
                </div>
                <div className="p-4 rounded-lg bg-dangerous/10 border border-dangerous/30">
                  <div className="text-3xl font-bold text-dangerous">{incorrectSelected}</div>
                  <div className="text-sm text-muted-foreground">Incorrect</div>
                </div>
              </div>
              
              {showAnswer && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-foreground">The Correct Red Flags:</h4>
                  <div className="space-y-2">
                    {correctFlags.map((flag, i) => {
                      const wasSelected = selectedFlags.includes(flag);
                      return (
                        <div 
                          key={i} 
                          className={`p-2 rounded text-sm flex items-center gap-2 ${
                            wasSelected ? 'bg-safe/10 text-safe' : 'bg-suspicious/10 text-suspicious'
                          }`}
                        >
                          {wasSelected ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                          ) : (
                            <XCircle className="h-4 w-4 shrink-0" />
                          )}
                          {flag}
                          {!wasSelected && <span className="text-xs ml-auto">(missed)</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              
              <div className="flex gap-3">
                <Button onClick={handleComplete} className="flex-1">
                  <Zap className="h-4 w-4 mr-2" />
                  Claim {Math.max(0, (correctSelected * 10) - (incorrectSelected * 5) + Math.floor(timeLeft / 3))} Points
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
