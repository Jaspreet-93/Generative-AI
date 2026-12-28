import requests
import os

API_URL = "https://router.huggingface.co/hf-inference/models/SG161222/RealVisXL_V4.0"

# Get token from environment variable or replace with your token
HF_TOKEN = os.getenv("HF_TOKEN", "YOUR_HF_TOKEN_HERE")
headers = {"Authorization": f"Bearer {HF_TOKEN}"}


def generate_image(user_input: str) -> bytes:
    """
    Generate a photorealistic image using the RealVisXL_V4.0 model.
    
    Args:
        user_input: Description of what to generate (e.g., "Virat Kohli")
    
    Returns:
        Image bytes that can be saved to a file
    """
    payload = {
        "inputs": f"(photorealistic:1.4), raw photo of {user_input}, detailed skin texture, 8k uhd, dslr, sharp focus",
        "parameters": {
            "negative_prompt": "cartoon, 3d render, painting, disfigured, bad anatomy, blurry, low quality, ugly",
            "num_inference_steps": 30,
            "guidance_scale": 7.5
        }
    }
    
    response = requests.post(API_URL, headers=headers, json=payload)
    
    if response.status_code != 200:
        raise Exception(f"API Error: {response.status_code} - {response.text}")
    
    return response.content


def save_image(image_bytes: bytes, filename: str = "generated_image.png"):
    """Save image bytes to a file."""
    with open(filename, "wb") as f:
        f.write(image_bytes)
    print(f"Image saved to {filename}")


# Example usage:
if __name__ == "__main__":
    # Replace with your prompt
    image_bytes = generate_image("Virat Kohli")
    save_image(image_bytes, "virat_kohli.png")
