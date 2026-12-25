"use client";

import { Children, isValidElement, type CSSProperties, type ReactNode } from "react";

export type StaggerItemProps = {
  /** Zero-based position used to compute stagger delay */
  index: number;
  /** Delay between consecutive items in ms (default: 50) */
  stepMs?: number;
  /** Cap delay so long lists stay responsive in ms (default: 400) */
  maxDelayMs?: number;
  /** Animation duration per item in ms (default: 420) */
  durationMs?: number;
  className?: string;
  children: ReactNode;
};

export function StaggerItem({
  index,
  stepMs = 70,
  maxDelayMs = 600,
  durationMs = 560,
  className = "",
  children,
}: StaggerItemProps) {
  const delayMs = Math.min(Math.max(0, index) * stepMs, maxDelayMs);
  const style = {
    "--stagger-delay": `${delayMs}ms`,
    "--stagger-duration": `${durationMs}ms`,
  } as CSSProperties;

  return (
    <div style={style} className={`stagger-item min-w-0 ${className}`}>
      {children}
    </div>
  );
}

export type StaggerProps = {
  /** Delay between consecutive children in ms (default: 50) */
  stepMs?: number;
  /** Cap delay so long lists stay responsive in ms (default: 400) */
  maxDelayMs?: number;
  /** Animation duration per child in ms (default: 420) */
  durationMs?: number;
  /** Classes applied to the outer container (e.g. grid layout classes) */
  className?: string;
  /** Extra classes applied to each staggered item wrapper */
  itemClassName?: string;
  children: ReactNode;
};

export function Stagger({
  stepMs = 70,
  maxDelayMs = 600,
  durationMs = 560,
  className = "",
  itemClassName = "",
  children,
}: StaggerProps) {
  const items = Children.toArray(children);

  return (
    <div className={className}>
      {items.map((child, index) => {
        const key = isValidElement(child) && child.key != null ? child.key : index;
        return (
          <StaggerItem
            key={key}
            index={index}
            stepMs={stepMs}
            maxDelayMs={maxDelayMs}
            durationMs={durationMs}
            className={itemClassName}
          >
            {child}
          </StaggerItem>
        );
      })}
    </div>
  );
}

export default Stagger;
