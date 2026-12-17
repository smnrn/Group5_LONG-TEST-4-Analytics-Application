import { useState } from "react";
import { Download, FileUp, RotateCcw } from "lucide-react";
import { sample, type Dataset } from "./data/blueskyData";
import { exampleFile, parseData, readWorkbook } from "./data/importData";
import { Dialog, Disclosure } from "./ui";
import { useDashboard } from "./dashboard";

export default function ImportModal({
  close,
  load,
}: {
  close: () => void;
  load: (data: Dataset) => void;
}) {
  const { data } = useDashboard();
  const [error, setError] = useState("");
  const [file, setFile] = useState<File>();
  const [drag, setDrag] = useState(false);
  const [loading, setLoading] = useState(false);

  async function importFile() {
    if (!file) return;
    try {
      setLoading(true);
      if (!/\.(xlsx|csv|json)$/i.test(file.name))
        throw new Error("Choose an .xlsx, .csv or .json file.");
      load(
        /\.xlsx$/i.test(file.name)
          ? await readWorkbook(await file.arrayBuffer())
          : parseData(await file.text(), /\.csv$/i.test(file.name)),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read this file.");
      setLoading(false);
    }
  }

  return (
    <Dialog close={close} title="Upload updated .xlsx / JSON">
      <p className="sub">
        Replace the current dataset for this session. Files are processed in your browser and never
        uploaded.
      </p>
      <label
        className={`mt-5 block text-center border border-dashed cursor-pointer rounded-xl p-7 hover:bg-wash focus-within:ring-2 ring-brand ${drag ? "bg-wash border-brand" : "bg-paper border-gray-300"}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          setFile(e.dataTransfer.files[0]);
          setError("");
        }}
      >
        <FileUp className="text-brand mx-auto mb-3" size={26} />
        <span className="font-semibold break-all">
          {file?.name || "Choose a file or drop it here"}
        </span>
        <span className="block sub mt-1">
          {file ? "Choose another file" : "Excel workbook, JSON or CSV"}
        </span>
        <input
          type="file"
          accept=".xlsx,.csv,.json"
          className="sr-only"
          onChange={(e) => {
            setFile(e.target.files?.[0]);
            setError("");
          }}
        />
      </label>
      {error && (
        <p role="alert" className="text-rose-700 text-[13px] mt-3 break-words">
          {error}
        </p>
      )}
      <div className="flex items-center gap-3 mt-4 mb-1">
        <span className="sub">Group 5 templates:</span>
        {["CSV", "JSON"].map((format) => (
          <a
            key={format}
            className="link"
            download={`bluesky.${format.toLowerCase()}`}
            href={`data:text/plain;charset=utf-8,${encodeURIComponent(exampleFile(format === "CSV"))}`}
          >
            <Download size={14} />
            {format}
          </a>
        ))}
      </div>
      <Disclosure title="File format & fields">
        <p>
          For the full analysis, use the original Group 5 workbook with all seven sheets and column
          names intact, or the JSON template with one array per sheet. For posts only, use a JSON
          array or CSV with one row per post:{" "}
          <strong>id, thread, sender, recipient, text, theme, sentiment</strong>. Use M001 / T01 /
          A01 IDs. For replies use the direct parent’s account ID; leave recipient empty for seeds.
        </p>
        <p className="mt-2">
          Optional: date (YYYY-MM-DD), url (seed post), captured, handle, role, distribution
          (partner role), reviewer (independent theme) and context (label notes). Use the complete
          JSON sample for scope metadata.
        </p>
      </Disclosure>
      <div className="flex flex-wrap items-center justify-end gap-3 pt-5 border-t border-line">
        {data !== sample && (
          <button className="link mr-auto" onClick={() => load(sample)}>
            <RotateCcw size={14} />
            Restore Group 5
          </button>
        )}
        <button className="action" onClick={close}>
          Cancel
        </button>
        <button
          className="action dark disabled:opacity-40"
          disabled={!file || loading}
          onClick={importFile}
        >
          {loading ? "Reading file…" : "Load data"}
        </button>
      </div>
    </Dialog>
  );
}
