const ENHANCE_ADDONS = {
    none: [
        'dramatic cinematic lighting',
        'ultra-detailed composition',
        'sharp focus',
        'rich textures',
        'volumetric atmosphere',
    ],
    photorealistic: [
        'shot on 35mm DSLR lens',
        'natural golden hour lighting',
        'shallow depth of field',
        'authentic film grain',
        'editorial photography',
    ],
    cyberpunk: [
        'rain-slicked neon reflections',
        'holographic signage',
        'moody teal and magenta rim lighting',
        'dense futuristic skyline',
    ],
    anime: [
        'expressive cel shading',
        'sweeping sky background',
        'crisp line art',
        'dynamic motion lines',
    ],
    '3d': [
        'global illumination',
        'physically based materials',
        'subsurface scattering',
        'studio key lighting',
    ],
    watercolor: [
        'layered translucent washes',
        'cold-press paper texture',
        'delicate pigment bleeds',
        'painterly harmony',
    ],
    oil: [
        'rich impasto brushwork',
        'chiaroscuro lighting',
        'classical museum palette',
        'visible canvas weave',
    ],
};

const SURPRISE_PROMPTS = [
    'A floating botanical greenhouse drifting above misty emerald mountains at sunrise',
    'A cozy rain-streaked ramen stall tucked inside a neon-lit Tokyo alley at midnight',
    'An ancient library carved inside a giant redwood tree with glowing firefly lanterns',
    'A sleek glass astronaut helmet reflecting a twin-sunset alien ocean',
    'A miniature clockwork village resting inside an antique brass pocket watch',
    'A serene bioluminescent coral city beneath calm arctic waters',
    'A vintage steam locomotive crossing a stone viaduct over golden autumn clouds',
    'A lone lighthouse standing on basalt sea cliffs during an aurora borealis storm',
];

export const enhancePrompt = (rawPrompt, styleId = 'none') => {
    const trimmed = rawPrompt.trim().replace(/,+$/, '');
    if (!trimmed) return '';

    const addons = ENHANCE_ADDONS[styleId] || ENHANCE_ADDONS.none;
    const lower = trimmed.toLowerCase();
    const freshAddons = addons.filter((term) => !lower.includes(term.toLowerCase()));

    if (freshAddons.length === 0) {
        return `${trimmed}, award-winning visual clarity, balanced composition`;
    }

    return `${trimmed}, ${freshAddons.join(', ')}`;
};

export const getRandomPrompt = (currentPrompt = '') => {
    const pool = SURPRISE_PROMPTS.filter((p) => p !== currentPrompt.trim());
    const source = pool.length > 0 ? pool : SURPRISE_PROMPTS;
    return source[Math.floor(Math.random() * source.length)];
};
