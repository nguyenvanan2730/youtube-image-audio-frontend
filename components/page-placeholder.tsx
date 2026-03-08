"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface PagePlaceholderProps {
  title: string;
  description: string;
  icon: string;
  features: string[];
  nextStep?: {
    label: string;
    href: string;
  };
}

export function PagePlaceholder({
  title,
  description,
  icon,
  features,
  nextStep,
}: PagePlaceholderProps) {
  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">{icon}</div>
          <h1 className="text-3xl font-bold text-foreground mb-2">{title}</h1>
          <p className="text-muted-foreground">{description}</p>
        </div>

        {/* Status Alert */}
        <Alert className="mb-8 bg-yellow-50 border-yellow-200">
          <AlertDescription className="text-yellow-800">
            🚧 This page is under construction. The interface will be implemented in
            the next development phase.
          </AlertDescription>
        </Alert>

        {/* Planned Features */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Planned Features</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {features.map((feature, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span className="text-primary mt-1">✓</span>
                  <span className="text-muted-foreground">{feature}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Next Step */}
        {nextStep && (
          <div className="text-center">
            <Button size="lg" onClick={() => (window.location.href = nextStep.href)}>
              {nextStep.label} →
            </Button>
          </div>
        )}

        {/* Implementation Note */}
        <Card className="mt-8 bg-primary/10 border-primary/30">
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">
              <strong>Developer Note:</strong> This is a placeholder page. The
              actual implementation will include the full UI as specified in the
              design documents. Backend API endpoints are ready to be integrated.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
