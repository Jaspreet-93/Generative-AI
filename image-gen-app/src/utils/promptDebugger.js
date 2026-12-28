const CONFLICT_RULES = [
    {
        id: 'minimal-vs-crowded',
        aLabel: 'minimalist',
        bLabel: 'crowded/busy',
        aTerms: ['minimalist', 'minimal', 'simple', 'clean', 'empty', 'sparse'],
        bTerms: ['crowded', 'busy', 'chaotic', 'cluttered', 'packed', 'maximalist'],
        message: 'Mixed density cues: "minimalist" conflicts with "crowded/busy".',
    },
    {
        id: 'photo-vs-drawn',
        aLabel: 'photo/realistic',
        bLabel: 'cartoon/painting',
        aTerms: ['photorealistic', 'photo', 'photograph', 'dslr', 'raw photo', 'live action', 'hyperrealistic'],
        bTerms: ['cartoon', 'anime', 'watercolor', 'oil painting', 'sketch', 'comic', 'chibi', 'manga'],
        message: 'Mixed medium cues: photorealistic conflicts with cartoon/painted style words.',
    },
    {
        id: 'dark-vs-bright',
        aLabel: 'dark/night',
        bLabel: 'bright/high-key',
        aTerms: ['dark', 'night', 'midnight', 'noir', 'pitch black', 'moonlit'],
        bTerms: ['bright sunny', 'noon sunlight', 'high-key', 'overexposed', 'midday sun'],
        message: 'Lighting conflict: dark/night cues clash with bright/high-key sunlight.',
    },
    {
        id: 'closeup-vs-wide',
        aLabel: 'close-up',
        bLabel: 'wide/panoramic',
        aTerms: ['close-up', 'closeup', 'macro', 'extreme close'],
        bTerms: ['wide shot', 'panoramic', 'aerial view', 'bird eye', 'establishing shot', 'full body'],
        message: 'Framing conflict: close-up/macro clashes with wide/full-body framing.',
    },
];

const VAGUE_WORDS = [
    'nice',
    'cool',
    'good',
    'awesome',
    'amazing',
    'pretty',
    'very good',
    'something',
    'stuff',
    'thing',
    'beautiful',
    'epic',
];

const LIGHTING_WORDS = [
    'light', 'lighting', 'sun', 'sunrise', 'sunset', 'golden hour', 'neon',
    'glow', 'shadow', 'moonlit', 'studio', 'softbox', 'rembrandt', 'backlit',
    'volumetric', 'rim light', 'daylight', 'candle', 'lamp',
];

const FRAMING_WORDS = [
    'portrait', 'close-up', 'closeup', 'wide', 'aerial', 'macro', 'top-down',
    'overhead', 'full-body', 'full body', 'medium shot', 'waist-up', 'angle',
    'landscape', 'panoramic', 'view',
];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findMatches = (lowerText, terms) =>
    terms.filter((term) => new RegExp(`\\b${escapeRegex(term)}\\b`, 'i').test(lowerText));

export const removeTermsFromPrompt = (prompt, terms) => {
    let result = prompt;
    for (const term of terms) {
        const regex = new RegExp(`\\b${escapeRegex(term)}\\b`, 'gi');
        result = result.replace(regex, '');
    }
    return result
        .replace(/\s{2,}/g, ' ')
        .replace(/\s*,\s*,+/g, ', ')
        .replace(/^[\s,]+|[\s,]+$/g, '')
        .trim();
};

export const analyzePrompt = ({
    prompt = '',
    selectedStyle = 'none',
    shotId = 'auto',
    lensId = 'auto',
    lightingId = 'auto',
    moodId = 'auto',
}) => {
    const trimmed = prompt.trim();
    if (!trimmed) {
        return {
            score: 0,
            tier: 'Empty',
            tierColor: 'muted',
            issues: [],
            suggestions: [],
            strengths: [],
        };
    }

    const lower = trimmed.toLowerCase();
    const words = trimmed.split(/\s+/).filter(Boolean);
    let score = 45;
    const issues = [];
    const suggestions = [];
    const strengths = [];

    // Length / specificity check
    if (words.length >= 6 && words.length <= 45) {
        score += 18;
        strengths.push('Clear subject detail');
    } else if (words.length < 5) {
        score -= 10;
        suggestions.push({
            id: 'too-short',
            text: 'Short prompts leave too much guesswork. Add subject details, setting, or material.',
            actionLabel: null,
        });
    } else {
        score -= 5;
        suggestions.push({
            id: 'too-long',
            text: 'Very long prompts can dilute key subjects. Keep only concrete visual details.',
            actionLabel: null,
        });
    }

    // Framing check (either prompt text or Director dial)
    const hasFraming = shotId !== 'auto' || findMatches(lower, FRAMING_WORDS).length > 0;
    if (hasFraming) {
        score += 12;
        strengths.push('Framing specified');
    } else {
        suggestions.push({
            id: 'missing-framing',
            text: 'No shot framing set — pick Close-Up, Medium, or Wide Scene for accurate composition.',
            actionLabel: 'Set Medium Shot',
            fixType: 'set-shot',
            value: 'medium',
        });
    }

    // Lighting check
    const hasLighting = lightingId !== 'auto' || findMatches(lower, LIGHTING_WORDS).length > 0;
    if (hasLighting) {
        score += 12;
        strengths.push('Lighting defined');
    } else {
        suggestions.push({
            id: 'missing-lighting',
            text: 'No lighting cue detected — lighting strongly improves realism and mood.',
            actionLabel: 'Add Golden Hour',
            fixType: 'set-lighting',
            value: 'golden',
        });
    }

    // Lens / Mood / Style bonus
    if (lensId !== 'auto' || moodId !== 'auto' || selectedStyle !== 'none') {
        score += 10;
        strengths.push('Director style applied');
    }

    // Check internal conflicts
    for (const rule of CONFLICT_RULES) {
        const aHits = findMatches(lower, rule.aTerms);
        const bHits = findMatches(lower, rule.bTerms);
        if (aHits.length > 0 && bHits.length > 0) {
            score -= 16;
            issues.push({
                id: rule.id,
                severity: 'conflict',
                text: rule.message,
                fixA: {
                    label: `Keep ${rule.aLabel}`,
                    termsToRemove: bHits,
                },
                fixB: {
                    label: `Keep ${rule.bLabel}`,
                    termsToRemove: aHits,
                },
            });
        }
    }

    // Check selectedStyle vs prompt text conflict
    const drawnStyles = ['anime', 'watercolor', 'oil'];
    const photoHits = findMatches(lower, ['photorealistic', 'raw photo', 'dslr', 'photograph']);
    if (drawnStyles.includes(selectedStyle) && photoHits.length > 0) {
        score -= 12;
        issues.push({
            id: 'style-dropdown-conflict',
            severity: 'conflict',
            text: `Selected style is "${selectedStyle}", but prompt mentions ${photoHits.join(', ')}.`,
            fixA: {
                label: 'Remove photo words',
                termsToRemove: photoHits,
            },
            fixB: null,
        });
    }

    // Check vague filler words
    const vagueHits = findMatches(lower, VAGUE_WORDS);
    if (vagueHits.length > 0) {
        score -= Math.min(14, vagueHits.length * 4);
        issues.push({
            id: 'vague-words',
            severity: 'warning',
            text: `Vague filler words don't improve accuracy: ${vagueHits.join(', ')}.`,
            fixA: {
                label: 'Clean filler words',
                termsToRemove: vagueHits,
            },
            fixB: null,
        });
    }

    const finalScore = Math.max(5, Math.min(100, Math.round(score)));
    let tier = 'Needs Tuning';
    let tierColor = 'warn';
    if (finalScore >= 85) {
        tier = 'Studio Ready';
        tierColor = 'great';
    } else if (finalScore >= 65) {
        tier = 'Sharp';
        tierColor = 'good';
    } else if (finalScore < 45) {
        tier = 'Weak';
        tierColor = 'bad';
    }

    return {
        score: finalScore,
        tier,
        tierColor,
        issues,
        suggestions,
        strengths,
    };
};
