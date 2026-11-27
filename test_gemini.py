
import os
from dotenv import load_dotenv
from google import genai

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise RuntimeError("GEMINI_API_KEY is missing.")

client = genai.Client(api_key=api_key)

try:
    response = client.models.generate_content(
        model="gemini-3.8-flash",
        contents="Generate one MCQ about database normalization with four options and an explanation."
    )

    print("\nSUCCESS! Gemini API is working.")
    print(response.text)

except Exception as error:
    print("\nGEMINI API TEST FAILED:")
    print(repr(error))
