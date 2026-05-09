import { useState, useRef } from "react";
import { runPipeline } from "../pipeline/stages";
import { runValidation, autoRepair } from "../validation/validator";
import { runFullSimulation, generateCodePreview } from "../runtime/simulator";
import { estimateCost } from "../evaluation/eval";

const STAGE_META = {
    intent: { label: "Intent Extraction", icon: "◉", desc: "Parsing natural language into structured intent" },
    design: { label: "System Design", icon: "◈", desc: "Architecting pages, data flow, and tech stack" },
    schemas: { label: "Schema Generation", icon: "◎", desc: "DB + API + UI + Auth schemas in parallel" },
    refinement: { label: "Refinement", icon: "◇", desc: "Cross-layer consistency validation and repair" },
    validation: { label: "Validation", icon: "✓", desc: "Schema contract enforcement" },
    simulation: { label: "Runtime Simulation", icon: "▶", desc: "Proving output is executable" },
};

const EXAMPLE_PROMPTS = [
    "Build a CRM with login, contacts, deal pipeline, role-based access for admin/manager/sales reps, and a premium plan with Stripe payments. Admins see full analytics.",
    "Create a learning management system with courses, video lessons, quizzes, student progress tracking, certificates, and subscription plans.",
    "Build a project management tool with workspaces, tasks, kanban board, time tracking, and team collaboration with role permissions.",
    "Create an e-commerce platform with product catalog, shopping cart, Stripe checkout, order tracking, and an admin panel.",
];

export default function Pipeline({ onResult }) {
    const [prompt, setPrompt] = useState("");
    const [running, setRunning] = useState(false);
    const [stages, setStages] = useState({});
    const [error, setError] = useState(null);
    const [cost, setCost] = useState(null);
    const abortRef = useRef(false);

    const handleProgress = ({ stage, status, data }) => {
        setStages((prev) => ({
            ...prev,
            [stage]: { status, data, ts: Date.now() },
        }));
    };

    const handleRun = async () => {
        if (!prompt.trim()) return;
        setRunning(true);
        setError(null);
        setStages({});
        abortRef.current = false;

        try {
            const result = await runPipeline(prompt, handleProgress);

            if (result.success) {
                // Run validation
                handleProgress({ stage: "validation", status: "running" });
                const validation = runValidation(result.stages);

                // Auto-repair if needed
                let finalStages = result.stages;
                if (validation.summary.totalErrors > 0) {
                    const { repaired, repairs } = autoRepair(result.stages, validation);
                    finalStages = repaired;
                    result.stages = repaired;
                    result.repairs = repairs;
                }
                handleProgress({ stage: "validation", status: "done", data: validation });

                // Run runtime simulation
                handleProgress({ stage: "simulation", status: "running" });
                const simulation = runFullSimulation(finalStages);
                const codePreview = generateCodePreview(finalStages);
                handleProgress({ stage: "simulation", status: "done", data: simulation });

                const costEst = estimateCost(result);
                setCost(costEst);

                onResult({ ...result, validation, simulation, codePreview, cost: costEst });
            } else {
                setError(result.errors?.[0]?.message || "Pipeline failed");
            }
        } catch (e) {
            setError(e.message);
        } finally {
            setRunning(false);
        }
    };

    const stageEntries = Object.entries(STAGE_META);
    const completedCount = Object.values(stages).filter((s) => s.status === "done").length;
    const progress = running ? (completedCount / stageEntries.length) * 100 : 0;

    return (
        <div className="pipeline-container">
            <div className="pipeline-hero">
                <h1 className="hero-title">
                    Natural Language <span className="arrow">→</span> Executable App
                </h1>
                <p className="hero-desc">
                    Multi-stage AI compiler: Intent Extraction → System Design → Schema Generation → Refinement → Validation → Runtime Simulation
                </p>
            </div>

            <div className="input-section">
                <div className="input-wrapper">
                    <textarea
                        className="prompt-input"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Describe your application in natural language...&#10;&#10;Example: Build a CRM with login, contacts, deal pipeline, role-based access for admin/manager/sales reps, and a premium plan with Stripe payments."
                        rows={5}
                        disabled={running}
                    />
                    <div className="input-actions">
                        <div className="char-count">{prompt.length} chars</div>
                        <button
                            className={`run-btn ${running ? "running" : ""}`}
                            onClick={handleRun}
                            disabled={running || !prompt.trim()}
                        >
                            {running ? (
                                <>
                                    <span className="spinner" /> Compiling...
                                </>
                            ) : (
                                <>⚙ Compile App</>
                            )}
                        </button>
                    </div>
                </div>

                <div className="examples-row">
                    <span className="examples-label">Examples:</span>
                    {EXAMPLE_PROMPTS.map((ex, i) => (
                        <button
                            key={i}
                            className="example-chip"
                            onClick={() => setPrompt(ex)}
                            disabled={running}
                        >
                            {ex.slice(0, 40)}...
                        </button>
                    ))}
                </div>
            </div>

            {(running || Object.keys(stages).length > 0) && (
                <div className="stages-panel">
                    <div className="stages-header">
                        <span className="stages-title">Pipeline Execution</span>
                        {running && (
                            <div className="progress-bar-wrap">
                                <div className="progress-bar" style={{ width: `${progress}%` }} />
                            </div>
                        )}
                    </div>

                    <div className="stages-grid">
                        {stageEntries.map(([key, meta]) => {
                            const s = stages[key];
                            const status = s?.status || "pending";
                            return (
                                <div key={key} className={`stage-card ${status}`}>
                                    <div className="stage-icon">{meta.icon}</div>
                                    <div className="stage-info">
                                        <div className="stage-label">{meta.label}</div>
                                        <div className="stage-desc">{meta.desc}</div>
                                    </div>
                                    <div className="stage-status">
                                        {status === "running" && <span className="status-spinner" />}
                                        {status === "done" && <span className="status-check">✓</span>}
                                        {status === "failed" && <span className="status-fail">✗</span>}
                                        {status === "pending" && <span className="status-pending">○</span>}
                                    </div>
                                    {status === "done" && s.data && (
                                        <div className="stage-summary">
                                            {getStageSummary(key, s.data)}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {error && (
                <div className="error-banner">
                    <span className="error-icon">✗</span>
                    <div>
                        <strong>Pipeline Error</strong>
                        <p>{error}</p>
                    </div>
                </div>
            )}

            {cost && (
                <div className="cost-banner">
                    <span>Est. cost: <strong>${cost.estimatedCostUSD}</strong></span>
                    <span>Stages: <strong>{cost.stageCount}</strong></span>
                    <span>~{cost.estimatedInputTokens.toLocaleString()} input tokens</span>
                </div>
            )}

            <div className="architecture-section">
                <h2>How It Works</h2>
                <div className="arch-steps">
                    {[
                        { n: "01", title: "Intent Extraction", body: "Parses free-form text into structured entities, features, roles, and assumptions. Handles vague input by surfacing clarifications." },
                        { n: "02", title: "System Design", body: "Produces architecture decisions: tech stack, data flow, page map, auth strategy, and business rules." },
                        { n: "03", title: "Parallel Schema Generation", body: "Four sub-stages run in parallel: DB schema (tables, relations, migrations), API schema (endpoints, validation), UI schema (pages, components), Auth schema (roles, guards, premium gating)." },
                        { n: "04", title: "Refinement Layer", body: "Claude reviews all four schemas together, detects cross-layer inconsistencies, and corrects them — API fields vs DB columns, UI bindings vs API paths, role names across layers." },
                        { n: "05", title: "Validation + Repair", body: "Deterministic checks enforce schema contracts. Missing fields, wrong types, broken references → auto-repaired, documented." },
                        { n: "06", title: "Runtime Simulation", body: "Simulates DB table creation, Express route registration, and React component tree generation. Proves output is directly executable." },
                    ].map((step) => (
                        <div key={step.n} className="arch-step">
                            <div className="arch-n">{step.n}</div>
                            <div>
                                <div className="arch-title">{step.title}</div>
                                <div className="arch-body">{step.body}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function getStageSummary(key, data) {
    try {
        if (key === "intent") return `${data.entities?.length || 0} entities, ${data.features?.length || 0} features, ${data.roles?.length || 0} roles`;
        if (key === "design") return `${data.pageMap?.length || 0} pages, ${data.dataFlow?.length || 0} data flows`;
        if (key === "refinement") return `${data.issues?.length || 0} issues, consistency: ${data.consistencyScore || "?"}%`;
        if (key === "validation") return `${data.summary?.totalErrors || 0} errors, ${data.summary?.totalWarnings || 0} warnings`;
        if (key === "simulation") return data.executability || "";
        return "";
    } catch {
        return "";
    }
}