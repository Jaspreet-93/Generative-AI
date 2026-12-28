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
  gemini: 'Google Gemini',
  openai: 'OpenAI DALL-E 3',
  huggingface: 'HuggingFace RealVisXL',
  pollinations: 'Pollinations AI (Free)',
};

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
  // Core State
  const [prompt, setPrompt] = useState('');
  const [lastPrompt, setLastPrompt] = useState('');
  const [imageItems, setImageItems] = useState([]); // [{ url, seed, label }]
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedStyle, setSelectedStyle] = useState('none');
  const [isHighQuality, setIsHighQuality] = useState(false);
  const [selectedRatio, setSelectedRatio] = useState('square');

  // Camera & Accuracy Director State
  const [shotId, setShotId] = useState('auto');
  const [lensId, setLensId] = useState('auto');
  const [lightingId, setLightingId] = useState('auto');
  const [moodId, setMoodId] = useState('auto');
  const [fidelityId, setFidelityId] = useState('strict');
  const [styleAwareNegative, setStyleAwareNegative] = useState(true);
  const [pollinationsModel, setPollinationsModel] = useState('flux');

  // Studio & Feature State
  const [seedInput, setSeedInput] = useState('');
  const [lastSeed, setLastSeed] = useState(null);
  const [compareUrl, setCompareUrl] = useState(null);
  const [activeGrade, setActiveGrade] = useState('raw');
  const [overlay, setOverlay] = useState(DEFAULT_OVERLAY);
  const [gallery, setGallery] = useState(() => {
    const saved = loadJsonStorage(GALLERY_STORAGE_KEY, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [galleryNotice, setGalleryNotice] = useState(null);
  const [variationCount, setVariationCount] = useState(1);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('dreamcanvas-theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [promptHistory, setPromptHistory] = useState(() => {
    const saved = loadJsonStorage('dreamcanvas-history', []);
    return Array.isArray(saved) ? saved : [];
  });
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState('auto');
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

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
    try {
      localStorage.setItem('dreamcanvas-theme', isDarkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDarkMode]);

  // Persist negative prompt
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
    const newHistory = [basePrompt, ...promptHistory.filter((p) => p !== basePrompt)].slice(0, 10);
    setPromptHistory(newHistory);
    try {
      localStorage.setItem('dreamcanvas-history', JSON.stringify(newHistory));
    } catch {
      // Ignore storage errors
    }
  };

  const runProviderBatch = async (specs) => {
    // specs: [{ styleId, label, seed, directed }]
    if (activeProvider === 'gemini') {
      if (!configuredProviders.gemini) {
        throw new Error('Gemini API key is not configured. Add VITE_GEMINI_API_KEY to .env or switch to Auto / Pollinations.');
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
              generationConfig: {
                responseModalities: ['TEXT', 'IMAGE'],
              },
            }),
          }
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error?.message || `Gemini API failed (${response.status})`);
        }

        const data = await response.json();
        const candidates = data.candidates || [];
        for (const candidate of candidates) {
          const parts = candidate.content?.parts || [];
          for (const part of parts) {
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
        throw new Error('OpenAI API key is not configured. Add VITE_OPENAI_API_KEY to .env or switch to Auto / Pollinations.');
      }

      const sizeMap = {
        square: '1024x1024',
        portrait: '1024x1792',
        landscape: '1792x1024',
      };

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
          items.push({
            url: data.data[0].url,
            seed: null,
            label: spec.label,
            styleId: spec.styleId,
          });
        }
      }

      if (items.length === 0) throw new Error('No image returned from OpenAI API.');
      return items;
    }

    if (activeProvider === 'huggingface') {
      if (!configuredProviders.huggingface) {
        throw new Error('HuggingFace token is not configured. Add VITE_HF_TOKEN to .env or switch to Auto / Pollinations.');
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
          throw new Error(`HuggingFace API Error (${response.status}): ${errText || 'Request failed'}`);
        }

        const blob = await response.blob();
        const dataUrl = await blobToDataUrl(blob);
        items.push({
          url: dataUrl,
          seed: spec.seed,
          label: spec.label,
          styleId: spec.styleId,
        });
      }

      return items;
    }

    // Default / Free fallback: Pollinations.ai
    let width = 1024;
    let height = 1024;
    if (selectedRatio === 'portrait') {
      width = 768;
      height = 1024;
    } else if (selectedRatio === 'landscape') {
      width = 1024;
      height = 768;
    }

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
      setError(err.message || 'Failed to dream up an image. Please try again.');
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
      seed: lockedSeed, // Exact same seed across all 4 styles!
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
      return true;
    } catch {
      setGalleryNotice('Browser storage is full — delete older gallery items to save more images.');
      return false;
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
    if (item.seed !== null && item.seed !== undefined) {
      setLastSeed(item.seed);
    }
  };

  const handleDeleteGalleryItem = (id) => {
    persistGallery(gallery.filter((item) => item.id !== id));
  };

  const handleClearGallery = () => {
    persistGallery([]);
  };

  const handleLockSeed = (seed) => {
    setSeedInput(String(seed));
    setLastSeed(seed);
    setIsPanelOpen(true);
  };

  const currentImageItem = imageItems[selectedImageIndex] || null;
  const currentImageUrl = currentImageItem?.url || null;
  const isCurrentSaved = Boolean(
    currentImageUrl && gallery.some((item) => item.url === currentImageUrl)
  );
  const filterStyle = {
    filter: buildFilterString(filters),
  };

  return (
    <>
      <header className="app-header">
        <div className="header-content">
          <div className="header-brand">
            <h1 className="app-title">DreamCanvas</h1>
            <p className="app-subtitle">Precision AI Image Studio — Not Just a Chat Box</p>
            <div className="badge-row">
              <span className="provider-badge" title="Active AI generation provider">
                Engine: {PROVIDER_LABELS[activeProvider]}
              </span>
              <span className="provider-badge fidelity-pill">
                {fidelityId === 'strict' ? 'Exact Prompt Mode' : fidelityId === 'balanced' ? 'Balanced Fidelity' : 'Creative Boost'}
              </span>
            </div>
          </div>
          <div className="header-actions">
            <button
              className="header-btn"
              onClick={() => setIsPanelOpen(true)}
              title="Open Studio Controls"
            >
              Controls
            </button>
            <button
              className="theme-toggle"
              onClick={() => setIsDarkMode(!isDarkMode)}
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle Theme"
            >
              {isDarkMode ? '☀️' : '🌙'}
            </button>
          </div>
        </div>
      </header>

      <main className="main-layout">
        {/* Left Side: Image Display, Variations, Color Grading & Gallery */}
        <section className="image-section">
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
            onLockSeed={handleLockSeed}
            onSaveToGallery={handleSaveToGallery}
            isSaved={isCurrentSaved}
            compareUrl={compareUrl}
            onPinCompare={(url) => setCompareUrl(url)}
            onClearCompare={() => setCompareUrl(null)}
          />

          {/* Variation / Style Matrix Thumbnails */}
          {imageItems.length > 1 && (
            <div className="variation-thumbnails">
              {imageItems.map((item, index) => (
                <button
                  key={`${item.url}-${index}`}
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

          {/* Color Grading & Image Filters */}
          {currentImageUrl && !isLoading && (
            <div className="inline-panel filters-panel">
              <div className="filter-header">
                <p className="section-label" style={{ marginBottom: 0 }}>Color Grading &amp; Filters</p>
                <button className="reset-btn" onClick={resetFilters}>Reset</button>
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

              <div className="filter-slider">
                <label>Brightness: {filters.brightness}%</label>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={filters.brightness}
                  onChange={(e) => updateFilterSlider('brightness', e.target.value)}
                />
              </div>
              <div className="filter-slider">
                <label>Contrast: {filters.contrast}%</label>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={filters.contrast}
                  onChange={(e) => updateFilterSlider('contrast', e.target.value)}
                />
              </div>
              <div className="filter-slider">
                <label>Saturation: {filters.saturation}%</label>
                <input
                  type="range"
                  min="0"
                  max="200"
                  value={filters.saturation}
                  onChange={(e) => updateFilterSlider('saturation', e.target.value)}
                />
              </div>
              <div className="filter-slider">
                <label>Warmth / Cool: {filters.warmth > 0 ? `+${filters.warmth}` : filters.warmth}</label>
                <input
                  type="range"
                  min="-40"
                  max="40"
                  value={filters.warmth}
                  onChange={(e) => updateFilterSlider('warmth', e.target.value)}
                />
              </div>
              <div className="filter-slider">
                <label>Vignette: {filters.vignette}%</label>
                <input
                  type="range"
                  min="0"
                  max="70"
                  value={filters.vignette}
                  onChange={(e) => updateFilterSlider('vignette', e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Saved Gallery */}
          <Gallery
            items={gallery}
            onRestore={handleRestoreGalleryItem}
            onDelete={handleDeleteGalleryItem}
            onClear={handleClearGallery}
            notice={galleryNotice}
          />
        </section>

        {/* Right Side: Studio Controls */}
        <section className="controls-section">
          {/* Prompt Input */}
          <ImageGenerator
            prompt={prompt}
            onPromptChange={setPrompt}
            onGenerate={generateImage}
            isGenerating={isLoading}
            selectedStyle={selectedStyle}
          />

          {/* Live Prompt Accuracy Score & Conflict Debugger */}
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

          {/* Typography & Social Mockup Studio */}
          <MockupStudio
            overlay={overlay}
            onChange={setOverlay}
            onReset={() => setOverlay(DEFAULT_OVERLAY)}
          />

          {/* Image-to-Style DNA Extractor */}
          <StyleDNA onApplyDNA={handleApplyStyleDNA} />

          {/* Camera & Accuracy Director */}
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

          {/* Style Selector */}
          <div className="inline-panel">
            <StyleSelector selectedStyle={selectedStyle} onSelect={setSelectedStyle} />
          </div>

          {/* Prompt History */}
          {promptHistory.length > 0 && (
            <div className="inline-panel">
              <div className="filter-header">
                <p className="section-label" style={{ marginBottom: 0 }}>Recent Prompts</p>
                <button className="reset-btn" onClick={clearHistory}>Clear</button>
              </div>
              <div className="prompt-history">
                {promptHistory.slice(0, 5).map((historyPrompt, index) => (
                  <button
                    key={`${historyPrompt}-${index}`}
                    className="history-item"
                    onClick={() => generateImage(historyPrompt)}
                    disabled={isLoading}
                    title={historyPrompt}
                  >
                    {historyPrompt.length > 60
                      ? historyPrompt.substring(0, 60) + '...'
                      : historyPrompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Celebrity Quick Generate */}
          <div className="inline-panel celebrity-panel">
            <CelebritySelector onSelect={generateImage} isGenerating={isLoading} />
          </div>

          {/* Variation Count */}
          <div className="inline-panel">
            <p className="section-label">Variations: {variationCount}</p>
            <input
              type="range"
              min="1"
              max="4"
              value={variationCount}
              onChange={(e) => setVariationCount(parseInt(e.target.value, 10))}
              className="variation-slider"
            />
            <div className="variation-labels">
              <span>1</span><span>2</span><span>3</span><span>4</span>
            </div>
          </div>

          {/* Aspect Ratio */}
          <div className="inline-panel">
            <p className="section-label">Aspect Ratio</p>
            <div className="ratio-grid">
              <button
                className={`ratio-btn ${selectedRatio === 'square' ? 'active' : ''}`}
                onClick={() => setSelectedRatio('square')}
              >
                <div className="ratio-icon square"></div>
                <span>Square</span>
              </button>
              <button
                className={`ratio-btn ${selectedRatio === 'portrait' ? 'active' : ''}`}
                onClick={() => setSelectedRatio('portrait')}
              >
                <div className="ratio-icon portrait"></div>
                <span>Portrait</span>
              </button>
              <button
                className={`ratio-btn ${selectedRatio === 'landscape' ? 'active' : ''}`}
                onClick={() => setSelectedRatio('landscape')}
              >
                <div className="ratio-icon landscape"></div>
                <span>Landscape</span>
              </button>
            </div>
          </div>

          {/* Quality Toggle */}
          <div className="inline-panel">
            <label className="toggle-container">
              <span className="toggle-label">
                <span className="toggle-title">High Quality</span>
                <span className="toggle-desc">Adds fine-detail cues &amp; higher inference steps</span>
              </span>
              <input
                type="checkbox"
                className="toggle-checkbox"
                checked={isHighQuality}
                onChange={(e) => setIsHighQuality(e.target.checked)}
              />
              <span className="toggle-switch"></span>
            </label>
          </div>
        </section>
      </main>

      {/* Floating Studio Controls Button */}
      <button
        className="settings-fab"
        onClick={() => setIsPanelOpen(true)}
        title="Open Studio Controls"
        aria-label="Open Studio Controls"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
        </svg>
      </button>

      <ControlPanel
        isOpen={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
        selectedStyle={selectedStyle}
        onStyleSelect={setSelectedStyle}
        isHighQuality={isHighQuality}
        onQualityChange={setIsHighQuality}
        selectedRatio={selectedRatio}
        onRatioChange={setSelectedRatio}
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
    </>
  );
}

export default App;
