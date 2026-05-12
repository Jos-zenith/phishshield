"use client";

import { Shield, Menu, X, Trophy, Zap } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface HeaderProps {
  currentView: string;
  onNavigate: (view: string) => void;
  points: number;
  level: number;
}

export function Header({ currentView, onNavigate, points, level }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: "dashboard", label: "Dashboard" },
    { id: "scanner", label: "Sentinel" },
    { id: "simulations", label: "Train" },
    { id: "leaderboard", label: "Leaderboard" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link 
            href="#" 
            onClick={() => onNavigate("dashboard")}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <Shield className="h-8 w-8 text-primary" />
              <div className="absolute inset-0 h-8 w-8 animate-pulse text-primary opacity-50 blur-sm">
                <Shield className="h-8 w-8" />
              </div>
            </div>
            <span className="text-xl font-bold tracking-tight">
              <span className="text-primary">VICT</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Button
                key={item.id}
                variant={currentView === item.id ? "secondary" : "ghost"}
                size="sm"
                onClick={() => onNavigate(item.id)}
                className="text-sm"
              >
                {item.label}
              </Button>
            ))}
          </nav>

          {/* Stats & CTA */}
          <div className="flex items-center gap-4">
            {/* Points Display */}
            <div className="hidden sm:flex items-center gap-3 text-sm">
              <div className="flex items-center gap-1.5 bg-secondary px-3 py-1.5 rounded-full">
                <Zap className="h-4 w-4 text-primary" />
                <span className="font-semibold text-foreground">{points.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-1.5 bg-secondary px-3 py-1.5 rounded-full">
                <Trophy className="h-4 w-4 text-suspicious" />
                <span className="font-semibold text-foreground">Lv.{level}</span>
              </div>
            </div>

            {/* Mobile Menu Toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <nav className="md:hidden py-4 border-t border-border">
            <div className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Button
                  key={item.id}
                  variant={currentView === item.id ? "secondary" : "ghost"}
                  className="justify-start"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                >
                  {item.label}
                </Button>
              ))}
              {/* Mobile Stats */}
              <div className="flex items-center gap-3 mt-4 pt-4 border-t border-border">
                <div className="flex items-center gap-1.5 bg-secondary px-3 py-1.5 rounded-full">
                  <Zap className="h-4 w-4 text-primary" />
                  <span className="font-semibold">{points.toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-secondary px-3 py-1.5 rounded-full">
                  <Trophy className="h-4 w-4 text-suspicious" />
                  <span className="font-semibold">Lv.{level}</span>
                </div>
              </div>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
