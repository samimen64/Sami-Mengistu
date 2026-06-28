import React from "react";
import * as Icons from "lucide-react";

interface LucideIconProps {
  name: string;
  className?: string;
  size?: number;
}

export function LucideIcon({ name, className = "", size = 20 }: LucideIconProps) {
  // Safe lookup for standard icons in lucide-react
  const IconComponent = (Icons as any)[name];

  if (!IconComponent) {
    // Return a default fallback icon
    return <Icons.HelpCircle className={className} size={size} />;
  }

  return <IconComponent className={className} size={size} />;
}
