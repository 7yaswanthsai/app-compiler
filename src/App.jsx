import { useState, useCallback } from "react";
import Pipeline from "./components/Pipeline";
import EvalDashboard from "./components/EvalDashboard";
import SchemaViewer from "./components/SchemaViewer";
import "./styles/App.css";

export default function App() {
    const [tab, setTab] = useState("compiler");
    const [result, setResult] = useState(null);

    const handleResult = useCallback((r) => {
        setResult(r);
        if (r?.success) setTab("output");
    }, []);

    return (
        <div className="app">
            <header className="app-header">
                <div className="header-left">
                    <div className="logo">
                        <span className="logo-bracket">[</span>
                        <span className="logo-text">APP</span>
                        <span className="logo-accent">COMPILER</span>
                        <span className="logo-bracket">]</span>
                    </div>
                    <span className="logo-tagline">Natural Language → Executable App Schema</span>
                </div>
                <nav className="app-nav">
                    {[
                        { id: "compiler", label: "Compiler", icon: "⚙" },
                        { id: "output", label: "Output", icon: "◈", disabled: !result },
                        { id: "eval", label: "Evaluation", icon: "◎" },
                    ].map((t) => (
                        <button
                            key={t.id}
                            className={`nav-btn ${tab === t.id ? "active" : ""} ${t.disabled ? "disabled" : ""}`}
                            onClick={() => !t.disabled && setTab(t.id)}
                        >
                            <span className="nav-icon">{t.icon}</span>
                            {t.label}
                        </button>
                    ))}
                </nav>
            </header>

            <main className="app-main">
                {tab === "compiler" && <Pipeline onResult={handleResult} />}
                {tab === "output" && result && <SchemaViewer result={result} />}
                {tab === "eval" && <EvalDashboard />}
            </main>
        </div>
    );
}