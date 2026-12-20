
import Editor from "@monaco-editor/react";

type CodeEditorProps = {
  editingNames: string[];
  language: string;
  changeLanguage: (value: string) => void;
  runCode: () => void;
  code: string;
  handleCodeChange: (value: string) => void;
  codeSyncReady: boolean;
  codeSyncError: string;
};

export default function CodeEditor({
  editingNames,
  language,
  changeLanguage,
  runCode,
  code,
  handleCodeChange,
  codeSyncReady,
  codeSyncError,
}: CodeEditorProps) {
  return (
    <div className="flex min-h-[380px] min-w-0 flex-col rounded-xl border border-slate-800 bg-slate-900 p-3 lg:min-h-0">
      <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="font-semibold">Code Editor</h2>

          <p className="text-xs text-slate-400">
            {editingNames.length === 0
              ? "Currently editing: No one"
              : editingNames.length === 1
                ? `Currently editing: ${editingNames[0]}`
                : `Currently editing: ${editingNames.join(" and ")}`}
          </p>
        </div>

        <div className="flex gap-2">
          <select
  value={language}
  onChange={(e) => changeLanguage(e.target.value)}
  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
>
  <option value="javascript">JavaScript</option>
  <option value="typescript">TypeScript</option>
  <option value="python">Python</option>
  <option value="java">Java</option>
  <option value="c">C</option>
  <option value="cpp">C++</option>
</select>
          <button
            onClick={runCode}
            className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold hover:bg-green-700"
          >
            ▶ Run
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-slate-800">
        <Editor
          height="100%"
          language={language}
          theme="vs-dark"
          value={code}
          onChange={(value) => handleCodeChange(value ?? "")}
          loading="Loading code editor..."
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            wordWrap: "on",
            automaticLayout: true,
            scrollBeyondLastLine: false,
            padding: { top: 10 },
            tabSize: 4,
            readOnly: !codeSyncReady,
          }}
        />
      </div>

      <div className="mt-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          Selected language: {language.toUpperCase()}
        </p>

        <p className={`text-xs ${codeSyncError ? "text-red-400" : "text-teal-400"}`}>
          {!codeSyncReady
            ? "Connecting to shared editor..."
            : codeSyncError || "Live code synchronization ready"}
        </p>
      </div>
    </div>
  );
}
