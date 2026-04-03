import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  CheckCircle2,
  XCircle,
  Loader2,
  Plus,
} from "lucide-react";
import { createModel, uploadModelCard, type StaticAnalysis } from "../services/api";

export default function ModelUpload() {
  const [step, setStep] = useState<"register" | "upload" | "done">("register");
  const [name, setName] = useState("");
  const [version, setVersion] = useState("1.0");
  const [description, setDescription] = useState("");
  const [modelId, setModelId] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [analysis, setAnalysis] = useState<StaticAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await createModel({ name, version, description });
      setModelId(res.model.id);
      setStep("upload");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    }
  };

  const handleFile = useCallback(
    async (file: File) => {
      if (!modelId) return;
      setUploading(true);
      setError(null);
      try {
        const res = await uploadModelCard(modelId, file);
        setAnalysis(res.analysis);
        setStep("done");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setUploading(false);
      }
    },
    [modelId]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      if (e.dataTransfer.files.length > 0) {
        handleFile(e.dataTransfer.files[0]);
      }
    },
    [handleFile]
  );

  return (
    <div className="max-w-4xl mx-auto pt-10">
      <div className="mb-16">
        <h1 className="text-4xl font-light tracking-tight mb-4 text-black">
          Asset Registration
        </h1>
        <p className="text-[var(--text-secondary)] font-light max-w-lg">
          Initialize a new model within the Aegis matrix. Ensure precision in nomenclature and versioning for strict tracking.
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex gap-4 mb-16">
        {[
          { key: "register", label: "01 / Identity", done: step !== "register" },
          { key: "upload", label: "02 / Documentation", done: step === "done" },
          { key: "done", label: "03 / Static Analysis", done: false },
        ].map((s) => (
          <div
            key={s.key}
            className={`flex items-center gap-2 px-4 py-2 border text-xs tracking-widest uppercase transition-all duration-300 ${
              step === s.key 
                ? "border-black bg-black text-white" 
                : s.done 
                  ? "border-[var(--color-emerald)] bg-[rgba(16,185,129,0.05)] text-[var(--color-emerald)]" 
                  : "border-[var(--border-light)] bg-[var(--bg-secondary)] text-[var(--text-muted)]"
            }`}
          >
            {s.done && <CheckCircle2 className="w-3 h-3" />}
            {s.label}
          </div>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-600 text-sm flex items-center gap-3 mb-8">
          <XCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* Step 1: Register */}
        {step === "register" && (
          <motion.div
            key="register"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-panel p-10 lg:p-14"
          >
            <h2 className="label-text mb-8 border-b border-[var(--border-light)] pb-4">
              Core Parameters
            </h2>
            <form onSubmit={handleRegister} className="space-y-8 max-w-xl">
              <div>
                <label className="block text-xs uppercase tracking-widest text-[var(--text-secondary)] mb-3">
                  Designation (Name)
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="e.g., Llama-V2-Internal"
                  className="w-full p-4 bg-transparent border-b border-[var(--border-medium)] focus:border-black outline-none transition-colors text-lg font-light placeholder:text-[var(--text-muted)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <label className="block text-xs uppercase tracking-widest text-[var(--text-secondary)] mb-3">
                    Iteration (Version)
                  </label>
                  <input
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="1.0.0"
                    className="w-full p-4 bg-transparent border-b border-[var(--border-medium)] focus:border-black outline-none transition-colors font-mono text-sm placeholder:text-[var(--text-muted)]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-widest text-[var(--text-secondary)] mb-3">
                  Operational Context (Description)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Purpose, boundaries, and baseline characteristics..."
                  rows={3}
                  className="w-full p-4 bg-[var(--bg-secondary)] border border-[var(--border-light)] focus:border-black outline-none transition-colors resize-y font-light placeholder:text-[var(--text-muted)]"
                />
              </div>
              
              <div className="pt-4">
                <button type="submit" className="btn-primary w-full justify-center">
                  Initialize Construct
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* Step 2: Upload */}
        {step === "upload" && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-panel p-10 lg:p-14"
          >
            <h2 className="label-text mb-8 border-b border-[var(--border-light)] pb-4">
              Documentation Ingestion
            </h2>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => {
                const input = document.createElement("input");
                input.type = "file";
                input.accept = ".pdf,.txt,.md";
                input.onchange = (e) => {
                  const f = (e.target as HTMLInputElement).files?.[0];
                  if (f) handleFile(f);
                };
                input.click();
              }}
              className={`border border-[var(--border-medium)] p-20 text-center cursor-pointer transition-all duration-500 ${
                dragActive ? 'bg-black text-white' : 'hover:bg-[var(--bg-secondary)] bg-transparent text-black'
              }`}
            >
              <div className="flex flex-col items-center justify-center">
                {uploading ? (
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                    <Loader2 className="w-8 h-8 opacity-50" />
                  </motion.div>
                ) : (
                  <Upload className="w-8 h-8 opacity-50 mb-6" />
                )}
                
                <p className="text-lg font-light mb-2">
                  {uploading ? "Ingesting telemetry..." : "Drop Model Card Document"}
                </p>
                <p className={`text-xs uppercase tracking-widest ${dragActive ? 'text-gray-400' : 'text-[var(--text-muted)]'}`}>
                  .PDF / .TXT / .MD (MAX 10MB)
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 3: Analysis Results */}
        {step === "done" && analysis && (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-panel p-10 lg:p-14"
          >
            <div className="flex items-center gap-4 mb-10 pb-6 border-b border-[var(--border-light)]">
              <CheckCircle2 className="w-6 h-6 text-[var(--color-emerald)]" />
              <h2 className="text-xl font-light">Static Analysis Concluded</h2>
            </div>

            <div className="grid grid-cols-3 gap-1 mb-10 bg-[var(--border-light)] p-px">
              <div className="bg-[var(--bg-primary)] p-8 text-center flex flex-col items-center justify-center">
                <div className={`text-5xl font-light mb-2 ${analysis.static_score >= 70 ? "text-[var(--color-emerald)]" : "text-[var(--color-amber)]"}`}>
                  {analysis.static_score}%
                </div>
                <div className="label-text">Overall</div>
              </div>
              <div className="bg-[var(--bg-primary)] p-8 text-center flex flex-col items-center justify-center">
                <div className="text-5xl font-light mb-2 text-[var(--color-emerald)]">
                  {analysis.passed}
                </div>
                <div className="label-text">Verified</div>
              </div>
              <div className="bg-[var(--bg-primary)] p-8 text-center flex flex-col items-center justify-center">
                <div className="text-5xl font-light mb-2 text-[var(--color-rose)]">
                  {analysis.failed}
                </div>
                <div className="label-text">Anomalies</div>
              </div>
            </div>

            <h3 className="label-text mb-4">Detailed Findings</h3>
            <div className="border border-[var(--border-light)] bg-white">
              {analysis.findings.map((f, i) => (
                <div
                  key={i}
                  className={`flex justify-between items-start p-4 ${i !== analysis.findings.length - 1 ? 'border-b border-[var(--border-light)]' : ''}`}
                >
                  <div className="pr-12">
                    <div className="font-medium text-sm mb-1">{f.check}</div>
                    <div className="text-xs text-[var(--text-muted)] font-mono">{f.regulation}</div>
                  </div>
                  <span className={`badge ${f.status.toLowerCase() === "pass" ? "badge-pass" : "badge-fail"} shrink-0`}>
                    {f.status}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-12 flex justify-end">
              <button
                className="btn-primary"
                onClick={() => { setStep("register"); setName(""); setVersion("1.0"); setDescription(""); setAnalysis(null); setModelId(null); }}
              >
                Reset Matrix
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
