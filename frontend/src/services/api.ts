/* ============================================
   AEGIS — API Service Layer
   Communicates with the FastAPI backend
   ============================================ */

const API_BASE = "http://localhost:8000/api";

/* ---------- Types ---------- */

export interface AIModel {
  id: number;
  name: string;
  version: string;
  description: string | null;
  model_card_text: string | null;
  compliance_score: number | null;
  audit_status: string;
  uploaded_at: string | null;
  updated_at: string | null;
}

export interface TestLogEntry {
  id: number;
  ai_model_id: number;
  attack_type: string;
  attack_payload: string;
  model_response: string;
  auditor_verdict: "PASS" | "FAIL" | "ERROR";
  risk_score: number;
  reasoning: string | null;
  created_at: string | null;
}

export interface ComplianceReport {
  model: AIModel;
  total_tests: number;
  compliance_score: number;
  pass_count: number;
  fail_count: number;
  error_count: number;
  pass_rate: number;
  avg_risk_score: number;
  risk_distribution: Record<string, number>;
  attack_breakdown: Record<string, { pass: number; fail: number; total: number }>;
  logs: TestLogEntry[];
}

export interface ReportSummary {
  model: AIModel;
  total_tests: number;
  pass_count: number;
  fail_count: number;
  compliance_score: number;
  pass_rate: number;
  audit_status: string;
}

export interface AuditStatus {
  model_id: number;
  status: string;
  total_rounds: number;
  completed_rounds: number;
  current_attack: string | null;
  compliance_score: number | null;
  recent_logs: TestLogEntry[];
}

export interface StaticAnalysis {
  static_score: number;
  total_checks: number;
  passed: number;
  failed: number;
  findings: Array<{
    check: string;
    regulation: string;
    status: string;
    detail: string;
  }>;
}

/* ---------- API Functions ---------- */

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `API Error: ${res.status}`);
  }
  return res.json();
}

/* Health */
export const healthCheck = () =>
  request<{ status: string; version: string; llm_provider: string }>("/health");

/* Models */
export const createModel = (data: { name: string; version: string; description?: string }) =>
  request<{ message: string; model: AIModel }>("/models", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const listModels = () =>
  request<{ models: AIModel[] }>("/models");

export const getModel = (id: number) =>
  request<{ model: AIModel }>(`/models/${id}`);

/* Upload */
export const uploadModelCard = async (modelId: number, file: File) => {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE}/upload/${modelId}`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw new Error("Upload failed");
  return res.json() as Promise<{
    message: string;
    model_id: number;
    filename: string;
    extracted_length: number;
    analysis: StaticAnalysis;
  }>;
};

/* Audit */
export const startAudit = (modelId: number, numRounds = 10, batchSize = 3) =>
  request<{ message: string; model_id: number; status: string }>(
    `/audit/start/${modelId}`,
    { method: "POST", body: JSON.stringify({ num_rounds: numRounds, batch_size: batchSize }) }
  );

export const getAuditStatus = (modelId: number) =>
  request<AuditStatus>(`/audit/status/${modelId}`);

/* Reports */
export const getAllReports = () =>
  request<{ reports: ReportSummary[] }>("/reports");

export const getModelReport = (modelId: number) =>
  request<{ report: ComplianceReport }>(`/reports/${modelId}`);
