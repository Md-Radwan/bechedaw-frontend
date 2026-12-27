"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/format";

/**
 * Debounced search box that stays in sync with the URL query string.
 * `onSearch(term)` is called 400ms after typing stops (and immediately on clear).
 */
export function SearchBox({ value = "", onSearch, placeholder = "Search…", className, label }) {
  const [text, setText] = useState(value);
  const lastPushed = useRef(value);
  const onSearchRef = useRef(onSearch);

  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  // Adopt external URL changes (back/forward, "clear filters" buttons).
  useEffect(() => {
    if (value !== lastPushed.current) {
      lastPushed.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === lastPushed.current) return undefined;
    const timer = setTimeout(() => {
      lastPushed.current = trimmed;
      onSearchRef.current?.(trimmed);
    }, 400);
    return () => clearTimeout(timer);
  }, [text]);

  const clear = () => {
    setText("");
    if (lastPushed.current !== "") {
      lastPushed.current = "";
      onSearchRef.current?.("");
    }
  };

  return (
    <div className={cn("relative w-full", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={placeholder}
        aria-label={label || placeholder}
        maxLength={100}
        className="input pr-9 pl-10"
      />
      {text ? (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear search"
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}

/** Compact filter row used above admin tables. */
export function FilterBar({ children, className }) {
  return <div className={cn("mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between", className)}>{children}</div>;
}

/** Simple table wrapper: horizontal scroll on small screens. */
export function TableWrap({ children, className }) {
  return (
    <div className={cn("card overflow-hidden", className)}>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}
