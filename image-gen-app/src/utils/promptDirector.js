import { getStylePrompt } from './styleHelpers';

export const SHOT_PRESETS = [
    { id: 'auto', label: 'Auto', prompt: '' },
    { id: 'closeup', label: 'Close-Up', prompt: 'close-up portrait shot, centered subject, detailed facial features' },
    { id: 'medium', label: 'Medium', prompt: 'medium shot waist-up framing, clear subject separation' },
    { id: 'fullbody', label: 'Full Body', prompt: 'full-body shot, head-to-toe framing, natural posture' },
    { id: 'wide', label: 'Wide Scene', prompt: 'wide-angle establishing shot, deep environmental storytelling' },
    { id: 'macro', label: 'Macro', prompt: 'extreme macro close-up, razor-sharp micro texture' },
    { id: 'overhead', label: 'Flat Lay', prompt: 'top-down overhead flat lay composition, balanced symmetry' },
];

export const LENS_PRESETS = [
    { id: 'auto', label: 'Auto', prompt: '' },
    { id: '24mm', label: '24mm Wide', prompt: '24mm wide-angle lens' },
    { id: '35mm', label: '35mm Street', prompt: '35mm documentary lens' },
    { id: '50mm', label: '50mm Natural', prompt: '50mm prime lens, natural perspective' },
    { id: '85mm', label: '85mm Bokeh', prompt: '85mm f/1.4 portrait lens, creamy shallow depth of field' },
    { id: 'anamorphic', label: 'Anamorphic', prompt: 'anamorphic cinema lens, subtle horizontal lens flare' },
];

export const LIGHTING_PRESETS = [
    { id: 'auto', label: 'Auto', prompt: '' },
    { id: 'golden', label: 'Golden Hour', prompt: 'warm golden hour sunlight, soft long shadows' },
    { id: 'studio', label: 'Softbox Studio', prompt: 'clean softbox studio lighting, balanced highlights' },
    { id: 'rembrandt', label: 'Rembrandt', prompt: 'Rembrandt dramatic key lighting, sculpted shadows' },
    { id: 'neon', label: 'Neon Rim', prompt: 'cyber neon rim lighting, glowing edge highlights' },
    { id: 'volumetric', label: 'God Rays', prompt: 'volumetric atmospheric light beams, cinematic haze' },
    { id: 'moonlit', label: 'Moonlit', prompt: 'cool moonlit night illumination, deep contrast' },
    { id: 'highkey', label: 'High-Key', prompt: 'bright airy high-key lighting, minimal shadows' },
];

export const MOOD_PRESETS = [
    { id: 'auto', label: 'Auto', prompt: '' },
    { id: 'warm', label: 'Warm Film', prompt: 'warm analog film color grading' },
    { id: 'tealorange', label: 'Teal & Orange', prompt: 'cinematic teal and orange color palette' },
    { id: 'pastel', label: 'Pastel Dream', prompt: 'soft harmonious pastel palette' },
    { id: 'noir', label: 'Noir B&W', prompt: 'high-contrast monochrome black and white palette' },
    { id: 'editorial', label: 'Vibrant Editorial', prompt: 'crisp magazine editorial color balance' },
    { id: 'muted', label: 'Muted Earthy', prompt: 'muted earthy desaturated tones' },
];

export const FIDELITY_MODES = [
    {
        id: 'strict',
        label: 'Strict Accuracy',
        desc: 'Disables silent prompt rewriting & follows your exact words',
        enhance: false,
    },
    {
        id: 'balanced',
        label: 'Balanced',
        desc: 'Respects your prompt while adding gentle quality cues',
        enhance: false,
    },
    {
        id: 'creative',
        label: 'Creative Boost',
        desc: 'Allows AI prompt expansion for richer surprises',
        enhance: true,
    },
];

export const POLLINATIONS_MODELS = [
    { id: 'flux', label: 'Flux (Balanced)' },
    { id: 'flux-realism', label: 'Flux Realism' },
    { id: 'flux-anime', label: 'Flux Anime' },
    { id: 'flux-3d', label: 'Flux 3D' },
    { id: 'turbo', label: 'Turbo (Fast)' },
];

export const STYLE_MATRIX_STYLES = ['photorealistic', 'anime', 'cyberpunk', 'oil'];

export const COLOR_GRADES = [
    { id: 'raw', label: 'Raw', brightness: 100, contrast: 100, saturation: 100, warmth: 0, vignette: 0 },
    { id: 'kodak', label: 'Kodak Gold', brightness: 104, contrast: 108, saturation: 118, warmth: 24, vignette: 18 },
    { id: 'tealorange', label: 'Cinema', brightness: 100, contrast: 118, saturation: 114, warmth: -10, vignette: 26 },
    { id: 'noir', label: 'Noir B&W', brightness: 105, contrast: 132, saturation: 0, warmth: 0, vignette: 35 },
    { id: 'neon', label: 'Cyber Neon', brightness: 102, contrast: 122, saturation: 145, warmth: -18, vignette: 22 },
    { id: 'vintage', label: 'Vintage Fade', brightness: 108, contrast: 88, saturation: 78, warmth: 28, vignette: 28 },
    { id: 'vivid', label: 'Crisp Vivid', brightness: 103, contrast: 112, saturation: 135, warmth: 5, vignette: 0 },
];

const STYLE_SPECIFIC_NEGATIVES = {
    photorealistic: 'cartoon, anime, manga, 3d render, cgi, illustration, painting, drawing, sketch, plastic skin, doll-like, airbrushed',
    anime: 'photorealistic, live action, real photo, 3d render, western comic, noisy grain, blurry lineart',
    watercolor: 'photorealistic, 3d render, cgi, harsh digital outlines, glossy plastic, flat vector',
    oil: 'photorealistic photo, 3d render, glossy cgi, flat vector, digital airbrush',
    '3d': 'flat 2d sketch, watercolor, grainy vhs photo, messy pencil lines',
    cyberpunk: 'medieval, pastel nursery, flat low-contrast daylight',
};

const REALISM_CONFLICT_REGEX = /,?\s*(cinematic sports portrait|cinematic portrait|8k|hyperrealistic|hyper-realistic|photorealistic|raw photo|dslr)/gi;

const sanitizeForStyle = (text, styleId) => {
    const nonRealisticStyles = ['anime', 'watercolor', 'oil', '3d'];
    if (!nonRealisticStyles.includes(styleId)) return text.trim();
    return text
        .replace(REALISM_CONFLICT_REGEX, '')
        .replace(/\s*,\s*,+/g, ', ')
        .replace(/,\s*$/, '')
        .trim();
};

const findPrompt = (list, id) => list.find((item) => item.id === id)?.prompt || '';

export const buildDirectedPrompt = ({
    basePrompt,
    styleId = 'none',
    shotId = 'auto',
    lensId = 'auto',
    lightingId = 'auto',
    moodId = 'auto',
    fidelityId = 'strict',
    isHighQuality = false,
    baseNegative = '',
    styleAwareNegative = true,
}) => {
    const cleanSubject = sanitizeForStyle(basePrompt, styleId);
    const parts = [cleanSubject];

    const styleSuffix = getStylePrompt(styleId).replace(/^,\s*/, '').trim();
    if (styleSuffix) parts.push(styleSuffix);

    const shotPrompt = findPrompt(SHOT_PRESETS, shotId);
    if (shotPrompt) parts.push(shotPrompt);

    const lensPrompt = findPrompt(LENS_PRESETS, lensId);
    // Only inject optical lens cues when not in purely flat painterly/anime styles
    if (lensPrompt && !['watercolor', 'oil'].includes(styleId)) {
        parts.push(lensPrompt);
    }

    const lightingPrompt = findPrompt(LIGHTING_PRESETS, lightingId);
    if (lightingPrompt) parts.push(lightingPrompt);

    const moodPrompt = findPrompt(MOOD_PRESETS, moodId);
    if (moodPrompt) parts.push(moodPrompt);

    if (fidelityId === 'balanced') {
        parts.push(
            isHighQuality
                ? 'crisp fine detail, coherent anatomy, accurate proportions, clean composition'
                : 'clear sharp focus, accurate proportions'
        );
    } else if (fidelityId === 'creative') {
        parts.push(
            isHighQuality
                ? 'masterpiece, ultra detailed, dramatic atmosphere, refined composition'
                : 'high detail, rich visual polish'
        );
    } else if (isHighQuality) {
        parts.push('sharp focus, fine detail, accurate proportions');
    }

    const positivePrompt = parts.filter(Boolean).join(', ');

    const negParts = [];
    if (baseNegative.trim()) negParts.push(baseNegative.trim());
    if (styleAwareNegative && STYLE_SPECIFIC_NEGATIVES[styleId]) {
        negParts.push(STYLE_SPECIFIC_NEGATIVES[styleId]);
    }
    const negativePrompt = negParts.join(', ');

    const fidelityMeta = FIDELITY_MODES.find((m) => m.id === fidelityId) || FIDELITY_MODES[0];

    return {
        positivePrompt,
        negativePrompt,
        enhance: fidelityMeta.enhance,
    };
};

export const buildFilterString = (filters) => {
    const warmthSepia = Math.max(0, filters.warmth || 0);
    const coolHue = (filters.warmth || 0) < 0 ? Math.abs(filters.warmth) * 0.8 : 0;
    const pieces = [
        `brightness(${filters.brightness}%)`,
        `contrast(${filters.contrast}%)`,
        `saturate(${filters.saturation}%)`,
    ];
    if (warmthSepia > 0) pieces.push(`sepia(${warmthSepia}%)`);
    if (coolHue > 0) pieces.push(`hue-rotate(-${coolHue.toFixed(0)}deg)`);
    return pieces.join(' ');
};
