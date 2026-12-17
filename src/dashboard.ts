import { createContext, useContext } from "react";
import type { Dataset, Message } from "./data/blueskyData";
import type { Filters, Network, summarize } from "./analytics";

export type View =
  | "Overview"
  | "Data & Sources"
  | "Text Analytics"
  | "Social Network"
  | "Validation";
interface DashboardState {
  data: Dataset;
  messages: Message[];
  filters: Filters;
  setFilter: (key: keyof Filters, value: string) => void;
  network: Network;
  summary: ReturnType<typeof summarize>;
  showPost: (id: string) => void;
  sourceTab?: number;
  navigate: (view: View, sourceTab?: number) => void;
}
export const DashboardContext = createContext<DashboardState | null>(null);
export const useDashboard = () => useContext(DashboardContext)!;
