import { useState } from "react";
import { EVAL_DATASET, MetricsTracker, estimateCost } from "../evaluation/eval";
import { runPipeline } from "../pipeline/stages";
import { runValidation } from "../validation/validator";

const tracker = new MetricsTracker();

export default function EvalDashboard() {
    const [results, setResults] = useState({});
    const [running, setRunning] = useState(null);
    const [metrics, setMetrics] = useState(null);
    const [batchRunning, setBatchRunning] = useState(false);
    const [batchProgress, setBatchProgress] = useState(0);

    const runSingle = async (item) => {
        setRunning(item.id);
        try {
            const result = await runPipeline(item.prompt, () => { });
            let validation = null;
            if (result.success) {
                validation = runValidation(result.stages);
            }
            const entry = tracker.record(item.id, result, validation);
            setResults((prev) => ({ ...prev, [item.id]: { result, validation, entry } }));
            setMetrics(tracker.getMetrics());
        } catch (e) {
            setResults((prev) => ({ ...prev, [item.id]: { error: e.message } }));
        } finally {
            setRunning(null);
        }
    };

    const runBatch = async (subset) => {
        setBatchRunning(true);
        setBatchProgress(0);
        const items = subset === "all"
            ? [...EVAL_DATASET.real_products, ...EVAL_DATASET.edge_cases]
            : subset === "real"
                ? EVAL_DATASET.real_products
                : EVAL_DATASET.edge_cases;

        for (let i = 0; i < items.length; i++) {
            if (!batchRunning) break;
            await runSingle(items[i]);
            setBatchProgress(Math.round(((i + 1) / items.length) * 100));
            // Small delay between calls to avoid rate limiting
            await new Promise((r) => setTimeout(r, 1000));
        }
        setBatchRunning(false);
    };

    return (
        <div className="eval-container">
            <div className="eval-header">
                <h2>Evaluation Framework</h2>
                <p>
                    10 real product prompts + 10 edge cases. Run individually or as a batch to generate actual metrics.
                </p>
                <div className="batch-actions">
                    <button
                        className="batch-btn"
                        onClick={() => runBatch("real")}
                        disabled={batchRunning || !!running}
                    >
                        Run Real Products (10)
                    </button>
                    <button
                        className="batch-btn"
                        onClick={() => runBatch("edge")}
                        disabled={batchRunning || !!running}
                    >
                        Run Edge Cases (10)
                    </button>
                    <button
                        className="batch-btn primary"
                        onClick={() => runBatch("all")}
                        disabled={batchRunning || !!running}
                    >
                        Run All 20
                    </button>
                </div>
                {batchRunning && (
                    <div className="batch-progress-wrap">
                        <div className="batch-progress-bar" style={{ width: `${batchProgress}%` }} />
                        <span>{batchProgress}%</span>
                    </div>
                )}
            </div>

            {metrics && <MetricsPanel metrics={metrics} />}

            <div className="eval-sections">
                <EvalSection
                    title="Real Product Prompts"
                    items={EVAL_DATASET.real_products}
                    results={results}
                    running={running}
                    onRun={runSingle}
                />
                <EvalSection
                    title="Edge Cases"
                    items={EVAL_DATASET.edge_cases}
                    results={results}
                    running={running}
                    onRun={runSingle}
                />
            </div>
        </div>
    );
}

function MetricsPanel({ metrics }) {
    return (
        <div className="metrics-panel">
            <h3>Live Metrics</h3>
            <div className="metrics-grid">
                {[
                    { label: "Success Rate", value: metrics.successRate, highlight: true },
                    { label: "Avg Latency", value: metrics.avgLatencySec },
                    { label: "Avg Consistency", value: metrics.avgConsistencyScore + "%" },
                    { label: "Avg Retries", value: metrics.avgRetries },
                    { label: "Avg Errors", value: metrics.avgValidationErrors },
                    { label: "Total Runs", value: metrics.total },
                ].map((m) => (
                    <div key={m.label} className={`metric-card ${m.highlight ? "highlight" : ""}`}>
                        <div className="metric-value">{m.value}</div>
                        <div className="metric-label">{m.label}</div>
                    </div>
                ))}
            </div>
            {Object.keys(metrics.byCategory).length > 0 && (
                <div className="category-breakdown">
                    {Object.entries(metrics.byCategory).map(([cat, data]) => (
                        <div key={cat} className="cat-row">
                            <span className="cat-name">{cat.replace("_", " ")}</span>
                            <div className="cat-bar-wrap">
                                <div
                                    className="cat-bar"
                                    style={{ width: `${(data.success / data.total) * 100}%` }}
                                />
                            </div>
                            <span className="cat-rate">{data.success}/{data.total}</span>
                        </div>
                    ))}
                </div>
            )}
            {Object.keys(metrics.failureTypes).length > 0 && (
                <div className="failure-types">
                    <span className="ft-label">Failure Types:</span>
                    {Object.entries(metrics.failureTypes).map(([type, count]) => (
                        <span key={type} className="ft-chip">{type}: {count}</span>
                    ))}
                </div>
            )}
        </div>
    );
}

function EvalSection({ title, items, results, running, onRun }) {
    return (
        <div className="eval-section">
            <h3 className="eval-section-title">{title}</h3>
            <div className="eval-items">
                {items.map((item) => {
                    const res = results[item.id];
                    const isRunning = running === item.id;
                    const status = isRunning ? "running" : res ? (res.error ? "error" : res.result?.success ? "success" : "failed") : "pending";

                    return (
                        <div key={item.id} className={`eval-item ${status}`}>
                            <div className="eval-item-header">
                                <span className="eval-id">{item.id}</span>
                                <span className={`eval-category ${item.category}`}>{item.category}</span>
                                <span className="eval-label">{item.label}</span>
                                <div className="eval-item-actions">
                                    {res?.entry?.latencyMs && (
                                        <span className="eval-latency">{(res.entry.latencyMs / 1000).toFixed(1)}s</span>
                                    )}
                                    {res?.entry?.consistencyScore != null && (
                                        <span className="eval-score">{res.entry.consistencyScore}%</span>
                                    )}
                                    <button
                                        className={`run-single-btn ${isRunning ? "running" : ""}`}
                                        onClick={() => onRun(item)}
                                        disabled={isRunning || !!running}
                                    >
                                        {isRunning ? "▶ Running..." : res ? "↺ Re-run" : "▶ Run"}
                                    </button>
                                </div>
                            </div>
                            <div className="eval-prompt">{item.prompt}</div>
                            {item.expectedBehavior && (
                                <div className="eval-expected">Expected: {item.expectedBehavior}</div>
                            )}
                            {res && !res.error && res.validation && (
                                <div className="eval-result-summary">
                                    <span className={`val-badge ${res.validation.summary.allValid ? "ok" : "warn"}`}>
                                        {res.validation.summary.allValid ? "✓ Valid" : `${res.validation.summary.totalErrors} errors`}
                                    </span>
                                    <span className="val-info">{res.validation.summary.totalWarnings} warnings</span>
                                    {res.result?.stages?.intent?.entities?.length > 0 && (
                                        <span className="val-info">
                                            {res.result.stages.intent.entities.length} entities, {res.result.stages.dbSchema?.tables?.length || 0} tables, {res.result.stages.apiSchema?.endpoints?.length || 0} endpoints
                                        </span>
                                    )}
                                </div>
                            )}
                            {res?.error && (
                                <div className="eval-error">{res.error}</div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}