"use client";

import * as SegmentedControlPrimitive from "@ui-sdk/react/segmented-control";
import * as React from "react";

import { cn } from "@/lib/utils";

type SegmentedControlSize = "default" | "lg" | "sm";

const sizeClassNames: Record<SegmentedControlSize, string> = {
  default: "h-8.5 px-[calc(--spacing(2.5)-1px)] sm:h-7.5",
  lg: "h-9.5 px-[calc(--spacing(3)-1px)] sm:h-8.5",
  sm: "h-7.5 px-[calc(--spacing(2)-1px)] sm:h-6.5",
};

const SizeContext = React.createContext<SegmentedControlSize>("default");

export function SegmentedControl<T extends string>({
  className,
  children,
  size = "default",
  ...props
}: Omit<
  React.ComponentProps<typeof SegmentedControlPrimitive.SegmentedControl<T>>,
  "children"
> & {
  children?: React.ReactNode;
  size?: SegmentedControlSize;
}) {
  return (
    <SizeContext value={size}>
      <SegmentedControlPrimitive.SegmentedControl
        className={cn(
          "bg-muted relative z-0 flex w-fit items-center justify-center gap-0.5 rounded-lg p-0.5",
          className,
        )}
        {...props}
      >
        <SegmentedControlPrimitive.SegmentedControlIndicator className="bg-background dark:bg-input pointer-events-none absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-1 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-md shadow-sm/5 transition-[top,left,width,height] duration-200 ease-in-out not-data-visible:hidden data-[activation-direction=none]:transition-none motion-reduce:transition-none" />
        {children}
      </SegmentedControlPrimitive.SegmentedControl>
    </SizeContext>
  );
}

export function SegmentedControlItem({
  className,
  ...props
}: React.ComponentProps<
  typeof SegmentedControlPrimitive.SegmentedControlItem
>) {
  return (
    <SegmentedControlPrimitive.SegmentedControlItem
      className={cn(
        "text-muted-foreground/72 hover:text-muted-foreground focus-visible:outline-ring data-checked:text-foreground relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-transparent text-base font-medium whitespace-nowrap outline-2 outline-transparent transition-[color,outline-color] select-none data-disabled:pointer-events-none data-disabled:opacity-64 sm:text-sm [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0 [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4",
        sizeClassNames[React.use(SizeContext)],
        className,
      )}
      {...props}
    />
  );
}
