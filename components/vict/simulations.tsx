"use client";

import { useState } from "react";
import { 
  Target, Mail, MessageSquare, Globe, Phone, 
  CheckCircle2, XCircle, AlertTriangle, ArrowRight, 
  Trophy, Sparkles, RotateCcw
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SIMULATIONS, type Simulation } from "@/lib/game-store";

interface SimulationsProps {
  completedSimulations: string[];
  onComplete: (simulationId: string, points: number, correct: boolean) => void;
}

export function Simulations({ completedSimulations, onComplete }: SimulationsProps) {
  const [selectedSimulation, setSelectedSimulation] = useState<Simulation | null>(null);
  const [userAnswer, setUserAnswer] = useState<boolean | null>(null);
  const [showResult, setShowResult] = useState(false);

  const typeIcons: Record<string, React.ElementType> = {
    sms: MessageSquare,
    email: Mail,
    website: Globe,
    call: Phone
  };

  const difficultyColors: Record<string, string> = {
    beginner: "bg-safe/10 text-safe border-safe/30",
    intermediate: "bg-suspicious/10 text-suspicious border-suspicious/30",
    advanced: "bg-dangerous/10 text-dangerous border-dangerous/30"
  };

  const handleAnswer = (isScam: boolean) => {
    setUserAnswer(isScam);
    setShowResult(true);
    
    if (selectedSimulation) {
      const correct = isScam === selectedSimulation.isScam;
      onComplete(selectedSimulation.id, correct ? selectedSimulation.points : 5, correct);
    }
  };

  const resetSimulation = () => {
    setSelectedSimulation(null);
    setUserAnswer(null);
    setShowResult(false);
  };

  if (selectedSimulation) {
    const Icon = typeIcons[selectedSimulation.type];
    const isCorrect = userAnswer === selectedSimulation.isScam;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Back Button */}
        <Button variant="ghost" onClick={resetSimulation} className="gap-2">
          <RotateCcw className="h-4 w-4" />
          Back to Simulations
        </Button>

        {/* Simulation Card */}
        <Card className="bg-card border-border">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-primary/10">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <Badge variant="outline" className={difficultyColors[selectedSimulation.difficulty]}>
                {selectedSimulation.difficulty}
              </Badge>
              <Badge variant="outline" className="bg-secondary">
                +{selectedSimulation.points} XP
              </Badge>
            </div>
            <CardTitle className="text-foreground">{selectedSimulation.title}</CardTitle>
            <CardDescription>
              Analyze the following {selectedSimulation.type} and decide if it is legitimate or a scam.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Simulation Content */}
            <div className="p-4 rounded-xl bg-secondary/50 border border-border">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                <Icon className="h-4 w-4" />
                <span className="uppercase">{selectedSimulation.type} Content</span>
              </div>
              <p className="text-foreground whitespace-pre-wrap font-mono text-sm leading-relaxed">
                {selectedSimulation.content}
              </p>
            </div>

            {/* Answer Buttons */}
            {!showResult && (
              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  onClick={() => handleAnswer(false)}
                  variant="outline"
                  className="flex-1 h-auto py-4 border-safe/30 hover:bg-safe/10 hover:border-safe"
                >
                  <CheckCircle2 className="h-5 w-5 text-safe mr-2" />
                  <div className="text-left">
                    <p className="font-semibold text-foreground">Legitimate</p>
                    <p className="text-xs text-muted-foreground">This is safe</p>
                  </div>
                </Button>
                <Button
                  onClick={() => handleAnswer(true)}
                  variant="outline"
                  className="flex-1 h-auto py-4 border-dangerous/30 hover:bg-dangerous/10 hover:border-dangerous"
                >
                  <XCircle className="h-5 w-5 text-dangerous mr-2" />
                  <div className="text-left">
                    <p className="font-semibold text-foreground">Scam</p>
                    <p className="text-xs text-muted-foreground">This is dangerous</p>
                  </div>
                </Button>
              </div>
            )}

            {/* Result */}
            {showResult && (
              <div className="space-y-4">
                <div className={`p-4 rounded-xl border ${isCorrect ? "bg-safe/10 border-safe/30" : "bg-dangerous/10 border-dangerous/30"}`}>
                  <div className="flex items-center gap-3">
                    {isCorrect ? (
                      <>
                        <div className="p-2 rounded-full bg-safe/20">
                          <CheckCircle2 className="h-6 w-6 text-safe" />
                        </div>
                        <div>
                          <p className="font-semibold text-safe">Correct!</p>
                          <p className="text-sm text-muted-foreground">
                            You earned +{selectedSimulation.points} XP
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="p-2 rounded-full bg-dangerous/20">
                          <XCircle className="h-6 w-6 text-dangerous" />
                        </div>
                        <div>
                          <p className="font-semibold text-dangerous">Incorrect</p>
                          <p className="text-sm text-muted-foreground">
                            This was actually {selectedSimulation.isScam ? "a scam" : "legitimate"}. +5 XP for trying.
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Explanation */}
                <div className="p-4 rounded-xl bg-secondary/50 border border-border">
                  <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    Explanation
                  </h4>
                  <p className="text-sm text-muted-foreground mb-4">
                    {selectedSimulation.explanation}
                  </p>

                  {selectedSimulation.redFlags.length > 0 && (
                    <>
                      <h5 className="font-medium text-foreground mb-2 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-suspicious" />
                        Red Flags to Notice
                      </h5>
                      <ul className="space-y-2">
                        {selectedSimulation.redFlags.map((flag, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                            <XCircle className="h-4 w-4 text-dangerous mt-0.5 shrink-0" />
                            {flag}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>

                <Button onClick={resetSimulation} className="w-full">
                  Continue Training
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Simulation List View
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Target className="h-6 w-6 text-primary" />
            Training Simulations
          </h2>
          <p className="text-muted-foreground mt-1">
            Test your skills with realistic scam scenarios
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-primary">{completedSimulations.length}/{SIMULATIONS.length}</p>
          <p className="text-xs text-muted-foreground">Completed</p>
        </div>
      </div>

      {/* Difficulty Filters */}
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline" className={difficultyColors.beginner}>
          Beginner - 50 XP
        </Badge>
        <Badge variant="outline" className={difficultyColors.intermediate}>
          Intermediate - 75 XP
        </Badge>
        <Badge variant="outline" className={difficultyColors.advanced}>
          Advanced - 100 XP
        </Badge>
      </div>

      {/* Simulation Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SIMULATIONS.map((sim) => {
          const Icon = typeIcons[sim.type];
          const isCompleted = completedSimulations.includes(sim.id);

          return (
            <Card
              key={sim.id}
              className={`bg-card border-border transition-all cursor-pointer hover:border-primary/50 ${
                isCompleted ? "opacity-75" : ""
              }`}
              onClick={() => setSelectedSimulation(sim)}
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="p-2 rounded-lg bg-secondary">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  {isCompleted && (
                    <div className="p-1.5 rounded-full bg-safe/10">
                      <CheckCircle2 className="h-4 w-4 text-safe" />
                    </div>
                  )}
                </div>
                
                <h3 className="font-semibold text-foreground mb-1">{sim.title}</h3>
                
                <div className="flex items-center gap-2 mt-3">
                  <Badge variant="outline" className={`text-xs ${difficultyColors[sim.difficulty]}`}>
                    {sim.difficulty}
                  </Badge>
                  <Badge variant="outline" className="text-xs bg-secondary border-border">
                    <Trophy className="h-3 w-3 mr-1 text-suspicious" />
                    {sim.points} XP
                  </Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Progress Card */}
      <Card className="bg-gradient-to-r from-primary/5 via-card to-primary/5 border-primary/20">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">Your Progress</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Complete all simulations to earn the Educator badge
              </p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-primary">
                {Math.round((completedSimulations.length / SIMULATIONS.length) * 100)}%
              </p>
              <p className="text-xs text-muted-foreground">Complete</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
