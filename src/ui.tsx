import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, Info, X } from "lucide-react";
import type { Sentiment } from "./data/blueskyData";
import { useDashboard } from "./dashboard";

export function Choice({
  value,
  onChange,
  label,
  options,
  placeholder,
  className = "",
}: {
  value: string;
  onChange: (option: string) => void;
  label: string;
  options: string[];
  placeholder?: string;
  className?: string;
}) {
  return (
    <label
      className={`action selectbox relative min-w-0 justify-between gap-3 ${placeholder && value ? "border-blue-300 text-ocean bg-wash" : ""} ${className}`}
    >
      <span className={value && value.length > 15 ? "truncate" : "whitespace-nowrap pr-0.5"}>
        {value || placeholder}
      </span>
      <ChevronDown size={15} />
      <select
        aria-label={label}
        className="absolute inset-0 w-full opacity-0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {placeholder && <option value="">All · {placeholder}</option>}
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

export function MessageID({ id }: { id: string }) {
  const { showPost } = useDashboard();
  return (
    <button
      onClick={(event) => {
        event.stopPropagation();
        showPost(id);
      }}
      className="inline-flex items-center gap-0.5 font-medium tabular-nums text-ocean bg-white border border-[#cbdef5] rounded-md py-1 px-2 text-[12px] leading-4 hover:border-brand hover:bg-blue-50"
    >
      {id}
      <ArrowUpRight size={12} />
    </button>
  );
}

export const tones = {
  Positive: "bg-emerald-50 text-emerald-700",
  Neutral: "bg-gray-100 text-gray-600",
  Negative: "bg-rose-50 text-rose-700",
  Mixed: "bg-amber-50 text-amber-700",
};
export function Tone({ value }: { value: Sentiment }) {
  return <span className={`pill ${tones[value]}`}>{value}</span>;
}

export function Disclosure({
  title,
  children,
  open,
}: {
  title: ReactNode;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details className="group" open={open}>
      <summary className="flex items-center justify-between gap-3 font-medium text-sm py-4">
        {title}
        <ChevronDown size={17} className="text-muted group-open:rotate-180" />
      </summary>
      <div className="pb-5 sub">{children}</div>
    </details>
  );
}

export function Hint({ children }: { children: ReactNode }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative inline-flex" onMouseLeave={() => setShow(false)}>
      <button
        aria-label="More information"
        aria-expanded={show}
        onMouseEnter={() => setShow(true)}
        onBlur={() => setShow(false)}
        onClick={() => setShow(true)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setShow(false);
        }}
      >
        <Info size={16} className="text-gray-400 hover:text-ink" />
      </button>
      {show && (
        <div
          role="tooltip"
          className="absolute z-20 top-full mt-1 left-1/2 -translate-x-1/2 rounded-lg bg-ink text-white p-3 text-xs w-56 leading-relaxed shadow-lg"
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function Dialog({
  children,
  title,
  close,
  drawer = false,
}: {
  children: ReactNode;
  title: string;
  close: () => void;
  drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => {
      dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      className={`bg-white shadow-xl ${drawer ? "drawer ml-auto mr-0 h-dvh max-h-dvh w-full max-w-[480px]" : "modal rounded-2xl w-[min(92%,540px)] max-h-[92dvh]"}`}
    >
      <div className={`p-6 ${drawer ? "min-h-full" : ""}`}>
        <div className="flex items-center justify-between gap-2 mb-5">
          <h2 className="text-xl">{title}</h2>
          <button className="icon-button" aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Segments<T extends string>({
  options,
  value,
  change,
}: {
  options: T[];
  value: T;
  change: (v: T) => void;
}) {
  return (
    <div className="inline-flex p-1 bg-paper border border-line rounded-lg gap-1 text-xs font-medium">
      {options.map((o) => (
        <button
          key={o}
          aria-pressed={value === o}
          onClick={() => change(o)}
          className={`py-1.5 px-2.5 rounded-md ${o === value ? "text-ink bg-white shadow-sm" : "text-muted hover:text-ink"}`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
