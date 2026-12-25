import type { InputHTMLAttributes, Ref } from "react";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  error?: string | null;
  ref?: Ref<HTMLInputElement>;
};

export function Input({
  error = null,
  className = "",
  ref,
  ...props
}: InputProps) {
  return (
    <div className="w-full space-y-1">
      <input
        ref={ref}
        aria-invalid={error ? true : props["aria-invalid"]}
        className={`w-full rounded-full border bg-neutral-900 px-4 py-1.5 text-xs text-neutral-100 placeholder-neutral-500 transition-colors focus:ring-1 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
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

export default Input;
