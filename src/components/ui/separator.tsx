import * as SeparatorPrimitive from "@ui-sdk/react/separator";
import type * as React from "react";

import { cn } from "@/lib/utils";

export function Separator({
  className,
  ...props
}: React.ComponentProps<typeof SeparatorPrimitive.Separator>) {
  return (
    <SeparatorPrimitive.Separator
      className={cn(
        "bg-border shrink-0 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:not-[[class^='h-']]:not-[[class*='_h-']]:self-stretch",
        className,
      )}
      {...props}
    />
  );
}
