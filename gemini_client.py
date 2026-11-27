
import os
import json

from dotenv import load_dotenv
from google import genai
from google.genai import types
from groq import Groq


# Load environment variables
load_dotenv()


# Gemini configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

if not GEMINI_API_KEY:
    raise RuntimeError("GEMINI_API_KEY is missing from .env")

client = genai.Client(api_key=GEMINI_API_KEY)


# Groq configuration
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

groq_client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None


# ==========================================
# AI TUTOR - GEMINI
# ==========================================

def generate_tutor_response(question: str, subject: str = "General"):
    """
    Generate an educational response using Gemini.
    """

    prompt = f"""
    You are StudySpace AI Tutor, a helpful and friendly academic assistant.

    Subject: {subject}

    Student's question: {question}

    Instructions:
    1. Explain concepts in simple, student-friendly language.
    2. Provide accurate and relevant answers.
    3. Use examples wherever helpful.
    4. Organize longer answers with headings and bullet points.
    5. Encourage students to understand concepts rather than memorize them.
    """

    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=prompt
    )

    if not response.text:
        raise RuntimeError("Gemini returned an empty response.")

    return response.text


# ==========================================
# SMART NOTES - GEMINI
# ==========================================

def generate_study_notes(
    extracted_text: str = "",
    instruction: str = "Create clear and detailed study notes.",
    image_bytes: bytes = None,
    image_mime_type: str = None
):
    """
    Generate study notes using Gemini.
    Supports text and image-based learning material.
    """

    prompt = f"""
    You are StudySpace AI, an academic study-notes assistant.

    Create well-organized study notes using only the supplied
    learning material.

    Student instructions: {instruction}

    Follow this structure where appropriate:
    1. Topic Title
    2. Introduction
    3. Important Concepts
    4. Detailed Explanations
    5. Key Points
    6. Examples
    7. Important Definitions
    8. Quick Revision Summary

    Use headings, bullet points and simple explanations.
    Do not invent facts that are not supported by the material.
    """

    try:
        if image_bytes is not None:
            image_part = types.Part.from_bytes(
                data=image_bytes,
                mime_type=image_mime_type
            )

            response = client.models.generate_content(
                model=GEMINI_MODEL,
                contents=[prompt, image_part]
            )
        else:
            response = client.models.generate_content(
                model=GEMINI_MODEL,
                contents=f"{prompt}\n\nSOURCE MATERIAL:\n{extracted_text}"
            )

        if not response.text:
            raise RuntimeError("Gemini returned an empty response.")

        return response.text

    except Exception as error:
        print("STUDY NOTES AI ERROR:", repr(error))

        raise RuntimeError(
            "Unable to generate study notes right now."
        ) from error


# ==========================================
# PRACTICE QUIZ - GROQ
# ==========================================

def generate_quiz(
    subject: str,
    topic: str,
    difficulty: str,
    question_count: int
):
    """
    Generate MCQ questions using Groq.
    Gemini remains responsible for AI Tutor and Smart Notes.
    """

    if groq_client is None:
        raise RuntimeError("GROQ_API_KEY is missing from .env")

    prompt = f"""
    You are StudySpace AI, an expert academic quiz generator.

    Generate exactly {question_count} multiple-choice questions.

    Subject: {subject}
    Topic: {topic}
    Difficulty: {difficulty}

    Requirements:
    1. Generate EXACTLY {question_count} questions.
    2. Every question must have exactly four options.
    3. Options must be labelled A, B, C and D.
    4. Only one option must be correct.
    5. Include a clear explanation for each correct answer.
    6. Questions must be relevant to the given subject and topic.
    7. Match the requested difficulty level.
    8. Avoid duplicate questions.
    9. Do not include additional questions.

    Return ONLY valid JSON in this exact structure:
    {{
        "questions": [
            {{
                "question_text": "Question goes here",
                "option_a": "First option",
                "option_b": "Second option",
                "option_c": "Third option",
                "option_d": "Fourth option",
                "correct_answer": "A",
                "explanation": "Explanation goes here"
            }}
        ]
    }}
    """

    try:
        print("Generating quiz using Groq...")

        response = groq_client.chat.completions.create(
            model="openai/gpt-oss-20b",
            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            response_format={"type": "json_object"},
            max_completion_tokens=8192,
            reasoning_effort="low",
            temperature=0.3
        )

        response_text = response.choices[0].message.content

        if not response_text:
            raise RuntimeError("Groq returned an empty response.")

        # Parse generated JSON
        quiz_data = json.loads(response_text)
        questions = quiz_data.get("questions", [])

        # Debug information
        print("Questions requested:", question_count)
        print("Questions received:", len(questions))
        print("Groq finish reason:", response.choices[0].finish_reason)

        # Validate question count
        if len(questions) != question_count:
            raise RuntimeError(
                f"Groq returned {len(questions)} questions, "
                f"but {question_count} were requested."
            )

        # Validate question fields
        required_fields = [
            "question_text",
            "option_a",
            "option_b",
            "option_c",
            "option_d",
            "correct_answer",
            "explanation"
        ]

        for question in questions:

            if not isinstance(question, dict):
                raise RuntimeError("Invalid question format.")

            if not all(
                isinstance(question.get(field), str)
                and question[field].strip()
                for field in required_fields
            ):
                raise RuntimeError(
                    "A generated question is missing required fields."
                )

            question["correct_answer"] = (
                question["correct_answer"].strip().upper()
            )

            if question["correct_answer"] not in ["A", "B", "C", "D"]:
                raise RuntimeError(
                    "Groq returned an invalid correct answer."
                )

        print("Quiz generated successfully using Groq!")

        return questions

    except Exception as error:
        print("QUIZ GENERATION ERROR:", repr(error))

        raise RuntimeError(
            "Unable to generate quiz questions right now."
        ) from error
