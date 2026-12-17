import { useMemo, useState } from "react";
import { SiBluesky } from "@icons-pack/react-simple-icons";
import {
  CalendarDays,
  ChartColumn,
  CircleCheckBig,
  Database,
  LayoutDashboard,
  Network,
  RotateCcw,
  SearchX,
  SlidersHorizontal,
  Upload,
  UsersRound,
  ChevronDown,
  MapPin,
} from "lucide-react";
import { sample, sentiments, type Dataset } from "./data/blueskyData";
import {
  filterMessages,
  initialFilters,
  networkOf,
  summarize,
  unique,
  windowLabel,
} from "./analytics";
import { DashboardContext, useDashboard, type View } from "./dashboard";
import { Choice, Dialog } from "./ui";
import Overview from "./Overview";
import Sources from "./Sources";
import SocialNetwork from "./SocialNetwork";
import TextAnalytics from "./TextAnalytics";
import Validation from "./Validation";
import ImportModal from "./ImportModal";
import EvidenceDrawer from "./EvidenceDrawer";

const views = [
  { name: "Overview", icon: LayoutDashboard, component: Overview, section: "D" },
  { name: "Data & Sources", icon: Database, component: Sources, section: "A" },
  { name: "Text Analytics", icon: ChartColumn, component: TextAnalytics, section: "B" },
  { name: "Social Network", icon: Network, component: SocialNetwork, section: "C" },
  { name: "Validation", icon: CircleCheckBig, component: Validation, section: "B" },
] as const;

function Header({ view, open }: { view: View; open: () => void }) {
  const { data, navigate } = useDashboard();
  const [team, setTeam] = useState(false);
  return (
    <header className="bg-white border-b border-line">
      <div className="wrap">
        <div className="flex items-center justify-between gap-3 pt-5 pb-3 sm:pt-6 sm:pb-4">
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <SiBluesky title="Bluesky" color="#1185fe" className="size-7 sm:size-[34px] shrink-0" />
            <h1 className="font-[660] text-[17px] sm:text-[23px] lg:text-[25px] leading-tight tracking-[-0.043em]">
              The Commuter Advisory Case
            </h1>
            <span className="hidden md:block h-5 border-l border-[#d9dee5] ml-1" />
            <button
              onClick={() => setTeam(true)}
              className="hidden md:flex items-center gap-1.5 font-medium text-muted hover:text-ocean"
            >
              Group 5 <ChevronDown size={14} />
            </button>
          </div>
          <div className="flex items-center gap-6">
            <span className="hidden lg:flex items-center gap-2 text-[13px] font-medium text-[#4d5765]">
              <CalendarDays size={16} />
              {windowLabel(data.windowEnd, data.windowStart)}
            </span>
            <button
              aria-label="Upload updated .xlsx / JSON"
              title="Upload updated .xlsx / JSON"
              className="action dark sm:px-4 py-[9px] rounded-[9px] gap-2"
              onClick={open}
            >
              <Upload size={16} />
              <span className="hidden sm:block">Upload data</span>
            </button>
          </div>
        </div>
        <div className="flex justify-between gap-3 items-center">
          <nav
            className="flex gap-6 md:gap-8 lg:gap-9 overflow-x-auto no-scrollbar"
            aria-label="Dashboard views"
          >
            {views.map(({ name, icon: Icon }) => (
              <button
                key={name}
                onClick={(e) => {
                  navigate(name);
                  e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
                }}
                aria-current={view === name ? "page" : undefined}
                className={`flex items-center gap-2 py-[15px] text-[13px] sm:text-sm font-medium whitespace-nowrap border-b-[2.5px] ${view === name ? "text-brand border-brand" : "text-[#606978] border-transparent hover:text-ink"}`}
              >
                <Icon size={17} />
                {name}
              </button>
            ))}
          </nav>
          <div className="hidden xl:flex items-center gap-2 text-xs font-medium text-muted">
            <MapPin size={14} className="text-brand" />
            {data.members ? "Toronto, ON" : "Custom data"} · Bluesky
          </div>
        </div>
      </div>
      {team && (
        <Dialog title="Group 5 · Bluesky" close={() => setTeam(false)}>
          <p className="sub">{data.topic}</p>
          <div className="mt-5 divide-y divide-line">
            {(data.members || sample.members)?.split("; ").map((member) => (
              <div key={member} className="flex gap-3 items-center py-3">
                <UsersRound size={17} className="text-brand" />
                {member}
              </div>
            ))}
          </div>
        </Dialog>
      )}
    </header>
  );
}

function Filters({ reset }: { reset: () => void }) {
  const { filters, setFilter, data, messages } = useDashboard();
  const options = [
    ["thread", "Thread ID", data.threads.map((t) => t.id)],
    ["theme", "Theme", unique(data.messages.map((m) => m.theme))],
    ["sentiment", "Sentiment", [...sentiments]],
    ["account", "Account ID", data.accounts.map((a) => a.id)],
  ] as const;
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-3 justify-between items-center py-5 sm:py-[23px]">
      <div className="flex flex-wrap gap-2.5 items-center max-sm:grid max-sm:grid-cols-2 max-sm:w-full">
        <span className="hidden md:inline-flex items-center gap-2 font-medium mr-2">
          <SlidersHorizontal size={16} />
          Filters
        </span>
        {options.map(([field, title, values]) => (
          <Choice
            key={field}
            options={[...values]}
            label={`Filter by ${title}`}
            placeholder={title}
            className="font-[450] gap-4 sm:max-w-[176px]"
            value={filters[field]}
            onChange={(v) => setFilter(field, v)}
          />
        ))}
        <button
          className="flex items-center gap-1.5 text-[13px] font-medium sm:ml-2 text-muted hover:text-ocean disabled:text-muted max-sm:col-span-2"
          onClick={reset}
          disabled={!Object.values(filters).some(Boolean)}
        >
          <RotateCcw size={15} />
          Reset
        </button>
      </div>
      <span aria-live="polite" className="hidden lg:block text-[13px] text-muted tabular-nums">
        Showing <span className="font-semibold text-ink">{messages.length}</span> of{" "}
        <span className="font-semibold text-ink">{data.messages.length}</span> messages
      </span>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<View>("Overview");
  const [sourceTab, setSourceTab] = useState<number>();
  function navigate(next: View, tab?: number) {
    setSourceTab(tab);
    setView(next);
    window.scrollTo({ top: 0 });
  }
  const [data, setData] = useState<Dataset>(sample);
  const [filters, setFilters] = useState(initialFilters);
  const [post, showPost] = useState("");
  const [importing, setImporting] = useState(false);
  const { component: Page, section } = views.find((v) => v.name === view)!;
  const messages = useMemo(() => filterMessages(data.messages, filters), [data, filters]);
  const network = useMemo(() => networkOf(messages), [messages]);
  const summary = useMemo(() => summarize(messages), [messages]);
  const reset = () => setFilters(initialFilters);
  function load(next: Dataset) {
    setData(next);
    reset();
    setImporting(false);
    navigate("Overview");
  }
  return (
    <DashboardContext.Provider
      value={{
        data,
        filters,
        messages,
        network,
        summary,
        showPost,
        sourceTab,
        navigate,
        setFilter: (field, value) => setFilters((f) => ({ ...f, [field]: value })),
      }}
    >
      <Header view={view} open={() => setImporting(true)} />
      <main className="wrap">
        <Filters reset={reset} />
        {messages.length ? (
          <div className="view-enter" key={view}>
            <Page key={view === "Social Network" ? JSON.stringify(filters) : undefined} />
          </div>
        ) : (
          <section className="panel py-20 text-center">
            <SearchX size={28} className="text-muted mx-auto mb-4" />
            <h2>No matching messages</h2>
            <p className="sub mt-2 mb-4">Try a different combination of filters.</p>
            <button className="action" onClick={reset}>
              Reset filters
            </button>
          </section>
        )}
      </main>
      <footer className="wrap flex flex-wrap items-center justify-between gap-2 text-xs text-muted py-6">
        <span>Group 5 · Bluesky · Part {section}</span>
        <span>
          {data === sample ? "Group 5 workbook" : "Updated dataset"} ·{" "}
          {windowLabel(data.windowEnd, data.windowStart)}
        </span>
      </footer>
      {importing && <ImportModal close={() => setImporting(false)} load={load} />}
      {post && <EvidenceDrawer key={post} id={post} close={() => showPost("")} />}
    </DashboardContext.Provider>
  );
}
