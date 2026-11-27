
from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field


# User Registration Schema
class UserRegister(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


# User Login Schema
class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


# User Response Schema
class UserResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr

    model_config = ConfigDict(from_attributes=True)

    # User Profile Update Schema
class UserProfileUpdate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr


# JWT Token Response Schema
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# Forgot Password Request Schema
class ForgotPasswordRequest(BaseModel):
    email: EmailStr


# Reset Password Request Schema
class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


# AI Tutor Request Schema
class AITutorRequest(BaseModel):
    question: str = Field(min_length=1, max_length=10000)
    subject: str = Field(default="General", max_length=150)
    conversation_id: int | None = None


# AI Message Response Schema
class AIMessageResponse(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# AI Conversation Response Schema
class AIConversationResponse(BaseModel):
    id: int
    title: str
    subject: str
    created_at: datetime
    updated_at: datetime
    messages: list[AIMessageResponse] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


# Subject Create Schema
class SubjectCreate(BaseModel):
    subject_name: str = Field(min_length=1, max_length=150)
    subject_code: str = Field(min_length=1, max_length=50)
    semester: int = Field(ge=1, le=12)


# Subject Update Schema
class SubjectUpdate(BaseModel):
    subject_name: str = Field(min_length=1, max_length=150)
    subject_code: str = Field(min_length=1, max_length=50)
    semester: int = Field(ge=1, le=12)


# Subject Response Schema
class SubjectResponse(BaseModel):
    id: int
    subject_name: str
    subject_code: str
    semester: int
    user_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)



class NoteCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=1)
    subject_id: int | None = None


class NoteResponse(BaseModel):
    id: int
    title: str
    content: str
    user_id: int
    subject_id: int | None
    created_at: datetime
    updated_at: datetime | None

    model_config = ConfigDict(from_attributes=True)



# =========================
# STUDY PLANNER SCHEMAS
# =========================

from typing import Literal



class StudyTaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    subject: str = Field(default="General", max_length=150)
    due_date: datetime | None = None
    duration: int = Field(default=60, ge=1)
    priority: Literal["Low", "Medium", "High"] = "Medium"


class StudyTaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    subject: str | None = Field(default=None, max_length=150)
    due_date: datetime | None = None
    duration: int | None = Field(default=None, ge=1)
    priority: Literal["Low", "Medium", "High"] | None = None
    status: Literal["Pending", "In Progress", "Completed"] | None = None


class StudyTaskResponse(BaseModel):
    id: int
    title: str
    description: str | None
    subject: str
    due_date: datetime | None
    duration: int
    priority: str
    status: str
    user_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)







# =========================
# QUIZ SCHEMAS
# =========================

class QuizGenerateRequest(BaseModel):
    subject: str
    topic: str
    difficulty: str
    question_count: int


class QuizQuestionResponse(BaseModel):
    id: int
    question_text: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str


class QuizGenerateResponse(BaseModel):
    id: int
    title: str
    total_questions: int
    questions: list[QuizQuestionResponse]


class QuizSubmitRequest(BaseModel):
    answers: dict[int, str]


class QuizAnswerResult(BaseModel):
    question_id: int
    selected_answer: str | None
    correct_answer: str
    is_correct: bool
    explanation: str | None


class QuizSubmitResponse(BaseModel):
    attempt_id: int
    score: int
    correct_answers: int
    total_questions: int
    results: list[QuizAnswerResult]


class PushSubscriptionCreate(BaseModel):
    endpoint: str
    keys: dict[str, str]


class PushSubscriptionResponse(BaseModel):
    id: int
    endpoint: str

    model_config = ConfigDict(from_attributes=True)




