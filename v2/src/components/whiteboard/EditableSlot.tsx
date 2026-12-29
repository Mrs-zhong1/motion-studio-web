"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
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

interface DragState {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
  moved: boolean;
  lastX: number;
  lastY: number;
}

const DRAG_THRESHOLD_PX = 4;
const SNAP_X_THRESHOLD_PX = 6;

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
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isEditingText, setIsEditingText] = useState(false);

  const slotRef = useRef<HTMLDivElement | null>(null);
  const editRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const justDraggedRef = useRef(false);
  const cancelledEditRef = useRef(false);

  const mode = wb?.mode ?? "preview";
  const isEditMode = wb !== null && mode === "edit";
  const isStage = kind === "stage";
  const isDraggable = isEditMode && !isStage && !isEditingText;

  // Exit inline text editing if user switches back to preview mode
  useEffect(() => {
    if (!isEditMode && isEditingText) {
      setIsEditingText(false);
    }
  }, [isEditMode, isEditingText]);

  // Focus & select inline editable content when entering inline edit mode
  useEffect(() => {
    if (!isEditingText || !editRef.current || !wb || !inlineTextField) return;
    const el = editRef.current;
    el.textContent = wb.config[inlineTextField] ?? "";
    el.focus();

    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    } catch {
      // Ignore selection API errors in headless browsers
    }
  }, [isEditingText, wb, inlineTextField]);

  const selectThisSlot = useCallback(
    (element: HTMLElement | null) => {
      if (!wb) return;
      const rect = element?.getBoundingClientRect();
      tactileSound.playClick();
      wb.selectSlot({
        id,
        kind,
        label,
        rect: rect
          ? {
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
            }
          : undefined,
      });
    },
    [wb, id, kind, label]
  );

  const commitInlineEdit = useCallback(() => {
    if (!wb || !inlineTextField || !editRef.current) {
      setIsEditingText(false);
      return;
    }
    if (cancelledEditRef.current) {
      cancelledEditRef.current = false;
      setIsEditingText(false);
      return;
    }
    const rawText = editRef.current.innerText ?? editRef.current.textContent ?? "";
    const nextText = rawText.replace(/\r\n/g, "\n").trim();
    const prevText = wb.config[inlineTextField] ?? "";
    if (nextText !== prevText && nextText.length > 0) {
      wb.updateConfig({ [inlineTextField]: nextText });
      tactileSound.playChime();
    }
    setIsEditingText(false);
  }, [wb, inlineTextField]);

  // Outside WhiteboardProvider: zero overhead passthrough
  if (!wb) {
    return <>{children}</>;
  }

  const transform = wb.getNodeTransform(id);

  // Hidden slots are removed in preview mode
  if (transform.hidden && !isEditMode) {
    return null;
  }

  const activeX = dragPos ? dragPos.x : transform.x;
  const activeY = dragPos ? dragPos.y : transform.y;
  const activeScale = transform.scale;
  const isSnappedCenterX = isDragging && activeX === 0;

  const baseTransformStyle: React.CSSProperties = {
    transform: `translate3d(${activeX}px, ${activeY}px, 0) scale(${activeScale})`,
    transformOrigin: "center center",
    ...(transform.fontSize ? { fontSize: `${transform.fontSize}px` } : {}),
    ...(transform.color ? { color: transform.color } : {}),
    ...(transform.zIndex !== undefined ? { zIndex: transform.zIndex } : {}),
  };

  // Preview mode: apply persisted nodeTransform cleanly with zero edit chrome
  if (!isEditMode) {
    const previewOpacity =
      typeof transform.opacity === "number" && transform.opacity !== 1
        ? transform.opacity
        : undefined;

    return (
      <div
        data-wb-slot={id}
        data-slot-kind={kind}
        className={className}
        style={{
          ...baseTransformStyle,
          ...(previewOpacity !== undefined ? { opacity: previewOpacity } : {}),
        }}
      >
        {children}
      </div>
    );
  }

  const isSelected = wb.selectedSlot?.id === id;
  const isHidden = Boolean(transform.hidden);
  const showBadge = hovered || isSelected || isHidden || isDragging;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggable || e.button !== 0) return;
    e.stopPropagation();

    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: transform.x,
      originY: transform.y,
      moved: false,
      lastX: transform.x,
      lastY: transform.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;

    if (!drag.moved) {
      if (Math.hypot(dx, dy) <= DRAG_THRESHOLD_PX) return;
      drag.moved = true;
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
    }

    let nextX = Math.round(drag.originX + dx);
    const nextY = Math.round(drag.originY + dy);
    if (Math.abs(nextX) < SNAP_X_THRESHOLD_PX) {
      nextX = 0;
    }

    drag.lastX = nextX;
    drag.lastY = nextY;
    setDragPos({ x: nextX, y: nextY });
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;

    if (drag.moved) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore capture release errors
      }

      justDraggedRef.current = true;
      window.setTimeout(() => {
        justDraggedRef.current = false;
      }, 0);

      setIsDragging(false);
      setDragPos(null);

      if (drag.lastX !== drag.originX || drag.lastY !== drag.originY) {
        wb.updateNodeTransform(id, { x: drag.lastX, y: drag.lastY });
      }
      selectThisSlot(e.currentTarget);
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (justDraggedRef.current || isEditingText) return;
    // Prevent links/buttons inside the slot from navigating while selecting in edit mode.
    if (kind === "cta" || kind === "brand") {
      e.preventDefault();
    }
    selectThisSlot(e.currentTarget);
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!inlineTextField || !isEditMode) return;
    e.stopPropagation();
    e.preventDefault();
    cancelledEditRef.current = false;
    selectThisSlot(e.currentTarget);
    setIsEditingText(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isEditingText) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      selectThisSlot(e.currentTarget);
    }
  };

  const handleInlineKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      cancelledEditRef.current = true;
      setIsEditingText(false);
      return;
    }
    if (e.key === "Enter" && (!e.shiftKey || inlineTextField !== "heroSubtitle")) {
      e.preventDefault();
      commitInlineEdit();
    }
  };

  const editOpacity = isHidden
    ? 0.25
    : typeof transform.opacity === "number"
      ? transform.opacity
      : 1;

  return (
    <div
      ref={slotRef}
      role="button"
      tabIndex={0}
      aria-label={
        isHidden
          ? `${label} · 已隐藏，点击恢复`
          : inlineTextField
            ? `${label} · 点击选中，拖拽移动，双击编辑文字`
            : `${label} · 点击选中${isDraggable ? "，拖拽移动" : ""}`
      }
      data-wb-slot={id}
      data-editable-slot={id}
      data-slot-kind={kind}
      data-inline-field={inlineTextField ?? ""}
      data-dragging={isDragging ? "true" : "false"}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => {
        setHovered(true);
        tactileSound.playHover();
      }}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        "relative rounded-md transition-[outline-color,box-shadow] duration-150 focus:outline-none",
        isEditingText
          ? "cursor-text"
          : isDragging
            ? "cursor-grabbing select-none"
            : isDraggable
              ? "cursor-grab"
              : "cursor-pointer",
        className
      )}
      style={{
        ...baseTransformStyle,
        opacity: editOpacity,
        touchAction: isDraggable ? "none" : undefined,
        outline: isEditingText
          ? "2px solid #10B981"
          : isSelected || isDragging
            ? "2px solid #38BDF8"
            : hovered
              ? "1.5px dashed #38BDF8"
              : "1px dashed rgba(56, 189, 248, 0.24)",
        outlineOffset: isStage ? "-2px" : "3px",
        boxShadow: isEditingText
          ? "0 0 0 4px rgba(16, 185, 129, 0.18)"
          : isSelected || isDragging
            ? "0 0 0 4px rgba(56, 189, 248, 0.16)"
            : "none",
      }}
    >
      {/* Live drag coordinate pill */}
      {isDragging && (
        <span
          className={cn(
            "pointer-events-none absolute -top-8 left-1/2 z-[72] -translate-x-1/2 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap shadow-xl select-none",
            isSnappedCenterX
              ? "border-emerald-400/70 bg-[#071510]/95 text-emerald-300"
              : "border-[#38BDF8]/70 bg-[#070B14]/95 text-[#38BDF8]"
          )}
        >
          X: {activeX}px · Y: {activeY}px{isSnappedCenterX ? " · 居中吸附" : ""}
        </span>
      )}

      {/* Slot status badge */}
      {!isDragging && showBadge && (
        <span
          className={cn(
            "pointer-events-none absolute z-[65] inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-tight tracking-tight whitespace-nowrap shadow-lg select-none",
            isStage ? "top-3 left-3" : "-top-3 left-2",
            isHidden
              ? "border border-amber-400/70 bg-amber-950/95 text-amber-200"
              : isEditingText
                ? "bg-emerald-400 text-[#05110B]"
                : isSelected
                  ? "bg-[#38BDF8] text-[#050811]"
                  : "border border-[#38BDF8]/70 bg-[#0A0F1A]/95 text-[#38BDF8]"
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isHidden
                ? "bg-amber-300"
                : isEditingText
                  ? "bg-[#05110B]"
                  : isSelected
                    ? "bg-[#050811]"
                    : "bg-[#38BDF8]"
            )}
          />
          {isHidden
            ? `${label} · 已隐藏`
            : isEditingText
              ? `${label} · Enter 保存 / Esc 取消`
              : isSelected
                ? `${label} · 正在编辑${inlineTextField ? "（双击改字）" : ""}`
                : `${label} · 拖拽或点击`}
        </span>
      )}

      {isEditingText && inlineTextField ? (
        <div
          ref={editRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-label={`行内编辑 ${label}`}
          onBlur={commitInlineEdit}
          onKeyDown={handleInlineKeyDown}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className="min-w-[2ch] rounded px-1 outline-none"
          style={{
            whiteSpace: inlineTextField === "heroSubtitle" ? "pre-wrap" : "pre-wrap",
          }}
        />
      ) : (
        children
      )}
    </div>
  );
}
