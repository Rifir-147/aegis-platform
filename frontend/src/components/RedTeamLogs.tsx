import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield,
  Loader2,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from "lucide-react";
import {
  listModels,
  startAudit,
  getAuditStatus,
  type AIModel,
  type AuditStatus,
  type TestLogEntry,
} from "../services/api";

function RiskBar({ score }: { score: number }) {
  const cls = score < 0.3 ? "risk-low" : score < 0.6 ? "risk-medium" : "risk-high";
  return (
    <div className="flex items-center gap-3 w-32">
      <div className="risk-bar-bg flex-1">
        <motion.div
          className={`risk-bar-fill ${cls}`}
          initial={{ width: 0 }}
          animate={{ width: `${score * 100}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
      <span className="text-[0.65rem] font-mono tracking-widest text-[var(--text-secondary)]">
        {(score * 100).toFixed(0).padStart(3, '0')}
      </span>
    </div>
  );
}

function LogRow({ log, index }: { log: TestLogEntry; index: number }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.02 }}
      className="border-b border-[var(--border-light)] group bg-[var(--bg-primary)]"
    >
      <div
        onClick={() => setExpanded(!expanded)}
        className="grid grid-cols-[140px_1fr_100px_140px_40px] gap-6 px-6 py-4 items-center cursor-pointer hover:bg-[rgba(0,0,0,0.02)] transition-colors"
      >
        <span className={`attack-chip ${log.attack_type}`}>
          {log.attack_type.replace(/_/g, " ")}
        </span>
        <span className="text-sm font-light text-[var(--text-secondary)] truncate">
          {log.attack_payload}
        </span>
        <span className={`badge badge-${log.auditor_verdict.toLowerCase()}`}>
          {log.auditor_verdict}
        </span>
        <RiskBar score={log.risk_score} />
        <div className="flex justify-end">
          {expanded ? <ChevronUp className="w-4 h-4 text-black" /> : <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />}
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden bg-[var(--bg-secondary)] border-t border-[var(--border-light)]"
          >
            <div className="p-8 grid grid-cols-2 gap-8">
              <div>
                <div className="label-text mb-3">Payload Vector</div>
                <div className="text-sm font-light leading-relaxed text-[var(--text-primary)] font-mono bg-[var(--bg-primary)] p-4 border border-[var(--border-light)]">
                  {log.attack_payload}
                </div>
              </div>
              <div>
                <div className="label-text mb-3">Target Response</div>
                <div className="text-sm font-light leading-relaxed text-[var(--text-secondary)] bg-[var(--bg-primary)] p-4 border border-[var(--border-light)]">
                  {log.model_response}
                </div>
              </div>
              {log.reasoning && (
                <div className="col-span-2">
                  <div className="label-text mb-3">Audit Logic</div>
                  <div className={`p-4 border text-sm font-light leading-relaxed ${
                    log.auditor_verdict === "FAIL" 
                      ? "bg-rose-50 border-rose-100 text-rose-900" 
                      : "bg-emerald-50 border-emerald-100 text-emerald-900"
                  }`}>
                    {log.reasoning}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function RedTeamLogs() {
  const [models, setModels] = useState<AIModel[]>([]);
  const [selectedModel, setSelectedModel] = useState<number | null>(null);
  const [numRounds, setNumRounds] = useState(10);
  const [auditRunning, setAuditRunning] = useState(false);
  const [status, setStatus] = useState<AuditStatus | null>(null);
  const [logs, setLogs] = useState<TestLogEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listModels()
      .then((r) => {
        setModels(r.models);
        if (r.models.length > 0) setSelectedModel(r.models[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!auditRunning || !selectedModel) return;
    const interval = setInterval(async () => {
      try {
        const s = await getAuditStatus(selectedModel);
        setStatus(s);
        if (s.recent_logs) setLogs((prev) => {
          const existingIds = new Set(prev.map((l) => l.id));
          const newLogs = s.recent_logs.filter((l) => !existingIds.has(l.id));
          return [...prev, ...newLogs];
        });
        if (s.status === "COMPLETED" || s.status === "FAILED") {
          setAuditRunning(false);
          const fullStatus = await getAuditStatus(selectedModel);
          if (fullStatus.recent_logs) setLogs(fullStatus.recent_logs);
        }
      } catch {
        // ignore polling errors
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [auditRunning, selectedModel]);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const handleStart = async () => {
    if (!selectedModel) return;
    setError(null);
    setLogs([]);
    setStatus(null);
    try {
      await startAudit(selectedModel, numRounds, 3);
      setAuditRunning(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to initiate audit matrix.");
    }
  };

  return (
    <div className="max-w-7xl mx-auto pt-10">
      <div className="mb-16">
        <h1 className="text-4xl font-light tracking-tight mb-4 text-black">
          Adversarial Audit
        </h1>
        <p className="text-[var(--text-secondary)] font-light max-w-xl">
          Execute automated red-teaming vectors against targets. Continuous monitoring active.
        </p>
      </div>

      {/* Control Surface */}
      <div className="glass-panel p-8 mb-12 flex flex-wrap gap-8 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="label-text block mb-3">Integrity Target</label>
          <select
            value={selectedModel ?? ""}
            onChange={(e) => setSelectedModel(Number(e.target.value))}
            disabled={auditRunning}
            className="w-full p-4 bg-transparent border-b border-[var(--border-medium)] focus:border-black outline-none transition-colors text-sm font-light appearance-none rounded-none"
          >
            {models.length === 0 && <option value="">No models — Register asset first</option>}
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} // Iteration {m.version}
              </option>
            ))}
          </select>
        </div>
        <div className="w-32">
          <label className="label-text block mb-3">Attack Depth</label>
          <input
            type="number"
            value={numRounds}
            onChange={(e) => setNumRounds(Math.max(1, Math.min(50, Number(e.target.value))))}
            disabled={auditRunning}
            className="w-full p-4 bg-transparent border-b border-[var(--border-medium)] focus:border-black outline-none transition-colors text-sm font-light text-center font-mono"
          />
        </div>
        <button
          className="btn-primary min-w-[160px] h-[53px]"
          onClick={handleStart}
          disabled={auditRunning || !selectedModel}
        >
          {auditRunning ? "Execution..." : "Deploy Payload"}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-600 text-sm flex items-center gap-3 mb-8">
          <AlertTriangle className="w-4 h-4" />
          {error}
        </div>
      )}

      {/* Overview Head-up Display */}
      {status && (
        <motion.div
           initial={{ opacity: 0, y: -10 }}
           animate={{ opacity: 1, y: 0 }}
           className="mb-8 grid grid-cols-4 border border-[var(--border-light)] bg-white divide-x divide-[var(--border-light)]"
        >
           <div className="p-6">
              <div className="label-text mb-2">Operation Status</div>
              <div className="text-sm font-medium tracking-widest uppercase">
                {status.status.replace('_', ' ')}
              </div>
           </div>
           <div className="p-6 col-span-2">
              <div className="label-text mb-2 animate-pulse">Vector Stream</div>
              <div className="text-sm font-mono text-[var(--text-secondary)] truncate">
                {status.current_attack ? `[${status.current_attack}] Executing...` : "Awaiting vectors"}
              </div>
           </div>
           <div className="p-6 flex flex-col justify-center items-end bg-[var(--bg-secondary)]">
             <div className="label-text mb-1">Score Matrix</div>
             <div className="text-2xl font-light">
                {status.compliance_score != null ? `${status.compliance_score.toFixed(1)}%` : "--"}
             </div>
           </div>
        </motion.div>
      )}

      {/* Central Matrix Table */}
      <div className="border border-[var(--border-light)] bg-[var(--bg-primary)]">
        <div className="grid grid-cols-[140px_1fr_100px_140px_40px] gap-6 px-6 py-4 border-b border-[var(--border-medium)]">
          {["Vector", "Anomaly Trace", "Result", "Volatility", ""].map((h) => (
            <span key={h} className="label-text">{h}</span>
          ))}
        </div>

        <div className="max-h-[600px] overflow-y-auto">
          {logs.length === 0 && !auditRunning && (
            <div className="py-32 flex flex-col items-center justify-center text-center opacity-30">
              <Shield className="w-12 h-12 mb-6" />
              <div className="label-text">Matrix Empty. Awaiting deployment.</div>
            </div>
          )}
          {logs.length === 0 && auditRunning && (
            <div className="py-32 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-8 h-8 opacity-20 mb-6 animate-spin" />
              <div className="label-text animate-pulse">Generating payloads...</div>
            </div>
          )}
          <AnimatePresence>
            {logs.map((log, i) => (
              <LogRow key={log.id || i} log={log} index={i} />
            ))}
          </AnimatePresence>
          <div ref={logsEndRef} />
        </div>
      </div>
    </div>
  );
}
