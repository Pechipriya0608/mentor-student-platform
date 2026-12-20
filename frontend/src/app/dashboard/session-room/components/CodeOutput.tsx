type CodeOutputProps = {
  output: string;
};

export default function CodeOutput({ output }: CodeOutputProps) {
  return (
    <div className="min-h-[110px] min-w-0 overflow-auto rounded-xl border border-slate-800 bg-slate-900 p-3 lg:min-h-0">
      <h2 className="mb-2 font-semibold">Code Output</h2>

      <pre className="min-h-12 whitespace-pre-wrap rounded-lg bg-black p-3 font-mono text-sm text-green-400">
        {output}
      </pre>
    </div>
  );
}