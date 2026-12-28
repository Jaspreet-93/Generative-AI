# DreamCanvas

AI image generation web application built with **React** and **Vite**.

## Features

- **Multi-Provider Engine**: Works out of the box with **Pollinations AI (Free)**, and supports **Google Gemini** (`gemini-2.5-flash-image`), **OpenAI DALL-E 3**, and **HuggingFace RealVisXL V4.0** when API keys are configured.
- **Studio Controls Drawer**: Switch AI providers, inspect key readiness, edit/reset the **Negative Prompt**, toggle **High Quality**, choose **Aspect Ratio**, and pick **Art Styles**.
- **Character Quick Generate**: Searchable presets across 14 categories.
- **Variations (1–4)**: Generate and switch between multiple variations.
- **Camera & Accuracy Director**: Structured dials for Shot Framing, Lens, Lighting, Color Mood, Flux model switcher, `Strict Accuracy` exact prompt mode, Style-Aware Auto-Negative prompts, **4-Style Matrix**, and **Live Prompt Blueprint** inspector.
- **Prompt Accuracy Score & Conflict Debugger**: Live `0–100` score catching contradictory phrases, vague words, and missing framing/lighting with one-click fixes.
- **Image-to-Style DNA Extractor**: Client-side analyzer extracting colors, warmth, brightness, contrast, saturation, mood, and aspect ratio from any local reference photo.
- **Typography & Mockup Studio**: Crisp zero-typo headline/subtitle overlays, Rule of Thirds guide, and YouTube/Instagram/Story/Poster preview frames exported directly onto canvas.
- **Split Compare Slider & Palette Extractor**: Drag to compare Original vs Graded or pinned **Ref A** images, and copy dominant `#RRGGBB` palette swatches.
- **Prompt Enhancer & Surprise Me**: One-click style-aware prompt enrichment and random prompt ideas.
- **Seed Control**: Lock or randomize generation seeds (`Reuse Last` / `Random`) in Studio Controls, or click the generated image's Seed badge to reuse it.
- **Film Color Grades & Export Formats**: One-click color grades plus Brightness, Contrast, Saturation, Warmth, and Vignette sliders—baked with typography into **`PNG`**, **`JPG`**, or **`WEBP`** exports, plus **Copy**, **Save**, and **Open** actions.
- **Saved Gallery**: Save up to 24 images (with prompt, style, ratio, and seed) in `localStorage`, restore any item with one click, delete items, or clear all.
- **Reliable Viewer**: Remote image load tracking, error fallback with Retry, `object-fit: contain`, and Blob-safe **Open Full** for base64 images.
- **Prompt History & Themes**: Persistent `localStorage` prompt history (with Clear button) and high-contrast **Dark / Light** mode toggle.

## Setup & Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment (optional)**
   Copy `.env.example` to `.env` and add any provider keys you want to use:
   ```env
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   VITE_OPENAI_API_KEY=your_openai_api_key_here
   VITE_HF_TOKEN=your_hf_token_here
   ```
   If no valid keys are set, the app automatically uses free Pollinations AI generation.

3. **Run locally**
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173).

4. **Lint & build**
   ```bash
   npm run lint
   npm run build
   ```

## Python Helper

[`hf_image_generator.py`](./hf_image_generator.py) provides standalone photorealistic generation via HuggingFace's router endpoint (`SG161222/RealVisXL_V4.0`). Set `HF_TOKEN` in your environment and run:

```bash
python hf_image_generator.py
```
