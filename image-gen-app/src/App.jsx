import React, { useState, useEffect, useMemo } from 'react';
import ImageGenerator from './components/ImageGenerator';
import ImageDisplay from './components/ImageDisplay';
import StyleSelector from './components/StyleSelector';
import CelebritySelector from './components/CelebritySelector';
import ControlPanel from './components/ControlPanel';
import { getStylePrompt } from './utils/styleHelpers';

const DEFAULT_NEGATIVE_PROMPT =
  'blurry, low quality, pixelated, ugly, deformed, disfigured, bad anatomy, bad proportions, extra limbs, cloned face, malformed, mutated, watermark, text, signature, cropped, worst quality, low resolution, amateur';

const DEFAULT_FILTERS = { brightness: 100, contrast: 100, saturation: 100 };

const PROVIDER_LABELS = {
  gemini: 'Google Gemini',
  openai: 'OpenAI DALL-E 3',
  huggingface: 'HuggingFace RealVisXL',
  pollinations: 'Pollinations AI (Free)',
};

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
  const [imageUrls, setImageUrls] = useState([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedStyle, setSelectedStyle] = useState('none');
  const [isHighQuality, setIsHighQuality] = useState(false);
  const [selectedRatio, setSelectedRatio] = useState('square');

  // Studio & Feature State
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

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
    try {
      localStorage.setItem('dreamcanvas-theme', isDarkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage quota / privacy errors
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

  const generateImage = async (rawPrompt) => {
    const basePrompt = (rawPrompt ?? prompt).trim();
    if (!basePrompt) return;

    setPrompt(basePrompt);
    setLastPrompt(basePrompt);
    setIsLoading(true);
    setError(null);
    setImageUrls([]);
    setSelectedImageIndex(0);

    // Save to prompt history
    const newHistory = [basePrompt, ...promptHistory.filter((p) => p !== basePrompt)].slice(0, 10);
    setPromptHistory(newHistory);
    try {
      localStorage.setItem('dreamcanvas-history', JSON.stringify(newHistory));
    } catch {
      // Ignore storage errors
    }

    const styleSuffix = getStylePrompt(selectedStyle);
    const fullPrompt = basePrompt + styleSuffix;
    const trimmedNegative = negativePrompt.trim() || DEFAULT_NEGATIVE_PROMPT;

    try {
      if (activeProvider === 'gemini') {
        if (!configuredProviders.gemini) {
          throw new Error('Gemini API key is not configured. Add VITE_GEMINI_API_KEY to .env or switch to Auto / Pollinations.');
        }

        let enhancedPrompt = fullPrompt;
        if (isHighQuality) {
          enhancedPrompt += ', masterpiece, best quality, 8K ultra HD, highly detailed, sharp focus, professional, cinematic lighting';
        }

        const urls = [];
        for (let i = 0; i < variationCount; i++) {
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
                          enhancedPrompt +
                          (variationCount > 1 ? ` (variation ${i + 1})` : ''),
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
                urls.push(`data:${mimeType};base64,${part.inlineData.data}`);
              }
            }
          }
        }

        if (urls.length === 0) {
          throw new Error('No image returned from Gemini API.');
        }
        setImageUrls(urls);
        return;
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

        const urls = [];
        for (let i = 0; i < variationCount; i++) {
          const response = await fetch('https://api.openai.com/v1/images/generations', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${envKeys.openai}`,
            },
            body: JSON.stringify({
              model: 'dall-e-3',
              prompt: fullPrompt,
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
            urls.push(data.data[0].url);
          }
        }

        if (urls.length === 0) {
          throw new Error('No image returned from OpenAI API.');
        }
        setImageUrls(urls);
        return;
      }

      if (activeProvider === 'huggingface') {
        if (!configuredProviders.huggingface) {
          throw new Error('HuggingFace token is not configured. Add VITE_HF_TOKEN to .env or switch to Auto / Pollinations.');
        }

        const width = selectedRatio === 'portrait' ? 768 : 1024;
        const height = selectedRatio === 'landscape' ? 768 : 1024;
        const hfPrompt =
          selectedStyle === 'photorealistic'
            ? `(photorealistic:1.4), raw photo of ${basePrompt}, detailed skin texture, 8k uhd, dslr, sharp focus`
            : fullPrompt;

        const urls = [];
        for (let i = 0; i < variationCount; i++) {
          const response = await fetch(
            'https://router.huggingface.co/hf-inference/models/SG161222/RealVisXL_V4.0',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${envKeys.huggingface}`,
              },
              body: JSON.stringify({
                inputs: hfPrompt,
                parameters: {
                  negative_prompt: trimmedNegative,
                  num_inference_steps: isHighQuality ? 40 : 25,
                  guidance_scale: 7.5,
                  width,
                  height,
                  seed: Date.now() + i * 1000,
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
          urls.push(dataUrl);
        }

        setImageUrls(urls);
        return;
      }

      // Default / Free fallback: Pollinations.ai
      let enhancedPrompt = fullPrompt;
      let width = 1024;
      let height = 1024;

      if (selectedRatio === 'portrait') {
        width = 768;
        height = 1024;
      } else if (selectedRatio === 'landscape') {
        width = 1024;
        height = 768;
      }

      if (isHighQuality) {
        enhancedPrompt +=
          ', masterpiece, best quality, 8K ultra HD, highly detailed, sharp focus, professional, cinematic lighting, vibrant colors, perfect composition';
      } else {
        enhancedPrompt += ', high quality, detailed, sharp, professional quality';
      }

      const encodedPrompt = encodeURIComponent(enhancedPrompt);
      const encodedNegative = encodeURIComponent(trimmedNegative);

      const urls = [];
      const baseSeed = Math.floor(Math.random() * 1000000);
      for (let i = 0; i < variationCount; i++) {
        const seed = baseSeed + i * 1000;
        urls.push(
          `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&nologo=true&seed=${seed}&model=flux&negative_prompt=${encodedNegative}&enhance=true`
        );
      }

      setImageUrls(urls);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to dream up an image. Please try again.');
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

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const currentImageUrl = imageUrls[selectedImageIndex] || null;
  const filterStyle = {
    filter: `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturation}%)`,
  };

  return (
    <>
      <header className="app-header">
        <div className="header-content">
          <div className="header-brand">
            <h1 className="app-title">DreamCanvas</h1>
            <p className="app-subtitle">Turn your words into visual masterpieces</p>
            <span className="provider-badge" title="Active AI generation provider">
              Engine: {PROVIDER_LABELS[activeProvider]}
            </span>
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
        {/* Left Side: Image Display */}
        <section className="image-section">
          <ImageDisplay
            imageUrl={currentImageUrl}
            isLoading={isLoading}
            error={error}
            filters={filters}
            filterStyle={filterStyle}
            onRetry={lastPrompt ? () => generateImage(lastPrompt) : undefined}
          />

          {/* Variation Thumbnails */}
          {imageUrls.length > 1 && (
            <div className="variation-thumbnails">
              {imageUrls.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  className={`thumbnail ${index === selectedImageIndex ? 'active' : ''}`}
                  onClick={() => setSelectedImageIndex(index)}
                  title={`Variation ${index + 1}`}
                >
                  <img src={url} alt={`Variation ${index + 1}`} />
                </button>
              ))}
            </div>
          )}

          {/* Image Filters */}
          {currentImageUrl && !isLoading && (
            <div className="inline-panel filters-panel">
              <div className="filter-header">
                <p className="section-label" style={{ marginBottom: 0 }}>Image Filters</p>
                <button className="reset-btn" onClick={resetFilters}>Reset</button>
              </div>
              <div className="filter-slider">
                <label>Brightness: {filters.brightness}%</label>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={filters.brightness}
                  onChange={(e) => setFilters({ ...filters, brightness: Number(e.target.value) })}
                />
              </div>
              <div className="filter-slider">
                <label>Contrast: {filters.contrast}%</label>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={filters.contrast}
                  onChange={(e) => setFilters({ ...filters, contrast: Number(e.target.value) })}
                />
              </div>
              <div className="filter-slider">
                <label>Saturation: {filters.saturation}%</label>
                <input
                  type="range"
                  min="0"
                  max="200"
                  value={filters.saturation}
                  onChange={(e) => setFilters({ ...filters, saturation: Number(e.target.value) })}
                />
              </div>
            </div>
          )}
        </section>

        {/* Right Side: All Controls */}
        <section className="controls-section">
          {/* Prompt Input */}
          <ImageGenerator
            prompt={prompt}
            onPromptChange={setPrompt}
            onGenerate={generateImage}
            isGenerating={isLoading}
          />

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

          {/* Style Selector */}
          <div className="inline-panel">
            <StyleSelector selectedStyle={selectedStyle} onSelect={setSelectedStyle} />
          </div>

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
                <span className="toggle-desc">Slower, but more detailed</span>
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
      />
    </>
  );
}

export default App;
