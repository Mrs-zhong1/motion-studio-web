"use client";

import React, { useState } from "react";
import { tactileSound } from "@/lib/motion/TactileSoundEngine";
import {
  useOptionalWhiteboard,
  type EditableSlotKind,
} from "@/lib/whiteboard";
import { cn } from "@/lib/utils";

export interface EditableSlotProps {
  id: string;
  kind: EditableSlotKind;
  label: string;
  className?: string;
  children: React.ReactNode;
  inlineTextField?: "brandName" | "heroTitle" | "heroSubtitle" | "ctaText";
}

export function EditableSlot({
  id,
  kind,
  label,
  className,
  children,
  inlineTextField,
}: EditableSlotProps) {
  const wb = useOptionalWhiteboard();
  const [hovered, setHovered] = useState(false);

  // Zero visual or DOM overhead in preview mode or outside WhiteboardProvider.
  if (!wb || wb.mode !== "edit") {
    return <>{children}</>;
  }

  const isSelected = wb.selectedSlot?.id === id;
  const showBadge = hovered || isSelected;
  const isStage = kind === "stage";

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    // Prevent links/buttons inside the slot from navigating while selecting in edit mode.
    if (kind === "cta" || kind === "brand") {
      e.preventDefault();
    }
    const rect = e.currentTarget.getBoundingClientRect();
    tactileSound.playClick();
    wb.selectSlot({
      id,
      kind,
      label,
      rect: {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      },
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      tactileSound.playClick();
      wb.selectSlot({
        id,
        kind,
        label,
        rect: {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        },
      });
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${label} · 点击编辑`}
      data-editable-slot={id}
      data-slot-kind={kind}
      data-inline-field={inlineTextField ?? ""}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => {
        setHovered(true);
        tactileSound.playHover();
      }}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        "relative cursor-pointer rounded-md transition-[outline-color,box-shadow] duration-150 focus:outline-none",
        className
      )}
      style={{
        outline: isSelected
          ? "2px solid #38BDF8"
          : hovered
            ? "1.5px dashed #38BDF8"
            : "1px dashed rgba(56, 189, 248, 0.22)",
        outlineOffset: isStage ? "-2px" : "3px",
        boxShadow: isSelected
          ? "0 0 0 4px rgba(56, 189, 248, 0.16)"
          : "none",
      }}
    >
      {showBadge && (
        <span
          className={cn(
            "pointer-events-none absolute z-[65] inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-tight tracking-tight whitespace-nowrap shadow-lg select-none",
            isStage ? "top-3 left-3" : "-top-3 left-2",
            isSelected
              ? "bg-[#38BDF8] text-[#050811]"
              : "border border-[#38BDF8]/70 bg-[#0A0F1A]/95 text-[#38BDF8]"
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isSelected ? "bg-[#050811]" : "bg-[#38BDF8]"
            )}
          />
          {isSelected ? `${label} · 正在编辑` : `${label} · 点击编辑`}
        </span>
      )}
      {children}
    </div>
  );
}
