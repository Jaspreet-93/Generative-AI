import React, { useMemo } from 'react';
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

    const handleSuggestionFix = (sug) => {
        if (sug.fixType === 'set-shot') onShotChange(sug.value);
        if (sug.fixType === 'set-lighting') onLightingChange(sug.value);
    };

    return (
        <div className="debugger-box">
            <div className="debugger-header">
                <div className="debugger-score-row">
                    <span className={`score-pill ${analysis.tierColor}`}>
                        {analysis.score}/100
                    </span>
                    <span className="debugger-tier">Accuracy: {analysis.tier}</span>
                </div>
                {analysis.strengths.length > 0 && (
                    <span className="debugger-strengths">
                        {analysis.strengths.slice(0, 2).join(' • ')}
                    </span>
                )}
            </div>

            <div className="score-track">
                <div
                    className={`score-fill ${analysis.tierColor}`}
                    style={{ width: `${analysis.score}%` }}
                />
            </div>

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
    );
};

export default PromptDebugger;
