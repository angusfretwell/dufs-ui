"use client";

import * as DialogPrimitive from "@ui-sdk/react/dialog";
import type * as React from "react";

import { cn } from "@/lib/utils";

export function Dialog(
  props: React.ComponentProps<typeof DialogPrimitive.Dialog>,
) {
  return <DialogPrimitive.Dialog {...props} />;
}

export function DialogBackdrop({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.DialogBackdrop>) {
  return (
    <DialogPrimitive.DialogBackdrop
      className={cn(
        "fixed inset-0 size-full bg-black/32 backdrop-blur-sm transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

export function DialogViewport({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.DialogViewport>) {
  return (
    <DialogPrimitive.DialogViewport
      className={cn(
        "fixed inset-0 flex size-full max-h-none max-w-none flex-col items-center justify-center border-0 bg-transparent",
        className,
      )}
      {...props}
    />
  );
}

export function DialogContent({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.DialogContent>) {
  return (
    <DialogPrimitive.DialogContent
      className={cn(
        "bg-popover text-popover-foreground ease-snappy relative flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border shadow-lg/5 transition-[scale,opacity] duration-200 outline-none not-dark:bg-clip-padding data-ending-style:scale-98 data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:scale-98 data-starting-style:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

export function DialogTitle(
  props: React.ComponentProps<typeof DialogPrimitive.DialogTitle>,
) {
  return <DialogPrimitive.DialogTitle {...props} />;
}

export function DialogDescription(
  props: React.ComponentProps<typeof DialogPrimitive.DialogDescription>,
) {
  return <DialogPrimitive.DialogDescription {...props} />;
}

export function DialogClose(
  props: React.ComponentProps<typeof DialogPrimitive.DialogClose>,
) {
  return <DialogPrimitive.DialogClose {...props} />;
}
