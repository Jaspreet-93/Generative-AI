import React, { useState } from 'react';
import ImageGenerator from './components/ImageGenerator';
import ImageDisplay from './components/ImageDisplay';
function App() {
  const [imageUrl, setImageUrl] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const generateImage = async (prompt) => {
    setIsLoading(true);
    setError(null);
    setImageUrl(null);
    try {
      const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
      // If no API key is set, use the "Free/Mock" generator (Pollinations.ai)
      if (!apiKey || apiKey === 'your_api_key_here') {
        console.log("No API Key found, using Free AI Service.");
        // Use Pollinations.ai (Free AI) so user gets actual generated images
        const enhancedPrompt = encodeURIComponent(prompt + " 4k, high quality, photorealistic");
        const finalUrl = `https://image.pollinations.ai/prompt/${enhancedPrompt}?width=1024&height=1024&nologo=true&seed=${Date.now()}`;
        // Pollinations is fast, but adding a tiny delay for effect
        await new Promise(resolve => setTimeout(resolve, 800));
        setImageUrl(finalUrl);
        return;
      }
      // Real API Call to OpenAI DALL-E
      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "dall-e-3",
          prompt: prompt,
          n: 1,
          size: "1024x1024"
        })
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Failed to generate image');
      }
      const data = await response.json();
      setImageUrl(data.data[0].url);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to dream up an image. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <>
      <header className="app-header">
        <h1 className="app-title">DreamCanvas</h1>
        <p className="app-subtitle">Turn your words into visual masterpieces</p>
      </header>
      <main>
        <ImageDisplay imageUrl={imageUrl} isLoading={isLoading} error={error} />
        <ImageGenerator onGenerate={generateImage} isGenerating={isLoading} />
      </main>
    </>
  );
}
export default App;
