"use client";

import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { X } from "lucide-react";
import { Button } from "./button";
import { Tooltip } from "./toolTips";

export type ModalSize = "sm" | "md" | "lg" | "xl" | "2xl" | "full";
export type ModalPlacement = "center" | "top";

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-2xl",
  "2xl": "max-w-4xl",
  full: "max-w-[calc(100%-2rem)]",
};

const PLACEMENT_CLASSES: Record<ModalPlacement, string> = {
  center: "m-auto",
  top: "mx-auto mt-10 mb-auto",
};

export type ModalSectionProps = {
  children: ReactNode;
  className?: string;
};

export function ModalHeader({ children, className = "" }: ModalSectionProps) {
  return (
    <div
      className={`shrink-0 border-b border-neutral-800 px-5 py-4 ${className}`}
    >
      {children}
    </div>
  );
}

export function ModalBody({ children, className = "" }: ModalSectionProps) {
  return (
    <div className={`min-h-0 flex-1 overflow-y-auto px-5 py-4 ${className}`}>
      {children}
    </div>
  );
}

export function ModalFooter({ children, className = "" }: ModalSectionProps) {
  return (
    <div
      className={`flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-neutral-800 px-5 py-3.5 ${className}`}
    >
      {children}
    </div>
  );
}

export type ModalProps = {
  open: boolean;
  onClose: () => void;

  title?: ReactNode;
  description?: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;

  size?: ModalSize;
  placement?: ModalPlacement;
  showCloseButton?: boolean;
  hideHeader?: boolean;
  scrollable?: boolean;

  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  preventClose?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;

  className?: string;
  bodyClassName?: string;
  footerClassName?: string;
  ariaLabel?: string;
};

export function Modal({
  open,
  onClose,
  title,
  description,
  header,
  footer,
  children,
  size = "md",
  placement = "center",
  showCloseButton = true,
  hideHeader = false,
  scrollable = true,
  closeOnBackdrop = true,
  closeOnEscape = true,
  preventClose = false,
  initialFocusRef,
  className = "",
  bodyClassName = "",
  footerClassName = "",
  ariaLabel,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
        if (initialFocusRef?.current) {
          initialFocusRef.current.focus();
        }
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, initialFocusRef]);

  const requestClose = () => {
    if (preventClose) return;
    onClose();
  };

  const shouldRenderHeader =
    !hideHeader &&
    (Boolean(header) || Boolean(title) || Boolean(description) || showCloseButton);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descriptionId : undefined}
      aria-label={!title ? ariaLabel : undefined}
      onCancel={(e) => {
        if (preventClose || !closeOnEscape) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && closeOnBackdrop && !preventClose) {
          onClose();
        }
      }}
      className={`w-[calc(100%-2rem)] rounded-2xl border border-neutral-800 bg-neutral-950 p-0 text-neutral-100 shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-xs ${PLACEMENT_CLASSES[placement]} ${SIZE_CLASSES[size]} ${className}`}
    >
      <div className="flex max-h-[85dvh] flex-col">
        {shouldRenderHeader && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-800 px-4 py-3 sm:px-5">
            {header ? (
              <div className="min-w-0 flex-1">{header}</div>
            ) : (
              <div className="min-w-0 flex-1 space-y-1">
                {title && (
                  <h2
                    id={titleId}
                    className="truncate text-sm text-neutral-100"
                  >
                    {title}
                  </h2>
                )}
                {description && (
                  <p
                    id={descriptionId}
                    className="text-xs leading-relaxed text-neutral-400"
                  >
                    {description}
                  </p>
                )}
              </div>
            )}

            {showCloseButton && (
              <Tooltip content="ปิดหน้าต่าง" side="left" disabled={preventClose}>
                <button
                  type="button"
                  disabled={preventClose}
                  onClick={requestClose}
                  aria-label="ปิดหน้าต่าง"
                  className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-neutral-300 disabled:pointer-events-none disabled:opacity-40"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </Tooltip>
            )}
          </div>
        )}

        <div
          className={`min-h-0 flex-1 px-4 py-3.5 sm:px-5 sm:py-4 ${
            scrollable ? "overflow-y-auto" : ""
          } ${bodyClassName}`}
        >
          {children}
        </div>

        {footer && (
          <div
            className={`flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-neutral-800 px-4 py-3 sm:px-5 sm:py-3.5 ${footerClassName}`}
          >
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}

export type ConfirmModalProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "danger";
  loading?: boolean;
  error?: string | null;
};

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "ยืนยัน",
  cancelLabel = "ยกเลิก",
  variant = "danger",
  loading = false,
  error = null,
}: ConfirmModalProps) {
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      showCloseButton={!loading}
      preventClose={loading}
      initialFocusRef={variant === "danger" ? cancelButtonRef : undefined}
      footer={
        <>
          <Button
            ref={cancelButtonRef}
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={onClose}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={variant}
            size="sm"
            loading={loading}
            onClick={() => void onConfirm()}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {description && (
          <p className="text-xs leading-relaxed text-neutral-400">
            {description}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs text-red-300"
          >
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

export default Modal;
