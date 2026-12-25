import type { Ref, TextareaHTMLAttributes } from "react";

export type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  error?: string | null;
  wrapperClassName?: string;
  ref?: Ref<HTMLTextAreaElement>;
};

export function TextArea({
  error = null,
  wrapperClassName = "",
  className = "",
  ref,
  ...props
}: TextAreaProps) {
  return (
    <div className={`w-full space-y-1 ${wrapperClassName}`}>
      <textarea
        ref={ref}
        aria-invalid={error ? true : props["aria-invalid"]}
        className={`w-full rounded-2xl border bg-neutral-900 px-4 py-2 text-xs text-neutral-100 placeholder-neutral-500 transition-colors focus:ring-1 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
          error
            ? "border-red-500/60 focus:border-red-400 focus:ring-red-400/30"
            : "border-neutral-800 focus:border-neutral-400 focus:ring-neutral-400/30"
        } ${className}`}
        {...props}
      />
      {error && (
        <p role="alert" className="px-2 text-[10px] leading-tight text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export default TextArea;
