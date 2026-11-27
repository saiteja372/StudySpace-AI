
import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

api_key = os.getenv("GROQ_API_KEY")

if not api_key:
    raise RuntimeError("GROQ_API_KEY is missing from .env")

client = Groq(api_key=api_key)

try:
    response = client.chat.completions.create(
        model="openai/gpt-oss-20b",
        messages=[
            {
                "role": "user",
                "content": """
                Generate one MCQ about database normalization.

                Give:
                1. Question
                2. Four options A, B, C, D
                3. Correct answer
                4. Explanation
                """
            }
        ],
        temperature=0.5
    )

    print("\nSUCCESS! Groq API is working.")
    print(response.choices[0].message.content)

except Exception as error:
    print("\nGROQ API TEST FAILED:")
    print(repr(error))
