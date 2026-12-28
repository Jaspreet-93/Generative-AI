export const styles = [
    { id: 'none', label: 'No Style', prompt: '' },
    { id: 'photorealistic', label: 'Photorealistic', prompt: ', photorealistic, raw photo, detailed skin texture, 8k uhd, dslr, sharp focus' },
    { id: 'cyberpunk', label: 'Cyberpunk', prompt: ', cyberpunk style, neon lights, futuristic, high tech, detailed' },
    { id: 'anime', label: 'Anime', prompt: ', anime style, studio ghibli, vibrant colors, detailed' },
    { id: '3d', label: '3D Render', prompt: ', 3d render, unreal engine 5, octane render, hyperrealistic' },
    { id: 'watercolor', label: 'Watercolor', prompt: ', watercolor painting, soft edges, artistic, flowy' },
    { id: 'oil', label: 'Oil Painting', prompt: ', oil painting, textured, classic art style, detailed brush strokes' },
];

export const getStylePrompt = (styleId) => {
    const style = styles.find(s => s.id === styleId);
    return style ? style.prompt : '';
};
