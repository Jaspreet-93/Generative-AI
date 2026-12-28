import React, { useState, useEffect, useMemo } from 'react';
import ImageGenerator from './components/ImageGenerator';
import ImageDisplay from './components/ImageDisplay';
import StyleSelector from './components/StyleSelector';
import CelebritySelector from './components/CelebritySelector';
import ControlPanel from './components/ControlPanel';
import Gallery from './components/Gallery';
import CameraDirector from './components/CameraDirector';
import PromptDebugger from './components/PromptDebugger';
import StyleDNA from './components/StyleDNA';
import MockupStudio from './components/MockupStudio';
import { DEFAULT_OVERLAY } from './utils/mockupConstants';
import { styles } from './utils/styleHelpers';
import {
  COLOR_GRADES,
  STYLE_MATRIX_STYLES,
  buildDirectedPrompt,
  buildFilterString,
} from './utils/promptDirector';

const DEFAULT_NEGATIVE_PROMPT =
  'blurry, low quality, pixelated, ugly, deformed, disfigured, bad anatomy, bad proportions, extra limbs, cloned face, malformed, mutated, watermark, text, signature, cropped, worst quality, low resolution, amateur';

const DEFAULT_FILTERS = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  warmth: 0,
  vignette: 0,
};
const GALLERY_STORAGE_KEY = 'dreamcanvas-gallery';
const MAX_GALLERY_ITEMS = 24;

const PROVIDER_LABELS = {
  gemini: 'Gemini',
  openai: 'DALL-E 3',
  huggingface: 'RealVisXL',
  pollinations: 'Pollinations',
};

const STUDIO_TABS = [
  { id: 'create', label: 'Create' },
  { id: 'director', label: 'Director' },
  { id: 'grade', label: 'Grade' },
  { id: 'design', label: 'Design' },
  { id: 'gallery', label: 'Gallery' },
];

const getStyleLabel = (styleId) => styles.find((s) => s.id === styleId)?.label || styleId;

const isValidApiKey = (value) => {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('your_') || lower.includes('token_here') || lower.includes('api_key_here')) {
    return false;
  }
  return true;
};

const loadJsonStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const blobToDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

function App() {
  // Navigation & Theme
  const [activeTab, setActiveTab] = useState('create');
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('dreamcanvas-theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  // Core Generation State
  const [prompt, setPrompt] = useState('');
  const [lastPrompt, setLastPrompt] = useState('');
  const [imageItems, setImageItems] = useState([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedStyle, setSelectedStyle] = useState('none');
  const [isHighQuality, setIsHighQuality] = useState(false);
  const [selectedRatio, setSelectedRatio] = useState('square');
  const [variationCount, setVariationCount] = useState(1);

  // Camera & Accuracy Director State
  const [shotId, setShotId] = useState('auto');
  const [lensId, setLensId] = useState('auto');
  const [lightingId, setLightingId] = useState('auto');
  const [moodId, setMoodId] = useState('auto');
  const [fidelityId, setFidelityId] = useState('strict');
  const [styleAwareNegative, setStyleAwareNegative] = useState(true);
  const [pollinationsModel, setPollinationsModel] = useState('flux');

  // Engine, Seed, Grading, Overlay & Gallery State
  const [selectedProvider, setSelectedProvider] = useState('auto');
  const [seedInput, setSeedInput] = useState('');
  const [lastSeed, setLastSeed] = useState(null);
  const [compareUrl, setCompareUrl] = useState(null);
  const [activeGrade, setActiveGrade] = useState('raw');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [overlay, setOverlay] = useState(DEFAULT_OVERLAY);
  const [galleryNotice, setGalleryNotice] = useState(null);
  const [gallery, setGallery] = useState(() => {
    const saved = loadJsonStorage(GALLERY_STORAGE_KEY, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [promptHistory, setPromptHistory] = useState(() => {
    const saved = loadJsonStorage('dreamcanvas-history', []);
    return Array.isArray(saved) ? saved : [];
  });
  const [negativePrompt, setNegativePrompt] = useState(() => {
    try {
      return localStorage.getItem('dreamcanvas-negative-prompt') || DEFAULT_NEGATIVE_PROMPT;
    } catch {
      return DEFAULT_NEGATIVE_PROMPT;
    }
  });

  const envKeys = useMemo(
    () => ({
      gemini: import.meta.env.VITE_GEMINI_API_KEY,
      openai: import.meta.env.VITE_OPENAI_API_KEY,
      huggingface: import.meta.env.VITE_HF_TOKEN,
    }),
    []
  );

  const configuredProviders = useMemo(
    () => ({
      gemini: isValidApiKey(envKeys.gemini),
      openai: isValidApiKey(envKeys.openai),
      huggingface: isValidApiKey(envKeys.huggingface),
      pollinations: true,
    }),
    [envKeys]
  );

  const activeProvider = useMemo(() => {
    if (selectedProvider !== 'auto') return selectedProvider;
    if (configuredProviders.gemini) return 'gemini';
    if (configuredProviders.openai) return 'openai';
    if (configuredProviders.huggingface) return 'huggingface';
    return 'pollinations';
  }, [selectedProvider, configuredProviders]);

  const liveBlueprint = useMemo(
    () =>
      buildDirectedPrompt({
        basePrompt: prompt || lastPrompt || '',
        styleId: selectedStyle,
        shotId,
        lensId,
        lightingId,
        moodId,
        fidelityId,
        isHighQuality,
        baseNegative: negativePrompt,
        styleAwareNegative,
      }),
    [
      prompt,
      lastPrompt,
      selectedStyle,
      shotId,
      lensId,
      lightingId,
      moodId,
      fidelityId,
      isHighQuality,
      negativePrompt,
      styleAwareNegative,
    ]
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
    try {
      localStorage.setItem('dreamcanvas-theme', isDarkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDarkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('dreamcanvas-negative-prompt', negativePrompt);
    } catch {
      // Ignore storage errors
    }
  }, [negativePrompt]);

  const resolveSeed = () => {
    const parsedSeed = seedInput.trim() === '' ? null : Number.parseInt(seedInput, 10);
    return parsedSeed !== null && Number.isFinite(parsedSeed) && parsedSeed >= 0
      ? parsedSeed
      : Math.floor(Math.random() * 1000000);
  };

  const recordHistory = (basePrompt) => {
    const newHistory = [basePrompt, ...promptHistory.filter((p) => p !== basePrompt)].slice(0, 8);
    setPromptHistory(newHistory);
    try {
      localStorage.setItem('dreamcanvas-history', JSON.stringify(newHistory));
    } catch {
      // Ignore storage errors
    }
  };

  const runProviderBatch = async (specs) => {
    if (activeProvider === 'gemini') {
      if (!configuredProviders.gemini) {
        throw new Error('Gemini API key not configured. Add VITE_GEMINI_API_KEY in .env or switch engine.');
      }
      const items = [];
      for (const spec of specs) {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${envKeys.gemini}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text:
                        spec.directed.positivePrompt +
                        (spec.directed.negativePrompt ? `\nAvoid: ${spec.directed.negativePrompt}` : ''),
                    },
                  ],
                },
              ],
              generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
            }),
          }
        );
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error?.message || `Gemini API failed (${response.status})`);
        }
        const data = await response.json();
        for (const candidate of data.candidates || []) {
          for (const part of candidate.content?.parts || []) {
            if (part.inlineData) {
              const mimeType = part.inlineData.mimeType || 'image/png';
              items.push({
                url: `data:${mimeType};base64,${part.inlineData.data}`,
                seed: null,
                label: spec.label,
                styleId: spec.styleId,
              });
            }
          }
        }
      }
      if (items.length === 0) throw new Error('No image returned from Gemini API.');
      return items;
    }

    if (activeProvider === 'openai') {
      if (!configuredProviders.openai) {
        throw new Error('OpenAI API key not configured. Add VITE_OPENAI_API_KEY in .env or switch engine.');
      }
      const sizeMap = { square: '1024x1024', portrait: '1024x1792', landscape: '1792x1024' };
      const items = [];
      for (const spec of specs) {
        const response = await fetch('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${envKeys.openai}`,
          },
          body: JSON.stringify({
            model: 'dall-e-3',
            prompt: spec.directed.positivePrompt,
            n: 1,
            size: sizeMap[selectedRatio] || '1024x1024',
            quality: isHighQuality ? 'hd' : 'standard',
          }),
        });
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error?.message || `OpenAI API failed (${response.status})`);
        }
        const data = await response.json();
        if (data.data?.[0]?.url) {
          items.push({ url: data.data[0].url, seed: null, label: spec.label, styleId: spec.styleId });
        }
      }
      if (items.length === 0) throw new Error('No image returned from OpenAI API.');
      return items;
    }

    if (activeProvider === 'huggingface') {
      if (!configuredProviders.huggingface) {
        throw new Error('HuggingFace token not configured. Add VITE_HF_TOKEN in .env or switch engine.');
      }
      const width = selectedRatio === 'portrait' ? 768 : 1024;
      const height = selectedRatio === 'landscape' ? 768 : 1024;
      const items = [];
      for (const spec of specs) {
        const response = await fetch(
          'https://router.huggingface.co/hf-inference/models/SG161222/RealVisXL_V4.0',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${envKeys.huggingface}`,
            },
            body: JSON.stringify({
              inputs: spec.directed.positivePrompt,
              parameters: {
                negative_prompt: spec.directed.negativePrompt,
                num_inference_steps: isHighQuality ? 40 : 25,
                guidance_scale: fidelityId === 'strict' ? 8.5 : 7.5,
                width,
                height,
                seed: spec.seed,
              },
            }),
          }
        );
        if (!response.ok) {
          const errText = await response.text().catch(() => '');
          throw new Error(`HuggingFace Error (${response.status}): ${errText || 'Request failed'}`);
        }
        const dataUrl = await blobToDataUrl(await response.blob());
        items.push({ url: dataUrl, seed: spec.seed, label: spec.label, styleId: spec.styleId });
      }
      return items;
    }

    const width = selectedRatio === 'portrait' ? 768 : 1024;
    const height = selectedRatio === 'landscape' ? 768 : 1024;
    return specs.map((spec) => {
      const encodedPrompt = encodeURIComponent(spec.directed.positivePrompt);
      const encodedNegative = encodeURIComponent(spec.directed.negativePrompt);
      const modelParam = spec.model || pollinationsModel;
      return {
        url: `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&nologo=true&seed=${spec.seed}&model=${modelParam}&negative_prompt=${encodedNegative}&enhance=${spec.directed.enhance}`,
        seed: spec.seed,
        label: spec.label,
        styleId: spec.styleId,
      };
    });
  };

  const generateImage = async (rawPrompt) => {
    const basePrompt = (rawPrompt ?? prompt).trim();
    if (!basePrompt) return;

    const baseSeed = resolveSeed();
    setPrompt(basePrompt);
    setLastPrompt(basePrompt);
    setLastSeed(baseSeed);
    setIsLoading(true);
    setError(null);
    setImageItems([]);
    setSelectedImageIndex(0);
    recordHistory(basePrompt);

    const directed = buildDirectedPrompt({
      basePrompt,
      styleId: selectedStyle,
      shotId,
      lensId,
      lightingId,
      moodId,
      fidelityId,
      isHighQuality,
      baseNegative: negativePrompt,
      styleAwareNegative,
    });

    const specs = Array.from({ length: variationCount }, (_, i) => ({
      styleId: selectedStyle,
      label: variationCount > 1 ? `Var ${i + 1}` : null,
      seed: baseSeed + i,
      directed,
    }));

    try {
      const items = await runProviderBatch(specs);
      setImageItems(items);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to generate image. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const runStyleMatrix = async () => {
    const basePrompt = (prompt || lastPrompt).trim();
    if (!basePrompt) return;

    const lockedSeed = resolveSeed();
    setPrompt(basePrompt);
    setLastPrompt(basePrompt);
    setLastSeed(lockedSeed);
    setIsLoading(true);
    setError(null);
    setImageItems([]);
    setSelectedImageIndex(0);
    recordHistory(basePrompt);

    const modelByStyle = {
      photorealistic: 'flux-realism',
      anime: 'flux-anime',
      cyberpunk: 'flux',
      oil: 'flux',
    };

    const specs = STYLE_MATRIX_STYLES.map((styleId) => ({
      styleId,
      label: getStyleLabel(styleId),
      seed: lockedSeed,
      model: modelByStyle[styleId] || pollinationsModel,
      directed: buildDirectedPrompt({
        basePrompt,
        styleId,
        shotId,
        lensId,
        lightingId,
        moodId,
        fidelityId,
        isHighQuality,
        baseNegative: negativePrompt,
        styleAwareNegative,
      }),
    }));

    try {
      const items = await runProviderBatch(specs);
      setImageItems(items);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to run Style Matrix. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const clearHistory = () => {
    setPromptHistory([]);
    try {
      localStorage.removeItem('dreamcanvas-history');
    } catch {
      // Ignore storage errors
    }
  };

  const applyColorGrade = (gradeId) => {
    const grade = COLOR_GRADES.find((g) => g.id === gradeId);
    if (!grade) return;
    setActiveGrade(gradeId);
    setFilters({
      brightness: grade.brightness,
      contrast: grade.contrast,
      saturation: grade.saturation,
      warmth: grade.warmth,
      vignette: grade.vignette,
    });
  };

  const updateFilterSlider = (key, value) => {
    setActiveGrade('custom');
    setFilters((prev) => ({ ...prev, [key]: Number(value) }));
  };

  const resetFilters = () => {
    setActiveGrade('raw');
    setFilters(DEFAULT_FILTERS);
  };

  const resetDirection = () => {
    setShotId('auto');
    setLensId('auto');
    setLightingId('auto');
    setMoodId('auto');
    setFidelityId('strict');
    setStyleAwareNegative(true);
    setPollinationsModel('flux');
  };

  const handleApplyStyleDNA = (dna) => {
    setMoodId(dna.moodId);
    setSelectedRatio(dna.ratio);
    setActiveGrade('custom');
    setFilters((prev) => ({
      ...prev,
      brightness: dna.brightness,
      contrast: dna.contrast,
      saturation: dna.saturation,
      warmth: dna.warmth,
    }));
  };

  const persistGallery = (nextGallery) => {
    try {
      localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(nextGallery));
      setGallery(nextGallery);
      setGalleryNotice(null);
    } catch {
      setGalleryNotice('Browser storage is full — delete older gallery items to save more.');
    }
  };

  const handleSaveToGallery = () => {
    if (!currentImageItem) return;
    if (gallery.some((item) => item.url === currentImageItem.url)) return;
    const entry = {
      id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      url: currentImageItem.url,
      prompt: lastPrompt || prompt.trim() || 'Untitled artwork',
      style: currentImageItem.styleId || selectedStyle,
      ratio: selectedRatio,
      seed: currentImageItem.seed,
      provider: activeProvider,
      createdAt: Date.now(),
    };
    persistGallery([entry, ...gallery].slice(0, MAX_GALLERY_ITEMS));
  };

  const handleRestoreGalleryItem = (item) => {
    setError(null);
    setPrompt(item.prompt);
    setLastPrompt(item.prompt);
    setSelectedStyle(item.style || 'none');
    setSelectedRatio(item.ratio || 'square');
    setImageItems([{ url: item.url, seed: item.seed ?? null, label: getStyleLabel(item.style) }]);
    setSelectedImageIndex(0);
    if (item.seed !== null && item.seed !== undefined) setLastSeed(item.seed);
  };

  const currentImageItem = imageItems[selectedImageIndex] || null;
  const currentImageUrl = currentImageItem?.url || null;
  const isCurrentSaved = Boolean(
    currentImageUrl && gallery.some((item) => item.url === currentImageUrl)
  );
  const filterStyle = { filter: buildFilterString(filters) };

  return (
    <div className="studio-shell">
      {/* Compact Top Bar */}
      <header className="studio-topbar">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">◆</div>
          <div>
            <h1 className="brand-title">DreamCanvas</h1>
            <span className="brand-tag">AI Image Studio</span>
          </div>
        </div>

        <div className="topbar-status">
          <span className="status-pill">{PROVIDER_LABELS[activeProvider]}</span>
          <span className="status-pill accent">
            {fidelityId === 'strict' ? 'Exact Mode' : fidelityId === 'balanced' ? 'Balanced' : 'Boost'}
          </span>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="header-btn"
            onClick={() => setIsPanelOpen(true)}
            title="Engine, Seed & Negative Prompt Settings"
          >
            ⚙ Settings
          </button>
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setIsDarkMode(!isDarkMode)}
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Theme"
          >
            {isDarkMode ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      {/* Main Two-Column Studio Workspace */}
      <main className="studio-workspace">
        {/* Left: Sticky Canvas Stage */}
        <section className="canvas-stage">
          <ImageDisplay
            imageUrl={currentImageUrl}
            imageLabel={currentImageItem?.label || null}
            isLoading={isLoading}
            error={error}
            filters={filters}
            filterStyle={filterStyle}
            overlay={overlay}
            onRetry={lastPrompt ? () => generateImage(lastPrompt) : undefined}
            activeSeed={currentImageItem?.seed ?? null}
            onLockSeed={(seed) => {
              setSeedInput(String(seed));
              setLastSeed(seed);
              setIsPanelOpen(true);
            }}
            onSaveToGallery={handleSaveToGallery}
            isSaved={isCurrentSaved}
            compareUrl={compareUrl}
            onPinCompare={(url) => setCompareUrl(url)}
            onClearCompare={() => setCompareUrl(null)}
          />

          {imageItems.length > 1 && (
            <div className="variation-thumbnails">
              {imageItems.map((item, index) => (
                <button
                  key={`${item.url}-${index}`}
                  type="button"
                  className={`thumbnail ${index === selectedImageIndex ? 'active' : ''}`}
                  onClick={() => setSelectedImageIndex(index)}
                  title={`${item.label || `Variation ${index + 1}`}${item.seed !== null ? ` (Seed ${item.seed})` : ''}`}
                >
                  <img src={item.url} alt={item.label || `Variation ${index + 1}`} />
                  {item.label && <span className="thumb-label">{item.label}</span>}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Right: Clean Tabbed Inspector Dock */}
        <aside className="inspector-dock" aria-label="Studio Inspector">
          {/* Always-Accessible Composer */}
          <div className="dock-composer">
            <ImageGenerator
              prompt={prompt}
              onPromptChange={setPrompt}
              onGenerate={generateImage}
              isGenerating={isLoading}
              selectedStyle={selectedStyle}
              selectedRatio={selectedRatio}
              onRatioChange={setSelectedRatio}
              variationCount={variationCount}
              onVariationChange={setVariationCount}
              isHighQuality={isHighQuality}
              onQualityChange={setIsHighQuality}
            />
            <PromptDebugger
              prompt={prompt}
              onPromptChange={setPrompt}
              selectedStyle={selectedStyle}
              shotId={shotId}
              onShotChange={setShotId}
              lensId={lensId}
              lightingId={lightingId}
              onLightingChange={setLightingId}
              moodId={moodId}
            />
          </div>

          {/* Tab Navigation Bar */}
          <nav className="studio-tabs" role="tablist" aria-label="Inspector Sections">
            {STUDIO_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`studio-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.id === 'gallery' && gallery.length > 0
                  ? `${tab.label} (${gallery.length})`
                  : tab.label}
              </button>
            ))}
          </nav>

          {/* Active Tab Panel (Clean, Zero Endless Scroll) */}
          <div className="dock-panel" role="tabpanel">
            {activeTab === 'create' && (
              <div className="tab-stack">
                <StyleSelector selectedStyle={selectedStyle} onSelect={setSelectedStyle} />

                <button
                  type="button"
                  className="matrix-btn full-width"
                  onClick={runStyleMatrix}
                  disabled={!(prompt || lastPrompt).trim() || isLoading}
                  title="Compare Photorealistic, Anime, Cyberpunk & Oil Painting using the same seed"
                >
                  🧪 Run 4-Style Matrix (Same Seed)
                </button>

                {promptHistory.length > 0 && (
                  <div className="tab-subpanel">
                    <div className="filter-header">
                      <p className="section-label" style={{ marginBottom: 0 }}>Recent Prompts</p>
                      <button type="button" className="reset-btn" onClick={clearHistory}>
                        Clear
                      </button>
                    </div>
                    <div className="prompt-history">
                      {promptHistory.slice(0, 5).map((historyPrompt, index) => (
                        <button
                          key={`${historyPrompt}-${index}`}
                          type="button"
                          className="history-item"
                          onClick={() => generateImage(historyPrompt)}
                          disabled={isLoading}
                          title={historyPrompt}
                        >
                          {historyPrompt.length > 52
                            ? historyPrompt.substring(0, 52) + '...'
                            : historyPrompt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="divider"></div>
                <CelebritySelector onSelect={generateImage} isGenerating={isLoading} />
              </div>
            )}

            {activeTab === 'director' && (
              <CameraDirector
                shotId={shotId}
                onShotChange={setShotId}
                lensId={lensId}
                onLensChange={setLensId}
                lightingId={lightingId}
                onLightingChange={setLightingId}
                moodId={moodId}
                onMoodChange={setMoodId}
                fidelityId={fidelityId}
                onFidelityChange={setFidelityId}
                styleAwareNegative={styleAwareNegative}
                onStyleAwareNegativeChange={setStyleAwareNegative}
                pollinationsModel={pollinationsModel}
                onPollinationsModelChange={setPollinationsModel}
                activeProvider={activeProvider}
                blueprint={liveBlueprint}
                onRunStyleMatrix={runStyleMatrix}
                canRunMatrix={Boolean((prompt || lastPrompt).trim())}
                isGenerating={isLoading}
                onResetDirection={resetDirection}
              />
            )}

            {activeTab === 'grade' && (
              <div className="tab-stack">
                <div className="tab-subpanel">
                  <div className="filter-header">
                    <p className="section-label" style={{ marginBottom: 0 }}>Color Grades</p>
                    <button type="button" className="reset-btn" onClick={resetFilters}>
                      Reset
                    </button>
                  </div>

                  <div className="grade-chips">
                    {COLOR_GRADES.map((grade) => (
                      <button
                        key={grade.id}
                        type="button"
                        className={`director-chip ${activeGrade === grade.id ? 'active' : ''}`}
                        onClick={() => applyColorGrade(grade.id)}
                      >
                        {grade.label}
                      </button>
                    ))}
                  </div>

                  <div className="sliders-stack">
                    <div className="filter-slider">
                      <label>Brightness <span>{filters.brightness}%</span></label>
                      <input type="range" min="50" max="150" value={filters.brightness} onChange={(e) => updateFilterSlider('brightness', e.target.value)} />
                    </div>
                    <div className="filter-slider">
                      <label>Contrast <span>{filters.contrast}%</span></label>
                      <input type="range" min="50" max="150" value={filters.contrast} onChange={(e) => updateFilterSlider('contrast', e.target.value)} />
                    </div>
                    <div className="filter-slider">
                      <label>Saturation <span>{filters.saturation}%</span></label>
                      <input type="range" min="0" max="200" value={filters.saturation} onChange={(e) => updateFilterSlider('saturation', e.target.value)} />
                    </div>
                    <div className="filter-slider">
                      <label>Warmth / Cool <span>{filters.warmth > 0 ? `+${filters.warmth}` : filters.warmth}</span></label>
                      <input type="range" min="-40" max="40" value={filters.warmth} onChange={(e) => updateFilterSlider('warmth', e.target.value)} />
                    </div>
                    <div className="filter-slider">
                      <label>Vignette <span>{filters.vignette}%</span></label>
                      <input type="range" min="0" max="70" value={filters.vignette} onChange={(e) => updateFilterSlider('vignette', e.target.value)} />
                    </div>
                  </div>
                </div>

                <div className="divider"></div>
                <StyleDNA onApplyDNA={handleApplyStyleDNA} />
              </div>
            )}

            {activeTab === 'design' && (
              <MockupStudio
                overlay={overlay}
                onChange={setOverlay}
                onReset={() => setOverlay(DEFAULT_OVERLAY)}
              />
            )}

            {activeTab === 'gallery' && (
              <Gallery
                items={gallery}
                onRestore={handleRestoreGalleryItem}
                onDelete={(id) => persistGallery(gallery.filter((item) => item.id !== id))}
                onClear={() => persistGallery([])}
                notice={galleryNotice}
              />
            )}
          </div>
        </aside>
      </main>

      <ControlPanel
        isOpen={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
        selectedProvider={selectedProvider}
        onProviderChange={setSelectedProvider}
        configuredProviders={configuredProviders}
        negativePrompt={negativePrompt}
        onNegativePromptChange={setNegativePrompt}
        onResetNegativePrompt={() => setNegativePrompt(DEFAULT_NEGATIVE_PROMPT)}
        seedInput={seedInput}
        onSeedInputChange={setSeedInput}
        lastSeed={lastSeed}
      />
    </div>
  );
}

export default App;
