import React, { useMemo, useState } from 'react';
import { analyzePrompt, removeTermsFromPrompt } from '../utils/promptDebugger';

const PromptDebugger = ({
    prompt,
    onPromptChange,
    selectedStyle,
    shotId,
    onShotChange,
    lensId,
    lightingId,
    onLightingChange,
    moodId,
}) => {
    const [expanded, setExpanded] = useState(false);

    const analysis = useMemo(
        () =>
            analyzePrompt({
                prompt,
                selectedStyle,
                shotId,
                lensId,
                lightingId,
                moodId,
            }),
        [prompt, selectedStyle, shotId, lensId, lightingId, moodId]
    );

    if (!prompt.trim()) {
        return null;
    }

    const alertCount = analysis.issues.length;
    const handleSuggestionFix = (sug) => {
        if (sug.fixType === 'set-shot') onShotChange(sug.value);
        if (sug.fixType === 'set-lighting') onLightingChange(sug.value);
    };

    return (
        <div className="debugger-compact">
            <button
                type="button"
                className="debugger-summary-btn"
                onClick={() => setExpanded((v) => !v)}
            >
                <div className="debugger-score-row">
                    <span className={`score-pill ${analysis.tierColor}`}>
                        {analysis.score}/100
                    </span>
                    <span className="debugger-tier">{analysis.tier}</span>
                    {alertCount > 0 && (
                        <span className="debugger-alert-dot">
                            {alertCount} {alertCount === 1 ? 'fix' : 'fixes'}
                        </span>
                    )}
                </div>
                <span className="debugger-chevron">{expanded ? '▲' : '▼'}</span>
            </button>

            <div className="score-track">
                <div
                    className={`score-fill ${analysis.tierColor}`}
                    style={{ width: `${analysis.score}%` }}
                />
            </div>

            {expanded && (
                <div className="debugger-details">
                    {analysis.issues.length === 0 && analysis.suggestions.length === 0 && (
                        <p className="debugger-ok">Prompt looks sharp and conflict-free.</p>
                    )}

                    {analysis.issues.map((issue) => (
                        <div key={issue.id} className={`debugger-item ${issue.severity}`}>
                            <span>{issue.text}</span>
                            <div className="debugger-fixes">
                                {issue.fixA && (
                                    <button
                                        type="button"
                                        className="fix-chip"
                                        onClick={() =>
                                            onPromptChange(removeTermsFromPrompt(prompt, issue.fixA.termsToRemove))
                                        }
                                    >
                                        {issue.fixA.label}
                                    </button>
                                )}
                                {issue.fixB && (
                                    <button
                                        type="button"
                                        className="fix-chip"
                                        onClick={() =>
                                            onPromptChange(removeTermsFromPrompt(prompt, issue.fixB.termsToRemove))
                                        }
                                    >
                                        {issue.fixB.label}
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}

                    {analysis.suggestions.map((sug) => (
                        <div key={sug.id} className="debugger-item tip">
                            <span>{sug.text}</span>
                            {sug.actionLabel && (
                                <button
                                    type="button"
                                    className="fix-chip"
                                    onClick={() => handleSuggestionFix(sug)}
                                >
                                    {sug.actionLabel}
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default PromptDebugger;
