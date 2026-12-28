"use client";

import * as MenuPrimitive from "@ui-sdk/react/menu";
import type * as React from "react";

import { cn } from "@/lib/utils";

const itemClassName =
  "text-foreground data-highlighted:bg-accent data-highlighted:text-accent-foreground min-h-8 cursor-default items-center gap-2 rounded-sm py-1 text-base outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-64 sm:min-h-7 sm:text-sm [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4";

export function Menu(props: React.ComponentProps<typeof MenuPrimitive.Menu>) {
  return <MenuPrimitive.Menu {...props} />;
}

export function MenuTrigger(
  props: React.ComponentProps<typeof MenuPrimitive.MenuTrigger>,
) {
  return <MenuPrimitive.MenuTrigger {...props} />;
}

export function MenuContextTrigger(
  props: React.ComponentProps<typeof MenuPrimitive.MenuContextTrigger>,
) {
  return <MenuPrimitive.MenuContextTrigger {...props} />;
}

export function MenuContent({
  children,
  className,
  sideOffset = 4,
  align = "center",
  ...props
}: Omit<React.ComponentProps<typeof MenuPrimitive.MenuContent>, "children"> & {
  children?: React.ReactNode;
}) {
  return (
    <MenuPrimitive.MenuContent
      align={align}
      className={cn(
        "bg-popover text-popover-foreground origin-(--transform-origin) overflow-visible rounded-lg border shadow-lg/5 outline-none [--list-height:var(--available-height)] not-dark:bg-clip-padding not-[[class*='w-']]:min-w-32 before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-lg)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] dark:before:shadow-[0_-1px_--theme(--color-white/6%)]",
        className,
      )}
      sideOffset={sideOffset}
      {...props}
    >
      <div className="max-h-(--list-height) w-full overflow-y-auto p-1">
        {children}
      </div>
    </MenuPrimitive.MenuContent>
  );
}

export function MenuItem({
  className,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuItem>) {
  return (
    <MenuPrimitive.MenuItem
      className={cn(
        itemClassName,
        "data-destructive:text-destructive-foreground flex px-2 [&>svg]:-mx-0.5 [&>svg:not([class*='opacity-'])]:opacity-80",
        className,
      )}
      {...props}
    />
  );
}

export function MenuRadioGroup<T extends string>(
  props: React.ComponentProps<typeof MenuPrimitive.MenuRadioGroup<T>>,
) {
  return <MenuPrimitive.MenuRadioGroup {...props} />;
}

export function MenuRadioItem({
  className,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof MenuPrimitive.MenuRadioItem>,
  "children"
> & {
  children?: React.ReactNode;
}) {
  return (
    <MenuPrimitive.MenuRadioItem
      className={cn(
        itemClassName,
        "grid grid-cols-[.75rem_1fr] ps-2 pe-4",
        className,
      )}
      {...props}
    >
      <MenuPrimitive.MenuItemIndicator className="col-start-1 -ms-0.5">
        <svg
          aria-hidden="true"
          fill="none"
          height="24"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
          width="24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M5.252 12.7 10.2 18.63 18.748 5.37" />
        </svg>
      </MenuPrimitive.MenuItemIndicator>
      <span className="col-start-2">{children}</span>
    </MenuPrimitive.MenuRadioItem>
  );
}

export function MenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuSeparator>) {
  return (
    <MenuPrimitive.MenuSeparator
      className={cn("bg-border mx-2 my-1 h-px", className)}
      {...props}
    />
  );
}
