"use client";

import { useState } from "react";
import { 
  Search, Link2, MessageSquare, Shield, ShieldCheck, ShieldAlert, ShieldX,
  AlertTriangle, CheckCircle2, XCircle, Info, Lock, Unlock, Globe,
  Activity, Database, Flag, ScanText, Languages, MapPinned
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { scanUrl, scanMessage, reportToRegistry, type ScanResult } from "@/lib/phishing-scanner";
import { PrivacyFog } from "./privacy-fog";

interface ScannerProps {
  onScanComplete: (points: number, earnedBadge?: boolean) => void;
}

export function Scanner({ onScanComplete }: ScannerProps) {
  const [scanType, setScanType] = useState<"url" | "message" | "ocr">("url");
  const [input, setInput] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [reported, setReported] = useState(false);
  const [showPrivacyFog, setShowPrivacyFog] = useState(false);
  
  const handleReportThreat = () => {
    if (input && result && result.riskLevel !== "safe") {
      reportToRegistry(input);
      setReported(true);
    }
  };
  
  const handlePrivacyFogComplete = (points: number, earnedBadge: boolean) => {
    setShowPrivacyFog(false);
    onScanComplete(points, earnedBadge);
  };
  
  const handlePrivacyFogDismiss = () => {
    setShowPrivacyFog(false);
    // Still award some points for recognizing danger
    onScanComplete(5);
  };

  const handleScan = async () => {
    if (!input.trim()) return;
    
    setIsScanning(true);
    setReported(false);
    
    // Simulate multi-stage scanning for UX
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const scanResult = scanType === "url" ? await scanUrl(input) : await scanMessage(input);
    setResult(scanResult);
    setIsScanning(false);
    
    // If dangerous, trigger Privacy Fog with Active Learning challenge
    if (scanResult.riskLevel === "dangerous" && scanResult.redFlags.length >= 2) {
      setShowPrivacyFog(true);
      // Don't award points yet - they'll be awarded after Privacy Fog challenge
    } else {
      // Award points for scanning
      const pointsEarned = scanResult.riskLevel === "dangerous" ? 20 : 10;
      onScanComplete(pointsEarned);
    }
  };

  const getRiskIcon = (level: string) => {
    switch (level) {
      case "safe":
        return <ShieldCheck className="h-16 w-16 text-safe" />;
      case "suspicious":
        return <ShieldAlert className="h-16 w-16 text-suspicious" />;
      case "dangerous":
        return <ShieldX className="h-16 w-16 text-dangerous" />;
      default:
        return <Shield className="h-16 w-16 text-muted-foreground" />;
    }
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case "safe": return "text-safe";
      case "suspicious": return "text-suspicious";
      case "dangerous": return "text-dangerous";
      default: return "text-muted-foreground";
    }
  };

  const getRiskBg = (level: string) => {
    switch (level) {
      case "safe": return "bg-safe/10 border-safe/30";
      case "suspicious": return "bg-suspicious/10 border-suspicious/30";
      case "dangerous": return "bg-dangerous/10 border-dangerous/30";
      default: return "bg-secondary border-border";
    }
  };

  const exampleUrls = [
    "https://www.google.com",
    "http://paypa1-secure-login.tk/verify",
    "amaz0n-customer-support.xyz/claim-prize"
  ];

  const exampleMessages = [
    "Your Amazon package has been delivered to locker #A123",
    "URGENT: Your bank account will be blocked! Click here: http://sbi-kyc.tk/update Share OTP immediately!",
    "Ungal EB bill update seiya illai endral current cut seiyapadum. Click: tneb-bill-help.top"
  ];

  const exampleOcrTexts = [
    "[OCR] MAGALIR URIMAI THOGAI FINAL APPROVAL. OTP share pannunga to activate beneficiary account.",
    "[OCR] UPI REFUND RECEIVED. To claim, approve collect request from unknown@upi",
    "[OCR] Dear customer, your Canara netbanking blocked. Verify KYC at canara-safe-verify.top"
  ];

  return (
    <>
      {/* Privacy Fog - Intercepts dangerous links */}
      {showPrivacyFog && result && (
        <PrivacyFog
          result={result}
          url={input}
          onComplete={handlePrivacyFogComplete}
          onDismiss={handlePrivacyFogDismiss}
        />
      )}
      
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Scanner Input */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <Search className="h-5 w-5 text-primary" />
            Threat Scanner
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={scanType} onValueChange={(v) => { setScanType(v as "url" | "message" | "ocr"); setResult(null); }}>
            <TabsList className="grid grid-cols-3 w-full max-w-md">
              <TabsTrigger value="url" className="gap-2">
                <Link2 className="h-4 w-4" />
                URL
              </TabsTrigger>
              <TabsTrigger value="message" className="gap-2">
                <MessageSquare className="h-4 w-4" />
                Message
              </TabsTrigger>
              <TabsTrigger value="ocr" className="gap-2">
                <ScanText className="h-4 w-4" />
                OCR Text
              </TabsTrigger>
            </TabsList>

            <TabsContent value="url" className="space-y-4 mt-4">
              <div>
                <Textarea
                  placeholder="Paste a suspicious URL here (e.g., http://paypa1-secure.tk/login)"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="min-h-[100px] font-mono text-sm bg-input border-border"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="text-xs text-muted-foreground">Try:</span>
                {exampleUrls.map((url, i) => (
                  <button
                    key={i}
                    onClick={() => setInput(url)}
                    className="text-xs px-2 py-1 rounded bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors font-mono truncate max-w-[200px]"
                  >
                    {url}
                  </button>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="message" className="space-y-4 mt-4">
              <div>
                <Textarea
                  placeholder="Paste a suspicious SMS or email message here..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="min-h-[120px] bg-input border-border"
                />
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-xs text-muted-foreground">Try examples:</span>
                <div className="flex flex-wrap gap-2">
                  {exampleMessages.map((msg, i) => (
                    <button
                      key={i}
                      onClick={() => setInput(msg)}
                      className="text-xs px-2 py-1 rounded bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors text-left truncate max-w-[250px]"
                    >
                      {msg.slice(0, 40)}...
                    </button>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="ocr" className="space-y-4 mt-4">
              <div>
                <Textarea
                  placeholder="Paste OCR extracted text from screenshot/image/QR message..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="min-h-[120px] bg-input border-border"
                />
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-xs text-muted-foreground">Try OCR examples:</span>
                <div className="flex flex-wrap gap-2">
                  {exampleOcrTexts.map((msg, i) => (
                    <button
                      key={i}
                      onClick={() => setInput(msg)}
                      className="text-xs px-2 py-1 rounded bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors text-left truncate max-w-[280px]"
                    >
                      {msg.slice(0, 55)}...
                    </button>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <Button 
            onClick={handleScan} 
            disabled={!input.trim() || isScanning}
            className="w-full sm:w-auto"
            size="lg"
          >
            {isScanning ? (
              <>
                <div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-2" />
                Analyzing...
              </>
            ) : (
              <>
                <Shield className="h-4 w-4 mr-2" />
                Scan for Threats
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Scan Result */}
      {result && (
        <Card className={`border ${getRiskBg(result.riskLevel)}`}>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-6">
              {/* Risk Level */}
              <div className="flex flex-col items-center justify-center p-6 rounded-xl bg-background/50 min-w-[200px]">
                {getRiskIcon(result.riskLevel)}
                <h3 className={`text-2xl font-bold mt-4 uppercase ${getRiskColor(result.riskLevel)}`}>
                  {result.riskLevel}
                </h3>
                <div className="mt-4 w-full">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>Risk Score</span>
                    <span className={getRiskColor(result.riskLevel)}>{100 - result.score}%</span>
                  </div>
                  <Progress 
                    value={100 - result.score} 
                    className={`h-2 ${result.riskLevel === "safe" ? "[&>div]:bg-safe" : result.riskLevel === "suspicious" ? "[&>div]:bg-suspicious" : "[&>div]:bg-dangerous"}`}
                  />
                </div>
              </div>

              {/* Details */}
              <div className="flex-1 space-y-4">
                {/* Flags */}
                {result.flags.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-suspicious" />
                      Warning Flags Detected
                    </h4>
                    <ul className="space-y-1">
                      {result.flags.map((flag, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <XCircle className="h-4 w-4 text-dangerous mt-0.5 shrink-0" />
                          {flag}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Recommendations */}
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                    <Info className="h-4 w-4 text-primary" />
                    Recommendations
                  </h4>
                  <ul className="space-y-1">
                    {result.recommendations.map((rec, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="h-4 w-4 text-safe mt-0.5 shrink-0" />
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Technical Details */}
                <div className="pt-4 border-t border-border">
                  <h4 className="text-sm font-semibold text-foreground mb-3">Technical Analysis</h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground capitalize">
                        Channel: {result.details.channel}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {result.details.hasHttps ? (
                        <Lock className="h-4 w-4 text-safe" />
                      ) : (
                        <Unlock className="h-4 w-4 text-dangerous" />
                      )}
                      <span className="text-muted-foreground">
                        {result.details.hasHttps ? "HTTPS Secured" : "No HTTPS"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        {result.details.typosquatting ? "Typosquatting detected" : "Domain OK"}
                      </span>
                    </div>

                    {result.details.dialectAnalysis?.hasTanglish && (
                      <div className="flex items-center gap-2 col-span-2">
                        <Languages className="h-4 w-4 text-suspicious" />
                        <span className="text-muted-foreground">
                          Tanglish pattern detected ({Math.round(result.details.dialectAnalysis.confidence * 100)}% confidence)
                        </span>
                      </div>
                    )}

                    {result.details.archetypes.length > 0 && (
                      <div className="col-span-2">
                        <span className="text-xs text-muted-foreground">Detected Archetypes:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {result.details.archetypes.map((type, i) => (
                            <span key={i} className="text-xs px-2 py-0.5 rounded bg-suspicious/10 text-suspicious uppercase tracking-wide">
                              {type.replace(/-/g, " ")}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* Advanced: Entropy Analysis */}
                    {scanType === "url" && result.details.entropyAnalysis && (
                      <div className="col-span-2 p-3 rounded-lg bg-secondary/50 border border-border">
                        <div className="flex items-center gap-2 mb-2">
                          <Activity className={`h-4 w-4 ${
                            result.details.entropyAnalysis.riskIndicator === 'critical' ? 'text-dangerous' :
                            result.details.entropyAnalysis.riskIndicator === 'high' ? 'text-suspicious' :
                            'text-primary'
                          }`} />
                          <span className="text-sm font-medium text-foreground">
                            Entropy Analysis (Shannon)
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                          <div>
                            <span className="block font-mono text-foreground">
                              {result.details.entropyAnalysis.overallEntropy.toFixed(2)}
                            </span>
                            <span>Overall H</span>
                          </div>
                          <div>
                            <span className="block font-mono text-foreground">
                              {result.details.entropyAnalysis.subdomainEntropy.toFixed(2)}
                            </span>
                            <span>Subdomain H</span>
                          </div>
                          <div>
                            <span className={`block font-mono uppercase ${
                              result.details.entropyAnalysis.riskIndicator === 'critical' ? 'text-dangerous' :
                              result.details.entropyAnalysis.riskIndicator === 'high' ? 'text-suspicious' :
                              result.details.entropyAnalysis.riskIndicator === 'medium' ? 'text-accent' :
                              'text-safe'
                            }`}>
                              {result.details.entropyAnalysis.riskIndicator}
                            </span>
                            <span>Risk Level</span>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2 italic">
                          {result.details.entropyAnalysis.explanation}
                        </p>
                      </div>
                    )}
                    {/* Advanced: Threat Registry */}
                    <div className="flex items-center gap-2">
                      <Database className={`h-4 w-4 ${result.details.threatIntelMatch ? "text-dangerous" : "text-safe"}`} />
                      <span className="text-muted-foreground">
                        {result.details.threatIntelMatch ? "VICT Registry Match" : "Not in Registry"}
                      </span>
                    </div>

                    {result.details.communityAlert && (
                      <div className="col-span-2 p-3 rounded-lg bg-primary/5 border border-primary/20">
                        <div className="flex items-center gap-2 mb-1">
                          <MapPinned className="h-4 w-4 text-primary" />
                          <span className="text-sm font-medium text-foreground">Regional Alert: {result.details.communityAlert.campaign}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {result.details.communityAlert.zone} · {result.details.communityAlert.reportsLast24h} reports in 24h · Severity: {result.details.communityAlert.severity}
                        </p>
                      </div>
                    )}
                  </div>
                  {result.details.suspiciousKeywords.length > 0 && (
                    <div className="mt-3">
                      <span className="text-xs text-muted-foreground">Suspicious Keywords: </span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {result.details.suspiciousKeywords.slice(0, 5).map((kw, i) => (
                          <span key={i} className="text-xs px-2 py-0.5 rounded bg-dangerous/10 text-dangerous">
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Report to VICT Registry */}
                {result.riskLevel !== "safe" && (
                  <div className="pt-4 border-t border-border">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={handleReportThreat}
                      disabled={reported}
                      className="gap-2"
                    >
                      <Flag className="h-4 w-4" />
                      {reported ? "Reported to VICT Registry" : "Report to Community Registry"}
                    </Button>
                    <p className="text-xs text-muted-foreground mt-2">
                      Help protect others by contributing to the VICT Threat Intelligence network
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Points Earned */}
            <div className="mt-6 pt-4 border-t border-border flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Points earned for this scan</span>
              <span className="text-primary font-bold">+{result.riskLevel === "dangerous" ? 20 : 10} XP</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tips Section */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground text-lg">Quick Tips</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div className="flex gap-3">
              <Lock className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="font-medium text-foreground">Check for HTTPS</p>
                <p className="text-muted-foreground">Legitimate sites use secure connections</p>
              </div>
            </div>
            <div className="flex gap-3">
              <AlertTriangle className="h-5 w-5 text-suspicious shrink-0" />
              <div>
                <p className="font-medium text-foreground">Watch for Urgency</p>
                <p className="text-muted-foreground">Scammers create false time pressure</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Globe className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="font-medium text-foreground">Verify Domains</p>
                <p className="text-muted-foreground">Look for misspellings like "g00gle"</p>
              </div>
            </div>
            <div className="flex gap-3">
              <ShieldX className="h-5 w-5 text-dangerous shrink-0" />
              <div>
                <p className="font-medium text-foreground">Never Share OTP</p>
                <p className="text-muted-foreground">Banks never ask for OTP via links</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
    </>
  );
}
