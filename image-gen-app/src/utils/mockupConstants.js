export const FONT_OPTIONS = [
    { id: 'sans', label: 'Bold Sans', css: "'Inter', system-ui, sans-serif", weight: 800 },
    { id: 'display', label: 'Impact Display', css: "Impact, 'Arial Black', sans-serif", weight: 700 },
    { id: 'serif', label: 'Editorial Serif', css: "Georgia, 'Times New Roman', serif", weight: 700 },
    { id: 'mono', label: 'Tech Mono', css: "'Consolas', 'Courier New', monospace", weight: 700 },
];

export const MOCKUP_FRAMES = [
    { id: 'none', label: 'Full Canvas' },
    { id: 'youtube', label: 'YouTube 16:9' },
    { id: 'instagram', label: 'Instagram Post' },
    { id: 'story', label: 'Story 9:16' },
    { id: 'poster', label: 'Poster Frame' },
];

export const DEFAULT_OVERLAY = {
    enabled: false,
    headline: '',
    subtitle: '',
    fontId: 'sans',
    color: '#FFFFFF',
    position: 'bottom',
    align: 'center',
    size: 46,
    backdrop: 'shadow',
    mockup: 'none',
    showGrid: false,
};
