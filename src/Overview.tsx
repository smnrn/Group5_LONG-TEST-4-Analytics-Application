import { useState } from "react";
import {
  ArrowUpRight,
  Bike,
  Check,
  ClipboardCheck,
  Copy,
  Info,
  Megaphone,
  Newspaper,
  Target,
  UsersRound,
} from "lucide-react";
import { useDashboard } from "./dashboard";
import { issues, sample } from "./data/blueskyData";
import { percent, networkOf } from "./analytics";
import Metrics from "./Metrics";
import Comparison from "./Comparison";
import { Choice, Disclosure, MessageID } from "./ui";

const checks = [
  "Check St. George crossings and Bay Street lane access against current City of Toronto notices.",
  "Verify Carlton streetcar and bus detours, stop locations and accessible routes with the TTC.",
  "Confirm timing, permission to share and contact details with both partner accounts.",
  "Remove personal details and add the help desk contact before posting.",
];

function illustrationForTheme(theme: string) {
  const lower = theme.toLowerCase();
  if (/bike|cycl|obstruction|safety|lane|park|hazard/.test(lower)) return "/advisory-bikelane.webp";
  if (/transit|ttc|bus|train|mrt|lrt|jeep|streetcar|rail|detour|signage|governance|funding/.test(lower))
    return "/advisory-transit.webp";
  if (/corridor|pedestrian|walk|cross|sidewalk|street|design/.test(lower))
    return "/advisory-pedestrian.webp";
  return "/advisory-commute.webp";
}

function resolveAdvisory({
  toronto,
  filtered,
  thread,
  themeFilter,
  leadingTheme,
}: {
  toronto: boolean;
  filtered: boolean;
  thread: string;
  themeFilter: string;
  leadingTheme: string;
}) {
  if (!toronto) {
    return {
      tag: `Campus mobility · ${leadingTheme}`,
      draft: `The leading issue in this selection is ${leadingTheme}. Check current notices and accessible route options before travelling to campus.`,
      refs: [] as string[],
      art: filtered ? illustrationForTheme(leadingTheme) : illustrationForTheme(leadingTheme),
    };
  }

  if (!filtered) {
    return {
      tag: "Toronto · Corridor safety",
      draft:
        "Allow extra time for crowded crossings on St. George Street between classes. Watch for vehicles blocking Bay Street bike lanes and check TTC detours before travelling through Carlton Street construction.",
      refs: ["M001", "M007", "M015", "M018", "M021", "M038"],
      art: "/toronto.webp",
    };
  }

  const focusTheme =
    themeFilter ||
    (thread === "T01"
      ? issues.corridor
      : thread === "T02"
        ? issues.safety
        : thread === "T03" || thread === "T04"
          ? issues.transit
          : leadingTheme);

  if (focusTheme === issues.safety) {
    return {
      tag: thread === "T02" ? "T02 · Bay St. bike-lane safety" : "Toronto · Lane obstruction & safety",
      draft:
        "Watch for parked vehicles, sudden lane changes, and drop-off traffic blocking Bay Street bike lanes south of the rail bridge, especially on weekends and evening event nights.",
      refs: ["M015", "M018", "M021", "M025", "M029", "M030"],
      art: "/advisory-bikelane.webp",
    };
  }

  if (focusTheme === issues.transit) {
    if (thread === "T04") {
      return {
        tag: "T04 · Transit funding & service",
        draft:
          "Monitor upcoming TTC service updates following City Council's Commercial Parking Levy approval, and check official transit notices for route and schedule changes affecting campus travel.",
        refs: ["M042", "M043", "M044", "M045", "M046", "M047"],
        art: "/advisory-transit.webp",
      };
    }
    return {
      tag: thread === "T03" ? "T03 · Carlton transit detours" : "Toronto · Transit & detour notices",
      draft:
        "Check official TTC route alerts before boarding Carlton streetcars or replacement buses through active construction zones, as on-street detour signage and stop notices may lag service changes.",
      refs: ["M038", "M036", "M041", "M037", "M042", "M002"],
      art: "/advisory-transit.webp",
    };
  }

  if (focusTheme === issues.corridor) {
    return {
      tag: thread === "T01" ? "T01 · St. George crossings" : "Toronto · Corridor & pedestrian design",
      draft:
        "Allow extra time for crowded crossings on St. George Street north of College between classes, and use signalized crosswalks near Bahen and Galbraith while vehicle traffic shares the corridor.",
      refs: ["M001", "M007", "M003", "M004", "M009", "M033"],
      art: "/advisory-pedestrian.webp",
    };
  }

  return {
    tag: "Toronto · Commuter mobility",
    draft:
      "Use open campus and waterfront routes during off-peak hours and check active municipal corridor and TTC transit advisories before travelling.",
    refs: ["M020", "M040"],
    art: "/advisory-commute.webp",
  };
}

function Advisory() {
  const { messages, data, summary, filters } = useDashboard();
  const [copied, setCopied] = useState(false);
  const filtered = Object.values(filters).some(Boolean);
  const toronto = Boolean(data.members);

  const { tag, draft, refs, art } = resolveAdvisory({
    toronto,
    filtered,
    thread: filters.thread,
    themeFilter: filters.theme,
    leadingTheme: summary[0].theme,
  });

  const preferred = messages.filter((m) => refs.includes(m.id));
  const evidence = toronto
    ? (preferred.length ? preferred : messages).slice(0, 6)
    : messages.slice(0, 6);

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
    } catch {
      const field = document.createElement("textarea");
      field.value = draft;
      document.body.appendChild(field);
      field.select();
      const ok = document.execCommand("copy");
      field.remove();
      if (!ok) {
        window.prompt("Copy this draft:", draft);
        return;
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }
  return (
    <section className="panel advisory inset relative overflow-hidden flex flex-col justify-between gap-5">
      <img key={art} src={art} alt="" className="city-art" />
      <div className="flex items-center justify-between relative gap-2">
        <h2 className="flex items-center gap-2.5">
          <Megaphone size={22} className="text-brand" />
          Recommended advisory
        </h2>
        <button
          className="action bg-white/90 px-2.5 py-1.5 gap-1.5 text-xs shadow-none"
          onClick={copy}
          title="Copy advisory"
          aria-label="Copy advisory"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <div className="relative sm:w-[60%]">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-ocean bg-[#deedff] text-xs font-medium">
          <span className="size-1.5 rounded-full bg-brand" />
          {tag}
        </div>
        <p
          key={draft}
          className="value-change mt-3.5 text-[15px] xl:text-base text-[#242f3e] leading-[1.62] tracking-[-0.015em] max-sm:pb-2"
        >
          {draft}
        </p>
      </div>
      <div className="relative flex flex-wrap gap-2 items-start max-sm:w-[61%] sm:w-[64%]">
        <span className="text-[13px] text-[#556479] font-medium mr-1 max-sm:w-full pt-1">
          {filtered ? "Evidence in selection" : "Evidence"}
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {evidence.map((m) => (
            <MessageID id={m.id} key={m.id} />
          ))}
        </div>
        {!evidence.length && <span className="sub pt-1">No citations match the filters.</span>}
      </div>
    </section>
  );
}

function PartnerPanel() {
  const { data, network, navigate } = useDashboard();
  const partners = data.members
    ? data.accounts.filter((a) => ["A09", "A01"].includes(a.id)).reverse()
    : data.accounts.filter((a) => a.distribution).slice(0, 2);
  const full = networkOf(data.messages);
  return (
    <section className="panel inset pb-0 xl:pb-0">
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <h2 className="flex items-center gap-2.5">
          <UsersRound size={20} />
          Partner accounts
        </h2>
        <button onClick={() => navigate("Social Network")} className="link">
          View network <ArrowUpRight size={15} />
        </button>
      </div>
      <div className="grid sm:grid-cols-2 mt-5 gap-3">
        {partners.map((a, i) => {
          const rank = network.ranks.find((r) => r.id === a.id);
          const Icon = i ? Newspaper : Bike;
          const position = full.ranks.findIndex((r) => r.id === a.id) + 1;
          const seed = data.threads.find((t) => t.seed === a.id);
          return (
            <div
              className="border border-line rounded-[10px] p-4 transition-colors hover:border-blue-200"
              key={a.id}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full size-10 shrink-0 flex items-center justify-center ${i ? "bg-[#edf1f6] text-[#475872]" : "bg-[#e6f2ff] text-brand"}`}
                >
                  <Icon size={20} />
                </span>
                <div>
                  <h3 className="text-base flex flex-wrap items-center gap-2">
                    {a.id} <span className="pill py-0.5 text-[11px]">#{position} hub</span>
                  </h3>
                  <p className="text-[13px] text-muted">{a.distribution || a.role}</p>
                </div>
              </div>
              <p className="sub mt-3">
                {seed && `Seed of ${seed.id} · `}
                {a.id === "A09"
                  ? "Bridge between T01 and T02. Share safety alerts across both threads."
                  : a.id === "A01"
                    ? "Reach U of T students through the St. George corridor discussion."
                    : a.role}
              </p>
              <div className="border-t border-line mt-3 pt-3 flex flex-wrap gap-x-4 text-xs text-muted">
                <span>
                  In-degree <b className="text-ink ml-1">{rank?.degree ?? 0}</b>
                </span>
                <span>
                  Weighted <b className="text-ink ml-1">{rank?.weight ?? 0}</b>
                </span>
              </div>
            </div>
          );
        })}
        {!partners.length && (
          <p className="sub col-span-full">
            No partner accounts assigned. Add a distribution role to public accounts in your file.
          </p>
        )}
      </div>
      <div className="divide-y divide-line mt-2">
        <Disclosure
          title={
            <span className="flex gap-2 items-center">
              <ClipboardCheck size={17} className="text-muted" />
              Help desk pre-publish verification checklist
            </span>
          }
        >
          {checks.map((item) => (
            <label className="flex gap-2 mb-2 cursor-pointer" key={item}>
              <input type="checkbox" className="accent-brand" />
              {item}
            </label>
          ))}
        </Disclosure>
        <Disclosure
          title={
            <span className="flex gap-2 items-center">
              <Info size={17} className="text-muted" />
              Limitations of evidence
            </span>
          }
        >
          <p className="border-l-2 px-3 py-2 border-amber-400 bg-amber-50 text-amber-900">
            {data.members &&
              "Philippine Bluesky threads had too few replies, so this study uses Toronto as an international proxy. The 20-day window cannot establish ongoing conditions. "}
            Bluesky posts are self-selected, not representative of all commuters. Reply counts do
            not measure audience size, and a report is not confirmation of a disruption.
          </p>
        </Disclosure>
      </div>
    </section>
  );
}

function Tracker() {
  const { data, messages } = useDashboard();
  const options = data.kpis ?? sample.kpis!;
  const [index, setIndex] = useState(0);
  const current = options[index];
  const corridor = messages.filter((m) => m.theme === issues.corridor);
  const safety = messages.filter((m) => m.theme === issues.safety);
  const numerator = [
    safety.filter((m) => m.sentiment === "Negative").length,
    messages.filter((m) => m.sentiment === "Negative").length,
    corridor.length + safety.length,
  ][index];
  const rate = numerator / messages.length;
  const target =
    Number(current.target.match(/(?:<=|>=)\s*([\d.]+)%/)?.[1] ?? [15, 40, 65][index]) / 100;
  const positive = corridor.filter((m) => m.sentiment === "Positive").length / corridor.length;
  const progress = index === 2 ? positive : rate;
  return (
    <section className="panel inset">
      <div className="flex items-center gap-2 flex-wrap justify-between mb-5">
        <h2 className="flex items-center gap-2.5">
          <Target size={20} />
          Follow-up KPI
        </h2>
        <span className="pill bg-gray-100 text-muted">Next 20–30 days</span>
      </div>
      <Choice
        label="Candidate KPI"
        options={options.map((k) => k.name)}
        value={current.name}
        onChange={(name) => setIndex(options.findIndex((k) => k.name === name))}
        className="kpi-picker flex w-full text-sm py-3 shadow-none"
      />
      <div className="mt-5 flex justify-between gap-3">
        <div>
          <p className="sub">{index === 2 ? "Combined share" : "Current baseline"}</p>
          <p
            className="font-semibold text-[28px] tracking-tight value-change"
            key={`${index}:${rate}`}
          >
            {(rate * 100).toFixed(1)}%{" "}
            <span className="text-sm text-muted tracking-normal font-normal">
              ({numerator}/{messages.length})
            </span>
          </p>
        </div>
        <div className="text-right">
          <p className="sub">{index === 2 ? "Positive corridor target" : "Next-window target"}</p>
          <p className="font-semibold text-[28px] tracking-tight text-ocean">
            {index === 2 ? "≥" : "≤"} {(100 * target).toFixed(1)}%
          </p>
        </div>
      </div>
      <div className="relative my-5 rounded-full h-2.5 bg-gray-100">
        <div
          className="bg-brand rounded-full h-full transition-[width] duration-500 ease-out"
          style={{ width: Number.isFinite(progress) ? percent(progress) : "0%" }}
        />
        <span
          className="absolute w-0.5 h-5 -top-[5px] bg-ink ring-2 ring-white rounded-full transition-[left] duration-500"
          style={{ left: percent(target) }}
        />
      </div>
      <p className="sub">
        {index === 2
          ? `Positive share within corridor design: ${percent(positive)}. The target applies to this share, not combined volume.`
          : rate <= target
            ? "This selection meets the proposed target."
            : `A reduction of ${((rate - target) * 100).toFixed(1)} percentage points would meet the target.`}
      </p>
      <p className="sub mt-4 pt-4 border-t border-line">
        <strong className="text-ink font-medium">Formula:</strong>{" "}
        {current.formula.replaceAll("Msgs", "messages").replace(" / ", " ÷ ")} × 100
      </p>
    </section>
  );
}

export default function Overview() {
  return (
    <div className="space-y-5">
      <Metrics />
      <div className="grid gap-5 lg:grid-cols-[1.16fr_1fr]">
        <Advisory />
        <Comparison />
        <PartnerPanel />
        <Tracker />
      </div>
    </div>
  );
}
