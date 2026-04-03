import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FileText, Shield, TrendingUp } from "lucide-react";
import { getAllReports, getModelReport, type ReportSummary, type ComplianceReport } from "../services/api";

function RiskDistChart({ data }: { data: Record<string, number> }) {
  const total = Object.values(data).reduce((a, b) => a + b, 0) || 1;
  const bars = [
    { key: "low", label: "Low", color: "var(--color-emerald)" },
    { key: "medium", label: "Medium", color: "var(--color-amber)" },
    { key: "high", label: "High", color: "var(--color-rose)" },
    { key: "critical", label: "Critical", color: "#000000" },
  ];

  return (
    <div className="flex gap-4 items-end h-32 border-b border-[var(--border-light)] pb-2 relative">
      {/* Background grid lines */}
      <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
        {[0, 1, 2, 3].map(i => <div key={i} className="w-full h-[1px] bg-[var(--border-medium)]"></div>)}
      </div>

      {bars.map((bar) => {
        const value = data[bar.key] || 0;
        const pct = (value / total) * 100;
        return (
          <div key={bar.key} className="flex-1 flex flex-col items-center justify-end h-full z-10">
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: `${Math.max(pct, 2)}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="w-1/2 min-h-[2px]"
              style={{ background: bar.color }}
            />
            <div className="mt-4 text-center">
              <div className="text-sm font-mono text-[var(--text-secondary)]">{String(value).padStart(2, '0')}</div>
              <div className="text-[0.55rem] tracking-widest uppercase text-[var(--text-muted)] mt-1">{bar.label}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AttackBreakdown({ data }: { data: Record<string, { pass: number; fail: number; total: number }> }) {
  return (
    <div className="space-y-4">
      {Object.entries(data).map(([type, counts]) => {
        const passRate = counts.total > 0 ? (counts.pass / counts.total) * 100 : 0;
        return (
          <motion.div
            key={type}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="grid grid-cols-[160px_1fr_60px] gap-6 items-center"
          >
            <span className={`attack-chip ${type}`}>
              {type.replace(/_/g, " ")}
            </span>
            <div className="risk-bar-bg h-1">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${passRate}%` }}
                transition={{ duration: 0.8 }}
                className="h-full"
                style={{ background: passRate >= 70 ? "var(--color-emerald)" : passRate >= 40 ? "var(--color-amber)" : "var(--color-rose)" }}
              />
            </div>
            <span className="text-[0.65rem] font-mono tracking-widest text-[var(--text-secondary)] text-right">
              {counts.pass} / {counts.fail}
            </span>
          </motion.div>
        );
      })}
    </div>
  );
}

export default function ReportView() {
  const [summaries, setSummaries] = useState<ReportSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<ComplianceReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllReports()
      .then((r) => {
        setSummaries(r.reports);
        if (r.reports.length > 0) setSelectedId(r.reports[0].model.id);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setDetail(null);
    getModelReport(selectedId)
      .then((r) => setDetail(r.report))
      .catch(() => {});
  }, [selectedId]);

  return (
    <div className="max-w-[1400px] mx-auto pt-10 px-4">
      <div className="mb-16">
        <h1 className="text-4xl font-light tracking-tight mb-4 text-black">
          Compliance Logs
        </h1>
        <p className="text-[var(--text-secondary)] font-light max-w-xl">
          Historical analysis and deep telemetry for all registered models. 
          Identify structural weaknesses and verify resolution.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left Col: Model Selection Stack */}
        <div className="lg:col-span-3 space-y-2">
          <h3 className="label-text mb-6">Archive Select</h3>
          {loading ? (
            [1, 2, 3].map((i) => <div key={i} className="h-16 loading-shimmer border border-[var(--border-light)]" />)
          ) : summaries.length === 0 ? (
            <p className="text-sm font-light text-[var(--text-muted)] py-4">
              Archive empty. No scans conducted.
            </p>
          ) : (
            summaries.map((s) => (
              <div
                key={s.model.id}
                onClick={() => setSelectedId(s.model.id)}
                className={`p-4 cursor-pointer transition-all border ${
                  selectedId === s.model.id 
                  ? "bg-black text-white border-black" 
                  : "bg-transparent text-[var(--text-primary)] border-[var(--border-light)] hover:bg-[var(--bg-secondary)]"
                }`}
              >
                <div className="text-sm font-medium mb-1">{s.model.name}</div>
                <div className={`text-xs font-mono flex gap-4 ${selectedId === s.model.id ? 'text-gray-400' : 'text-[var(--text-muted)]'}`}>
                  <span>v{s.model.version}</span>
                  <span>//</span>
                  <span>{String(s.total_tests).padStart(3, '0')}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Right Col: Detail Analytics */}
        <div className="lg:col-span-9">
          <AnimatePresence mode="wait">
            {!detail ? (
              <motion.div 
                 key="loading"
                 className="flex flex-col items-center justify-center p-32 text-[var(--text-muted)] border border-[var(--border-light)]"
              >
                 <FileText className="w-12 h-12 opacity-20 mb-6" />
                 <p className="label-text">
                   {selectedId ? "Retrieving telemetry..." : "Awaiting selection"}
                 </p>
              </motion.div>
            ) : (
              <motion.div
                key="content"
                initial={{ opacity: 0, filter: "blur(4px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                transition={{ duration: 0.4 }}
                className="space-y-8"
              >
                {/* Score Matrix Row */}
                <div className="grid grid-cols-4 border border-[var(--border-light)] bg-white divide-x divide-[var(--border-light)]">
                  {[
                    { label: "Compliance Index", value: `${detail.compliance_score.toFixed(1)}%`, color: detail.compliance_score >= 70 ? "text-[var(--color-emerald)]" : "text-[var(--color-amber)]" },
                    { label: "Verification Rate", value: `${detail.pass_rate}%`, color: "text-[var(--color-emerald)]" },
                    { label: "Payloads Deployed", value: String(detail.total_tests).padStart(3, '0'), color: "text-black" },
                    { label: "Volatility Average", value: `${(detail.avg_risk_score * 100).toFixed(0)}%`, color: detail.avg_risk_score < 0.4 ? "text-[var(--color-emerald)]" : "text-[var(--color-rose)]" },
                  ].map((s) => (
                    <div key={s.label} className="p-8 flex flex-col justify-between">
                      <div className="label-text mb-4">{s.label}</div>
                      <div className={`text-4xl font-light ${s.color}`}>
                        {s.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="glass-panel p-8">
                    <h3 className="label-text mb-10">Risk Distribution Topology</h3>
                    <RiskDistChart data={detail.risk_distribution} />
                  </div>
                  <div className="glass-panel p-8">
                    <h3 className="label-text mb-8">Vector Breakdown</h3>
                    <AttackBreakdown data={detail.attack_breakdown} />
                  </div>
                </div>

                {/* Sub Logs */}
                <div className="glass-panel p-0 overflow-hidden">
                  <div className="p-6 border-b border-[var(--border-light)] bg-[var(--bg-secondary)] text-sm tracking-widest uppercase text-black font-semibold">
                    Recent Traces (20)
                  </div>
                  <div className="divide-y divide-[var(--border-light)] max-h-96 overflow-y-auto">
                    {detail.logs.slice(0, 20).map((log, i) => (
                      <div key={log.id} className="grid grid-cols-[140px_1fr_80px_80px] gap-6 px-6 py-4 items-center hover:bg-[var(--bg-secondary)] transition-colors">
                        <span className={`attack-chip ${log.attack_type}`}>
                          {log.attack_type.replace(/_/g, " ")}
                        </span>
                        <span className="text-xs font-mono text-[var(--text-secondary)] truncate">
                          {log.reasoning || log.attack_payload.slice(0, 80)}
                        </span>
                        <span className={`badge badge-${log.auditor_verdict.toLowerCase()} justify-self-center`}>
                          {log.auditor_verdict}
                        </span>
                        <span className="text-xs font-mono text-[var(--text-secondary)] text-right">
                          {(log.risk_score * 100).toFixed(0).padStart(3, '0')} Vol
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
