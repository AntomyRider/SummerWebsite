"use client";

import { useRef } from "react";
import { Search as SearchIcon, X } from "lucide-react";
import { Tooltip } from "./toolTips";

export type SearchProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
};

export function Search({
  value,
  onChange,
  placeholder = "ค้นหา...",
  ariaLabel = "ค้นหา",
  disabled = false,
  className = "",
}: SearchProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleClear = () => {
    onChange("");
    inputRef.current?.focus();
  };

  return (
    <div
      className={`relative flex w-full items-center rounded-full border border-neutral-800 bg-neutral-950 px-3 py-1 transition-colors focus-within:border-neutral-400 focus-within:ring-1 focus-within:ring-neutral-400/30 sm:w-56 ${
        disabled ? "opacity-50" : ""
      } ${className}`}
    >
      <SearchIcon
        className="size-3.5 shrink-0 text-neutral-500"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        value={value}
        disabled={disabled}
        aria-label={ariaLabel}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            onChange("");
          }
        }}
        className="w-full min-w-0 bg-transparent pl-2 pr-6 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && !disabled && (
        <Tooltip
          content="ล้างคำค้นหา"
          side="top"
          className="absolute top-1/2 right-2.5 -translate-y-1/2"
        >
          <button
            type="button"
            onClick={handleClear}
            aria-label="ล้างคำค้นหา"
            className="inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-800 hover:text-neutral-200 focus-visible:outline-2 focus-visible:outline-neutral-300"
          >
            <X className="size-3" aria-hidden="true" />
          </button>
        </Tooltip>
      )}
    </div>
  );
}

export default Search;
