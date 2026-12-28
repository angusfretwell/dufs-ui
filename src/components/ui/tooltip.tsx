"use client";

import * as TooltipPrimitive from "@ui-sdk/react/tooltip";
import type * as React from "react";

import { cn } from "@/lib/utils";

export function Tooltip({
  delay = 400,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Tooltip>) {
  return <TooltipPrimitive.Tooltip delay={delay} {...props} />;
}

export function TooltipTrigger(
  props: React.ComponentProps<typeof TooltipPrimitive.TooltipTrigger>,
) {
  return <TooltipPrimitive.TooltipTrigger {...props} />;
}

export function TooltipContent({
  className,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.TooltipContent>) {
  return (
    <TooltipPrimitive.TooltipContent
      className={cn(
        "bg-popover text-popover-foreground max-w-(--available-width) origin-(--transform-origin) overflow-visible rounded-md border px-2 py-1 text-xs text-balance shadow-md/5 transition-[scale,opacity] not-dark:bg-clip-padding before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-md)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] data-ending-style:scale-98 data-ending-style:opacity-0 data-instant:transition-none data-starting-style:scale-98 data-starting-style:opacity-0 dark:before:shadow-[0_-1px_--theme(--color-white/6%)]",
        className,
      )}
      {...props}
    />
  );
}
