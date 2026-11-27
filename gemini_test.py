
import os
from dotenv import load_dotenv
from google import genai

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
model = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")

if not api_key:
    raise RuntimeError("Gemini API key not found in .env")

client = genai.Client(api_key=api_key)

response = client.models.generate_content(
    model=model,
    contents="Explain photosynthesis in two simple sentences."
)

print("\nStudySpace Gemini AI Test")
print("-------------------------")
print(response.text)

client.close()
