export default function SettingsPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <div className="card p-6">
        <h3 className="section-title text-sm mb-4">Environment Configuration</h3>
        <div className="space-y-4">
          {[
            { label: 'Backend API URL', value: import.meta.env.VITE_API_URL || 'http://localhost:3001', mono: true },
            { label: 'Application Name', value: import.meta.env.VITE_APP_NAME || 'LLM Wiki Knowledge OS', mono: false },
          ].map((s) => (
            <div key={s.label}>
              <label className="label">{s.label}</label>
              <div className={`input bg-surface-950 cursor-default ${s.mono ? 'font-mono text-xs text-emerald-400' : ''}`}>
                {s.value}
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-500 mt-4">
          To change these settings, update the <code className="font-mono text-slate-300">apps/frontend/.env</code> file and restart the frontend.
        </p>
      </div>

      <div className="card p-6">
        <h3 className="section-title text-sm mb-4">About</h3>
        <div className="space-y-2 text-sm text-slate-400">
          <p><span className="text-slate-300 font-medium">LLM Wiki Knowledge OS</span> v0.1.0</p>
          <p>Local-first LLM Knowledge Operations Platform</p>
          <p className="text-slate-500">Running 100% locally · Powered by Ollama · No cloud APIs</p>
          <div className="pt-3 border-t border-slate-700/40 mt-3">
            <p className="text-xs text-amber-400 font-medium">⚠ Fine-tuning Note</p>
            <p className="text-xs text-slate-500 mt-1">
              This platform collects and prepares training data for future fine-tuning workflows.
              Actual model fine-tuning, LoRA training, or evaluation pipelines are planned for v0.2.0+.
              The current version does not train or modify any models.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
