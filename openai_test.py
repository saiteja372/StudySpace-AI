
import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

api_key = os.getenv("OPENAI_API_KEY")
model = os.getenv("OPENAI_MODEL", "gpt-5.5")

if not api_key:
    raise RuntimeError("OpenAI API key not found in .env")

client = OpenAI(api_key=api_key)

response = client.responses.create(
    model=model,
    input="Explain photosynthesis in two simple sentences."
)

print("\nStudySpace AI Tutor Test")
print("-----------------------")
print(response.output_text)
