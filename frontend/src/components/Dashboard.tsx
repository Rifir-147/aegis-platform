import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ShieldCheck, AlertTriangle } from "lucide-react";
import { listModels, type AIModel } from "../services/api";

export default function Dashboard() {
  const [models, setModels] = useState<AIModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchModels();
  }, []);

  const fetchModels = async () => {
    try {
      const data = await listModels();
      setModels(data.models);
    } catch (err) {
      setError("Failed to reach Aegis core systems.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const calculateSystemHealth = () => {
    if (models.length === 0) return 100;
    const completed = models.filter((m) => m.audit_status === "COMPLETED");
    if (completed.length === 0) return 100;

    const totalScore = completed.reduce((acc, m) => acc + (m.compliance_score || 0), 0);
    return Math.round(totalScore / completed.length);
  };

  const healthScore = calculateSystemHealth();

  return (
    <div className="max-w-6xl mx-auto">
      {/* Hero Header */}
      <div className="mb-20">
        <h1 className="text-5xl md:text-7xl font-light tracking-tighter mb-6 text-black select-none">
          Global <br /> <span className="font-medium">Compliance.</span>
        </h1>
        <p className="text-[var(--text-secondary)] max-w-xl text-lg font-light leading-relaxed">
          Real-time monitoring and adversarial evaluation of deployed AI assets. Ensuring structural integrity against targeted exploits.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16">
        {/* Left Column: Health & Stats */}
        <div className="lg:col-span-4 space-y-8">
          <div className="glass-panel p-8 relative overflow-hidden group">
            <h3 className="label-text mb-8">System Integrity Index</h3>
            
            <div className="flex items-baseline gap-2 mb-4">
              <span className="text-7xl font-light tracking-tighter">{healthScore}</span>
              <span className="text-xl text-[var(--text-muted)]">/ 100</span>
            </div>
            
            <div className="risk-bar-bg mt-6">
              <div 
                className={`risk-bar-fill ${healthScore > 80 ? 'risk-low' : healthScore > 50 ? 'risk-medium' : 'risk-high'}`}
                style={{ width: `${healthScore}%` }}
              />
            </div>
            
            <p className="text-xs text-[var(--text-muted)] mt-4 uppercase tracking-widest mt-8">
              {healthScore > 80 ? "Nominal Operations" : "Elevated Risk Detected"}
            </p>

            {/* Decorative crosshairs */}
            <div className="absolute top-4 right-4 w-4 h-4 border-t border-r border-[var(--border-medium)] opacity-50 transition-opacity group-hover:opacity-100" />
            <div className="absolute bottom-4 left-4 w-4 h-4 border-b border-l border-[var(--border-medium)] opacity-50 transition-opacity group-hover:opacity-100" />
          </div>

          <div className="glass-panel p-8">
            <h3 className="label-text mb-6">Asset Distribution</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="block text-4xl font-light mb-1">{models.length}</span>
                <span className="text-[0.6rem] uppercase tracking-widest text-[var(--text-muted)]">Registered</span>
              </div>
              <div>
                <span className="block text-4xl font-light mb-1">
                  {models.filter(m => m.audit_status === 'COMPLETED').length}
                </span>
                <span className="text-[0.6rem] uppercase tracking-widest text-[var(--text-muted)]">Audited</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Asset List */}
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between mb-8 pb-4 border-b border-[var(--border-light)]">
            <h2 className="label-text">Monitored Assets</h2>
            <Link to="/models" className="text-[0.65rem] uppercase tracking-widest hover:text-black transition-colors flex items-center gap-1 group">
              View Directory <ChevronRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-20 loading-shimmer border border-[var(--border-light)]" />
              ))}
            </div>
          ) : error ? (
            <div className="p-4 border border-rose-200 bg-rose-50/50 text-rose-500 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> {error}
            </div>
          ) : models.length === 0 ? (
            <div className="glass-panel p-12 text-center">
              <ShieldCheck className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-4 opacity-50" />
              <p className="text-[var(--text-secondary)] font-light mb-6">No assets currently registered in the Aegis matrix.</p>
              <Link to="/models" className="btn-primary">
                Register First Asset
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {models.slice(0, 5).map((model) => (
                <Link
                  key={model.id}
                  to={`/red-team?model=${model.id}`}
                  className="glass-card flex items-center justify-between p-6 group"
                >
                  <div className="flex items-center gap-6">
                    <div className="w-10 h-10 bg-[var(--bg-secondary)] flex items-center justify-center border border-[var(--border-light)]">
                      <span className="text-xs font-mono text-[var(--text-muted)]">
                        {String(model.id).padStart(2, '0')}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-lg font-medium tracking-tight mb-1 group-hover:text-black transition-colors">
                        {model.name}
                      </h4>
                      <div className="flex items-center gap-3">
                        <span className="text-[0.65rem] uppercase tracking-widest text-[var(--text-muted)]">
                          v{model.version}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-8">
                    {model.audit_status === "COMPLETED" ? (
                      <div className="text-right">
                        <span className="block text-2xl font-light">{model.compliance_score}</span>
                        <span className="text-[0.55rem] uppercase tracking-widest text-[var(--text-muted)]">Score</span>
                      </div>
                    ) : (
                      <span className={`badge ${
                        model.audit_status === 'PENDING' ? 'badge-running' :
                        model.audit_status === 'IN_PROGRESS' ? 'badge-running border-black' :
                        'badge-fail'
                      }`}>
                        {model.audit_status.replace('_', ' ')}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-black group-hover:translate-x-1 transition-all" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
