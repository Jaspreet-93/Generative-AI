# Generative AI — DreamCanvas Studio

A Generative AI workspace centered around **DreamCanvas**, a React + Vite AI image generator with multi-provider support, live image editing filters, character presets, prompt history, and a slide-out Studio Controls panel.

---

## Repository Structure

```text
Generative-AI/
├── image-gen-app/              # Main DreamCanvas web app (React + Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── ImageGenerator.jsx      # Controlled prompt input, Enhance Prompt & Surprise Me
│   │   │   ├── ImageDisplay.jsx        # Loading/error/retry, PNG/JPG/WEBP export, Copy, Save, Seed
│   │   │   ├── Gallery.jsx             # Saved Gallery with restore, delete & clear actions
│   │   │   ├── StyleSelector.jsx       # Art style presets (including Photorealistic)
│   │   │   ├── CelebritySelector.jsx   # Searchable quick-generate character presets
│   │   │   └── ControlPanel.jsx        # Slide-out Studio Controls drawer (incl. Seed Control)
│   │   ├── utils/
│   │   │   ├── promptEnhancer.js       # Style-aware prompt enhancer & random prompt ideas
│   │   │   ├── styleHelpers.js         # Style prompt templates
│   │   │   └── celebrityHelpers.js     # 14 categories of character presets
│   │   ├── App.jsx                     # Multi-provider orchestration & state
│   │   └── index.css                   # Responsive dark/light glassmorphism UI
│   ├── hf_image_generator.py           # Standalone HuggingFace RealVisXL V4.0 Python script
│   ├── .env.example                    # Environment variable template
│   └── package.json
├── ai-saas/                    # Next.js starter scaffold (TypeScript + Tailwind CSS)
└── App.jsx, ImageDisplay.jsx,  # Legacy root-level DreamCanvas prototype files
    ImageGenerator.jsx, index.css, main.jsx
```

---

## DreamCanvas Features

- **Multi-Provider AI Generation**
  - **Auto Mode**: Automatically selects the best configured provider (`Gemini` → `OpenAI` → `HuggingFace` → free `Pollinations AI`).
  - **Pollinations AI (Free)**: Works out of the box with no API key required (`flux` model, seed variations, negative prompt, enhancement).
  - **Google Gemini** (`gemini-2.5-flash-image`): Fast generation with multi-variation support via `VITE_GEMINI_API_KEY`.
  - **OpenAI DALL-E 3**: HD/Standard generation with aspect ratios and multi-variation loop via `VITE_OPENAI_API_KEY`.
  - **HuggingFace RealVisXL V4.0**: Photorealistic inference via the HuggingFace Router API (`VITE_HF_TOKEN`).
- **Studio Controls Slide-Out Panel**
  - Switch AI provider manually and inspect key readiness badges (`Ready` / `No Key`).
  - Edit and reset the **Negative Prompt** (persisted in `localStorage`).
  - Configure **High Quality** toggle, **Aspect Ratio** (`Square 1:1`, `Portrait 3:4`, `Landscape 4:3`), and **Style**.
- **Art Styles**: `No Style`, `Photorealistic`, `Cyberpunk`, `Anime`, `3D Render`, `Watercolor`, `Oil Painting`.
- **Quick Generate Characters**: Search and filter presets across 14 categories (Cartoons, Superheroes, Gaming, Bollywood, Hollywood, TV Stars, Musicians, K-Pop, Cricket, Football, Basketball, Tennis, WWE).
- **Variations (1–4)**: Generate multiple variations with an interactive thumbnail switcher.
- **Prompt Enhancer & Surprise Me**: One-click style-aware prompt enrichment and curated random prompt generator.
- **Seed Control**: Fixed numeric seed input (`Reuse Last` / `Random`) in Studio Controls and clickable **Seed badges** under generated images for reproducible outputs on Pollinations AI & HuggingFace.
- **Live Image Filters & Multi-Format Export**: Adjust **Brightness**, **Contrast**, and **Saturation** in real time; export as **`PNG`**, **`JPG`**, or **`WEBP`** with active filters applied via canvas rendering. Includes **Copy** (image/link clipboard support), **Save**, and **Open** actions.
- **Saved Gallery**: Store up to 24 favorite images with metadata (prompt, style, ratio, seed) in `localStorage`. Click any thumbnail to restore it into the viewer, delete individual entries, or clear the gallery.
- **Image Viewer Reliability**: Displays a loading spinner until remote images finish rendering, handles errors with a **Retry** button, uses `object-fit: contain` to prevent cropping, and safely opens base64 data URLs in a new tab via Blob URLs.
- **Prompt History**: Safely persisted in `localStorage` with one-click re-generation and a **Clear** button.
- **Dark & Light Themes**: Full theme toggle with accessible contrast across all controls and drawers.

---

## Getting Started (DreamCanvas)

### 1. Install Dependencies

```bash
cd image-gen-app
npm install
```

### 2. Configure API Keys (Optional)

DreamCanvas works immediately with **Pollinations AI (Free)**—no API key is required. To enable additional providers, copy the example env file and add your keys:

```bash
cp .env.example .env
```

```env
# Google Gemini API Key (optional)
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# OpenAI API Key (optional - for DALL-E 3)
VITE_OPENAI_API_KEY=your_openai_api_key_here

# HuggingFace Token (optional - for RealVisXL V4.0)
VITE_HF_TOKEN=your_hf_token_here
```

> **Note:** Placeholder values (such as `your_api_key_here`) are automatically ignored so the app falls back cleanly to Pollinations AI. Never commit your `.env` file.

### 3. Run Locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### 4. Lint & Production Build

```bash
npm run lint
npm run build
npm run preview
```

---

## Python Script (HuggingFace RealVisXL V4.0)

You can also generate photorealistic images from the CLI using [`image-gen-app/hf_image_generator.py`](image-gen-app/hf_image_generator.py):

```bash
pip install requests
export HF_TOKEN="your_hf_token_here"   # PowerShell: $env:HF_TOKEN="your_hf_token_here"
python image-gen-app/hf_image_generator.py
```

The script calls HuggingFace's updated router endpoint:
`https://router.huggingface.co/hf-inference/models/SG161222/RealVisXL_V4.0`

---

## Tech Stack

- **Frontend**: React 19, Vite 7, CSS3 (Custom Properties, Glassmorphism, Responsive Grid)
- **AI Providers**: Pollinations AI (`flux`), Google Gemini (`gemini-2.5-flash-image`), OpenAI (`dall-e-3`), HuggingFace (`SG161222/RealVisXL_V4.0`)
- **CLI Script**: Python, `requests`
- **Additional Scaffold**: Next.js 16, React 19, TypeScript, Tailwind CSS 4 (`ai-saas/`)
