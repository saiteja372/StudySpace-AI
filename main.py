
# ==========================================
# IMPORTS
# ==========================================

import json
import os

from pathlib import Path
from datetime import datetime, timedelta, timezone, time
from zoneinfo import ZoneInfo

from dotenv import load_dotenv
from pywebpush import webpush, WebPushException
from apscheduler.schedulers.background import BackgroundScheduler

from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
    status,
    Body,
    UploadFile,
    File,
    Form
)

from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy import text
from sqlalchemy.orm import Session

from database import (
    engine,
    Base,
    get_db,
    SessionLocal
)

from models import (
    User,
    PasswordResetToken,
    AIConversation,
    AIMessage,
    Subject,
    Note,
    StudyTask,
    PushSubscription,
    TaskReminder,
    NotificationPreference,
    NotificationLog,
    Quiz,
    QuizQuestion,
    QuizAttempt
)

from schemas import (
    UserRegister,
    UserResponse,
    UserProfileUpdate,
    UserLogin,
    TokenResponse,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    AITutorRequest,
    AIConversationResponse,
    SubjectCreate,
    SubjectUpdate,
    SubjectResponse,
    NoteCreate,
    NoteResponse,
    StudyTaskCreate,
    StudyTaskUpdate,
    StudyTaskResponse,
    PushSubscriptionCreate,
    QuizGenerateRequest,
    QuizGenerateResponse,
    QuizSubmitRequest,
    QuizSubmitResponse
)

from gemini_client import (
    generate_tutor_response,
    generate_study_notes,
    generate_quiz
)

from file_extractor import extract_text_from_file

from auth import get_current_user

from security import (
    hash_password,
    verify_password,
    create_access_token,
    generate_reset_token,
    hash_reset_token,
    send_password_reset_email
)


# ==========================================
# LOAD ENVIRONMENT VARIABLES
# ==========================================

load_dotenv()


# ==========================================
# FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="StudySpace API",
    description="Backend API for the StudySpace AI Study Assistant",
    version="1.0.0"
)


# ==========================================
# STUDYSPACE TASK REMINDER NOTIFICATIONS
# ==========================================

scheduler = BackgroundScheduler(
    timezone="Asia/Kolkata"
)


def send_push_notification(subscription, title, message):

    private_key_path = os.getenv("VAPID_PRIVATE_KEY_PATH")
    vapid_subject = os.getenv("VAPID_CLAIMS_SUB")

    if not private_key_path or not vapid_subject:
        raise RuntimeError("VAPID configuration is incomplete.")

    subscription_info = {
        "endpoint": subscription.endpoint,
        "keys": {
            "p256dh": subscription.p256dh,
            "auth": subscription.auth
        }
    }

    payload = {
        "title": title,
        "body": message,
        "url": "/"
    }

    webpush(
        subscription_info=subscription_info,
        data=json.dumps(payload),
        vapid_private_key=private_key_path,
        vapid_claims={"sub": vapid_subject}
    )


def check_due_task_reminders():
    db = SessionLocal()
    timezone = ZoneInfo("Asia/Kolkata")

    try:
        today = datetime.now(timezone).date()
        tomorrow = today + timedelta(days=1)

        tasks = db.query(StudyTask).filter(
            StudyTask.status == "Pending",
            StudyTask.due_date.isnot(None)
        ).all()

        for task in tasks:
            due_date = task.due_date

            if due_date.tzinfo is not None:
                task_due_date = due_date.astimezone(timezone).date()
            else:
                task_due_date = due_date.date()

            preferences = db.query(NotificationPreference).filter(
                NotificationPreference.user_id == task.user_id
            ).first()

            # Existing defaults: study reminders ON, deadline alerts ON
            study_enabled = (
                preferences.study_reminders
                if preferences else True
            )

            deadline_enabled = (
                preferences.deadline_alerts
                if preferences else True
            )

            notification_type = None
            event_key = None
            title = None
            message = None

            # Study reminder: task is due today
            if task_due_date == today and study_enabled:
                already_sent = db.query(TaskReminder).filter(
                    TaskReminder.task_id == task.id,
                    TaskReminder.user_id == task.user_id
                ).first()

                if already_sent:
                    continue

                notification_type = "study_reminder"
                title = "StudySpace Reminder"
                message = f"Your task '{task.title}' is due today!"

            # Deadline alert: task is due tomorrow
            elif task_due_date == tomorrow and deadline_enabled:
                event_key = f"deadline:{task.id}:{task_due_date}"

                already_sent = db.query(NotificationLog).filter(
                    NotificationLog.event_key == event_key
                ).first()

                if already_sent:
                    continue

                title = "StudySpace Deadline Alert"
                message = f"Your task '{task.title}' is due tomorrow!"

            else:
                continue

            subscriptions = db.query(PushSubscription).filter(
                PushSubscription.user_id == task.user_id
            ).all()

            notification_sent = False

            for subscription in subscriptions:
                try:
                    send_push_notification(
                        subscription,
                        title,
                        message
                    )
                    notification_sent = True

                except WebPushException as error:
                    print(
                        "Push notification failed:",
                        type(error).__name__
                    )

                    response = error.response

                    if response and response.status_code in (404, 410):
                        db.delete(subscription)

            if notification_sent:
                if notification_type == "study_reminder":
                    db.add(TaskReminder(
                        task_id=task.id,
                        user_id=task.user_id
                    ))
                else:
                    db.add(NotificationLog(
                        user_id=task.user_id,
                        event_key=event_key
                    ))

            db.commit()

    except Exception as error:
        db.rollback()
        print(
            "REMINDER CHECK ERROR:",
            type(error).__name__
        )

    finally:
        db.close()


def send_daily_progress_updates():
    db = SessionLocal()
    timezone = ZoneInfo("Asia/Kolkata")

    try:
        today = datetime.now(timezone).date()

        start_of_day = datetime.combine(
            today,
            time.min,
            tzinfo=timezone
        )

        start_of_tomorrow = datetime.combine(
            today + timedelta(days=1),
            time.min,
            tzinfo=timezone
        )

        # Find users who have push subscriptions
        user_ids = [
            row[0] for row in
            db.query(PushSubscription.user_id).distinct().all()
        ]

        for user_id in user_ids:
            preferences = db.query(NotificationPreference).filter(
                NotificationPreference.user_id == user_id
            ).first()

            # Daily progress is OFF by default
            if not preferences or not preferences.daily_progress_updates:
                continue

            event_key = f"daily-progress:{user_id}:{today}"

            already_sent = db.query(NotificationLog).filter(
                NotificationLog.event_key == event_key
            ).first()

            if already_sent:
                continue

            completed_count = db.query(StudyTask).filter(
                StudyTask.user_id == user_id,
                StudyTask.status == "Completed",
                StudyTask.completed_at >= start_of_day,
                StudyTask.completed_at < start_of_tomorrow
            ).count()

            pending_count = db.query(StudyTask).filter(
                StudyTask.user_id == user_id,
                StudyTask.status == "Pending"
            ).count()

            subscriptions = db.query(PushSubscription).filter(
                PushSubscription.user_id == user_id
            ).all()

            notification_sent = False

            message = (
                f"Today you completed {completed_count} tasks. "
                f"You have {pending_count} pending tasks remaining."
            )

            for subscription in subscriptions:
                try:
                    send_push_notification(
                        subscription,
                        "StudySpace Daily Progress",
                        message
                    )
                    notification_sent = True

                except WebPushException as error:
                    print(
                        "Daily progress push failed:",
                        type(error).__name__
                    )

                    response = error.response

                    if response and response.status_code in (404, 410):
                        db.delete(subscription)

            if notification_sent:
                db.add(NotificationLog(
                    user_id=user_id,
                    event_key=event_key
                ))

            db.commit()

    except Exception as error:
        db.rollback()
        print(
            "DAILY PROGRESS ERROR:",
            type(error).__name__
        )

    finally:
        db.close()




# ==========================================
# SCHEDULER STARTUP AND SHUTDOWN
# ==========================================

@app.on_event("startup")
def start_reminder_scheduler():

    if not scheduler.running:

        scheduler.add_job(
            check_due_task_reminders,
            trigger="interval",
            minutes=1,
            id="study_task_reminders",
            replace_existing=True
        )

        scheduler.add_job(
    send_daily_progress_updates,
    "cron",
    hour=20,
    minute=0,
    timezone="Asia/Kolkata",
    id="daily_progress_updates",
    replace_existing=True
)

        scheduler.start()

    print("StudySpace reminder scheduler started.")


@app.on_event("shutdown")
def stop_reminder_scheduler():

    if scheduler.running:
        scheduler.shutdown(wait=False)

    print("StudySpace reminder scheduler stopped.")


# ==========================================
# MIDDLEWARE
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# CREATE DATABASE TABLES
# ==========================================

Base.metadata.create_all(bind=engine)



# Home API
@app.get("/")
def home():
    return {
        "message": "Welcome to StudySpace API!",
        "status": "Backend is running successfully"
    }


# Health Check API
@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "application": "StudySpace"
    }


# Database Connection Test API
@app.get("/api/db-test")
def database_test():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "success",
            "message": "StudySpace database connected successfully!"
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Database connection failed."
        )


# Student Registration API
@app.post(
    "/api/auth/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    user: UserRegister,
    db: Session = Depends(get_db)
):
    existing_user = db.query(User).filter(
        User.email == user.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered."
        )

    hashed_password = hash_password(user.password)

    new_user = User(
        full_name=user.full_name,
        email=str(user.email),
        hashed_password=hashed_password
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


# Student Login API
@app.post(
    "/api/auth/login",
    response_model=TokenResponse
)
def login_user(
    user: UserLogin,
    db: Session = Depends(get_db)
):
    existing_user = db.query(User).filter(
        User.email == str(user.email)
    ).first()

    if not existing_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    if not verify_password(
        user.password,
        existing_user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    access_token = create_access_token(
        data={"sub": str(existing_user.id)}
    )

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


# Get Current Logged-in Student
@app.get(
    "/api/auth/me",
    response_model=UserResponse
)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user

# Update Current Logged-in Student Profile
@app.put(
    "/api/auth/me",
    response_model=UserResponse
)
def update_my_profile(
    profile_data: UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check whether another account uses this email
    existing_user = db.query(User).filter(
        User.email == str(profile_data.email),
        User.id != current_user.id
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered."
        )

    # Update profile information
    current_user.full_name = profile_data.full_name.strip()
    current_user.email = str(profile_data.email)

    try:
        db.commit()
        db.refresh(current_user)
        return current_user
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update profile."
        )


# Forgot Password API
@app.post("/api/auth/forgot-password")
def forgot_password(
    request: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    response = {
        "message": (
            "If an account exists with this email, "
            "password reset instructions will be sent."
        )
    }

    user = db.query(User).filter(
        User.email == str(request.email)
    ).first()

    if not user:
        return response

    try:
        # Invalidate previous unused reset tokens
        existing_tokens = db.query(PasswordResetToken).filter(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used_at.is_(None)
        ).all()

        for old_token in existing_tokens:
            old_token.used_at = datetime.now(timezone.utc)

        # Generate a new secure reset token
        reset_token = generate_reset_token()

        reset_record = PasswordResetToken(
            user_id=user.id,
            token_hash=hash_reset_token(reset_token),
            expires_at=(
                datetime.now(timezone.utc) + timedelta(minutes=15)
            )
        )

        db.add(reset_record)
        db.flush()

        # Send password reset email
        send_password_reset_email(
            user.email,
            reset_token
        )

        db.commit()

    except Exception as error:
        db.rollback()

        # Log only the error type, never the token or credentials
        print(
            "Password reset email error:",
            type(error).__name__
        )

    return response

# Reset Password API
@app.post("/api/auth/reset-password")
def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    # Hash the submitted token before database lookup
    hashed_token = hash_reset_token(request.token)

    reset_record = db.query(PasswordResetToken).filter(
        PasswordResetToken.token_hash == hashed_token,
        PasswordResetToken.used_at.is_(None)
    ).first()

    if not reset_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or already used reset token."
        )

    # Check token expiry
    if reset_record.expires_at <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset link has expired."
        )

    # Find the account associated with the token
    user = db.query(User).filter(
        User.id == reset_record.user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid password reset request."
        )

    try:
        # Hash and update the new password
        user.hashed_password = hash_password(
            request.new_password
        )

        # Mark this token as used
        reset_record.used_at = datetime.now(timezone.utc)

        # Invalidate all other unused reset tokens
        other_tokens = db.query(PasswordResetToken).filter(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used_at.is_(None),
            PasswordResetToken.id != reset_record.id
        ).all()

        for token in other_tokens:
            token.used_at = datetime.now(timezone.utc)

        db.commit()

        return {
            "message": "Password reset successfully. You can now log in with your new password."
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to reset password. Please try again."
        )
    

@app.post("/api/ai/tutor")
def ask_ai_tutor(
    request: AITutorRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):


    # Find an existing conversation or create a new one
    if request.conversation_id is not None:
        conversation = db.query(AIConversation).filter(
            AIConversation.id == request.conversation_id,
            AIConversation.user_id == current_user.id
        ).first()

        if not conversation:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found"
            )

    else:
        conversation = AIConversation(
            title=request.question[:50],
            subject=request.subject,
            user_id=current_user.id
        )
        db.add(conversation)

    conversation.subject = request.subject


    try:
        # Save the student's question
        user_message = AIMessage(
            role="user",
            content=request.question,
            conversation=conversation
        )
        db.add(user_message)
        db.flush()

        # Generate the AI response
        answer = generate_tutor_response(
            question=request.question,
            subject=request.subject
        )

        # Save the AI response
        assistant_message = AIMessage(
            role="assistant",
            content=answer,
            conversation=conversation
        )
        db.add(assistant_message)

        conversation.updated_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(conversation)

        return {
            "success": True,
            "conversation_id": conversation.id,
            "title": conversation.title,
            "subject": request.subject,
            "question": request.question,
            "answer": answer
        }

    except Exception as error:
        db.rollback()
        print("AI TUTOR ERROR:", type(error).__name__)

        raise HTTPException(
            status_code=502,
            detail="AI Tutor is temporarily unavailable. Please try again."
        )
    
@app.get(
    "/api/ai/conversations",
    response_model=list[AIConversationResponse]
)
def get_ai_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conversations = (
        db.query(AIConversation)
        .filter(AIConversation.user_id == current_user.id)
        .order_by(AIConversation.updated_at.desc())
        .all()
    )

    return conversations
@app.get(
    "/api/ai/conversations/{conversation_id}",
    response_model=AIConversationResponse
)
def get_ai_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conversation = db.query(AIConversation).filter(
        AIConversation.id == conversation_id,
        AIConversation.user_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found"
        )

    return conversation

@app.delete("/api/ai/conversations/{conversation_id}")
def delete_ai_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conversation = db.query(AIConversation).filter(
        AIConversation.id == conversation_id,
        AIConversation.user_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found"
        )

    try:
        # Delete all messages belonging to this conversation
        db.query(AIMessage).filter(
            AIMessage.conversation_id == conversation_id
        ).delete(synchronize_session=False)

        # Delete the conversation
        db.delete(conversation)
        db.commit()

        return {
            "success": True,
            "message": "Conversation deleted successfully"
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to delete conversation"
        )

@app.patch("/api/ai/conversations/{conversation_id}/rename")
def rename_ai_conversation(
    conversation_id: int,
    title: str = Body(..., embed=True),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conversation = db.query(AIConversation).filter(
        AIConversation.id == conversation_id,
        AIConversation.user_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found"
        )

    new_title = title.strip()

    if not new_title:
        raise HTTPException(
            status_code=400,
            detail="Conversation title cannot be empty."
        )

    if len(new_title) > 100:
        raise HTTPException(
            status_code=400,
            detail="Conversation title must be 100 characters or fewer."
        )

    try:
        conversation.title = new_title
        conversation.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(conversation)

        return {
            "success": True,
            "message": "Conversation renamed successfully.",
            "id": conversation.id,
            "title": conversation.title
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to rename conversation."
        )

    # ==============================
# SUBJECT MANAGEMENT APIs
# ==============================

@app.post(
    "/api/subjects",
    response_model=SubjectResponse,
    status_code=status.HTTP_201_CREATED
)
def create_subject(
    subject_data: SubjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_subject = Subject(
        subject_name=subject_data.subject_name.strip(),
        subject_code=subject_data.subject_code.strip(),
        semester=subject_data.semester,
        user_id=current_user.id
    )

    db.add(new_subject)
    db.commit()
    db.refresh(new_subject)

    return new_subject


@app.get(
    "/api/subjects",
    response_model=list[SubjectResponse]
)
def get_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    subjects = db.query(Subject).filter(
        Subject.user_id == current_user.id
    ).order_by(
        Subject.semester,
        Subject.subject_name
    ).all()

    return subjects


@app.put(
    "/api/subjects/{subject_id}",
    response_model=SubjectResponse
)
def update_subject(
    subject_id: int,
    subject_data: SubjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    subject = db.query(Subject).filter(
        Subject.id == subject_id,
        Subject.user_id == current_user.id
    ).first()

    if not subject:
        raise HTTPException(
            status_code=404,
            detail="Subject not found"
        )

    subject.subject_name = subject_data.subject_name.strip()
    subject.subject_code = subject_data.subject_code.strip()
    subject.semester = subject_data.semester

    db.commit()
    db.refresh(subject)

    return subject


@app.delete(
    "/api/subjects/{subject_id}"
)
def delete_subject(
    subject_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    subject = db.query(Subject).filter(
        Subject.id == subject_id,
        Subject.user_id == current_user.id
    ).first()

    if not subject:
        raise HTTPException(
            status_code=404,
            detail="Subject not found"
        )

    db.delete(subject)
    db.commit()

    return {
        "message": "Subject deleted successfully"
    }


@app.post("/api/notes", response_model=NoteResponse, status_code=201)
def create_note(
    note_data: NoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    title = note_data.title.strip()
    content = note_data.content.strip()

    if not title or not content:
        raise HTTPException(
            status_code=400,
            detail="Title and content cannot be empty."
        )

    if note_data.subject_id is not None:
        subject = db.query(Subject).filter(
            Subject.id == note_data.subject_id,
            Subject.user_id == current_user.id
        ).first()

        if not subject:
            raise HTTPException(
                status_code=404,
                detail="Subject not found."
            )

    new_note = Note(
        title=title,
        content=content,
        user_id=current_user.id,
        subject_id=note_data.subject_id
    )

    db.add(new_note)
    db.commit()
    db.refresh(new_note)

    return new_note


@app.get("/api/notes", response_model=list[NoteResponse])
def get_notes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notes = db.query(Note).filter(
        Note.user_id == current_user.id
    ).order_by(Note.created_at.desc()).all()

    return notes


@app.put("/api/notes/{note_id}", response_model=NoteResponse)
def update_note(
    note_id: int,
    note_data: NoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = db.query(Note).filter(
        Note.id == note_id,
        Note.user_id == current_user.id
    ).first()

    if not note:
        raise HTTPException(
            status_code=404,
            detail="Note not found."
        )

    title = note_data.title.strip()
    content = note_data.content.strip()

    if not title or not content:
        raise HTTPException(
            status_code=400,
            detail="Title and content cannot be empty."
        )

    if note_data.subject_id is not None:
        subject = db.query(Subject).filter(
            Subject.id == note_data.subject_id,
            Subject.user_id == current_user.id
        ).first()

        if not subject:
            raise HTTPException(
                status_code=404,
                detail="Subject not found."
            )

    note.title = title
    note.content = content
    note.subject_id = note_data.subject_id

    db.commit()
    db.refresh(note)

    return note



@app.delete("/api/notes/{note_id}")
def delete_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = db.query(Note).filter(
        Note.id == note_id,
        Note.user_id == current_user.id
    ).first()

    if not note:
        raise HTTPException(
            status_code=404,
            detail="Note not found."
        )

    db.delete(note)
    db.commit()

    return {"message": "Note deleted successfully"}


# =========================
# STUDY PLANNER APIs
# =========================

@app.get(
    "/api/study-tasks",
    response_model=list[StudyTaskResponse]
)
def get_study_tasks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    tasks = (
        db.query(StudyTask)
        .filter(StudyTask.user_id == current_user.id)
        .order_by(StudyTask.created_at.desc())
        .all()
    )

    return tasks



@app.post(
    "/api/study-tasks",
    response_model=StudyTaskResponse,
    status_code=status.HTTP_201_CREATED
)
def create_study_task(
    task_data: StudyTaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_task = StudyTask(
        title=task_data.title.strip(),
        description=task_data.description,
        due_date=task_data.due_date,
        priority=task_data.priority,
        status="Pending",
        user_id=current_user.id
    )

    if not new_task.title:
        raise HTTPException(
            status_code=400,
            detail="Task title cannot be empty."
        )

    db.add(new_task)
    db.commit()
    db.refresh(new_task)

    return new_task


@app.put(
    "/api/study-tasks/{task_id}",
    response_model=StudyTaskResponse
)
def update_study_task(
    task_id: int,
    task_data: StudyTaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(StudyTask).filter(
        StudyTask.id == task_id,
        StudyTask.user_id == current_user.id
    ).first()

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Study task not found."
        )

    update_data = task_data.model_dump(exclude_unset=True)

    if "title" in update_data:
        update_data["title"] = update_data["title"].strip()

        if not update_data["title"]:
            raise HTTPException(
                status_code=400,
                detail="Task title cannot be empty."
            )

    
    for field, value in update_data.items():

        if field == "status":

            if value == "Completed" and task.status != "Completed":
                task.completed_at = datetime.now(
                    ZoneInfo("Asia/Kolkata")
                )

            elif value != "Completed":
                task.completed_at = None

        setattr(task, field, value)


    db.commit()
    db.refresh(task)

    return task


@app.delete("/api/study-tasks/{task_id}")
def delete_study_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(StudyTask).filter(
        StudyTask.id == task_id,
        StudyTask.user_id == current_user.id
    ).first()

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Study task not found."
        )

    db.delete(task)
    db.commit()

    return {
        "success": True,
        "message": "Study task deleted successfully."
    }



# =========================
# PUSH NOTIFICATION APIs
# =========================

@app.post("/api/notifications/subscribe")
def subscribe_to_notifications(
    subscription_data: PushSubscriptionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    endpoint = subscription_data.endpoint
    keys = subscription_data.keys

    p256dh = keys.get("p256dh")
    auth_key = keys.get("auth")

    if not p256dh or not auth_key:
        raise HTTPException(
            status_code=400,
            detail="Invalid push subscription keys."
        )

    existing_subscription = db.query(PushSubscription).filter(
        PushSubscription.endpoint == endpoint
    ).first()

    if existing_subscription:
        existing_subscription.user_id = current_user.id
        existing_subscription.p256dh = p256dh
        existing_subscription.auth = auth_key
    else:
        new_subscription = PushSubscription(
            endpoint=endpoint,
            p256dh=p256dh,
            auth=auth_key,
            user_id=current_user.id
        )
        db.add(new_subscription)

    db.commit()

    return {
        "success": True,
        "message": "Notification subscription saved successfully."
    }


@app.get("/api/notifications/preferences")
def get_notification_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    preferences = db.query(NotificationPreference).filter(
        NotificationPreference.user_id == current_user.id
    ).first()

    if not preferences:
        preferences = NotificationPreference(
            user_id=current_user.id
        )
        db.add(preferences)
        db.commit()
        db.refresh(preferences)

    return {
        "studyReminders": preferences.study_reminders,
        "deadlineAlerts": preferences.deadline_alerts,
        "dailyProgressUpdates": preferences.daily_progress_updates
    }


@app.put("/api/notifications/preferences")
def update_notification_preferences(
    preferences_data: dict = Body(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    preferences = db.query(NotificationPreference).filter(
        NotificationPreference.user_id == current_user.id
    ).first()

    if not preferences:
        preferences = NotificationPreference(
            user_id=current_user.id
        )
        db.add(preferences)

    preferences.study_reminders = preferences_data.get(
        "studyReminders", preferences.study_reminders
    )
    preferences.deadline_alerts = preferences_data.get(
        "deadlineAlerts", preferences.deadline_alerts
    )
    preferences.daily_progress_updates = preferences_data.get(
        "dailyProgressUpdates", preferences.daily_progress_updates
    )

    db.commit()
    db.refresh(preferences)

    return {
        "success": True,
        "message": "Notification preferences updated successfully."
    }



@app.get("/api/notifications/vapid-public-key")
def get_vapid_public_key():
    public_key = os.getenv("VAPID_PUBLIC_KEY")

    if not public_key:
        raise HTTPException(
            status_code=500,
            detail="VAPID public key is not configured."
        )

    return {"publicKey": public_key}




# ==========================================
# SMART NOTES - AI FILE UPLOAD & GENERATION
# ==========================================

MAX_FILE_SIZE = 15 * 1024 * 1024  # 15 MB

ALLOWED_EXTENSIONS = {
    ".pdf", ".docx", ".doc", ".txt", ".rtf",
    ".pptx", ".ppt", ".xlsx", ".xls", ".csv",
    ".jpg", ".jpeg", ".png", ".webp"
}


@app.post("/api/notes/generate")
def generate_notes_from_upload(
    file: UploadFile = File(...),
instruction: str = Form(
    default="Create clear and detailed study notes."
),
    current_user: User = Depends(get_current_user)
):
    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Please select a file."
        )

    extension = Path(file.filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="This file format is not supported."
        )

    file_bytes = file.file.read(MAX_FILE_SIZE + 1)

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size must not exceed 15 MB."
        )

    image_mime_types = {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp"
    }

    try:
        # Image files: send directly to Gemini
        if extension in image_mime_types:
            generated_content = generate_study_notes(
                instruction=instruction,
                image_bytes=file_bytes,
                image_mime_type=image_mime_types[extension]
            )

        # Other files: extract their text first
        else:
            extracted_text = extract_text_from_file(
                file.filename,
                file_bytes
            )

            generated_content = generate_study_notes(
                extracted_text=extracted_text,
                instruction=instruction
            )

        return {
            "success": True,
            "filename": file.filename,
            "title": Path(file.filename).stem,
            "content": generated_content
        }

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except RuntimeError as error:
        raise HTTPException(
            status_code=502,
            detail=str(error)
        )

    except Exception as error:
        print("NOTES GENERATION ERROR:", type(error).__name__)

        raise HTTPException(
            status_code=500,
            detail="Unable to process this file right now."
        )


    # =========================
# QUIZ GENERATION API
# =========================

@app.post(
    "/api/quizzes/generate",
    response_model=QuizGenerateResponse,
    status_code=status.HTTP_201_CREATED
)
def create_quiz(
    request: QuizGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    subject_name = request.subject.strip()
    topic = request.topic.strip()
    difficulty = request.difficulty.strip().capitalize()

    if not subject_name or not topic:
        raise HTTPException(
            status_code=400,
            detail="Subject and topic cannot be empty."
        )

    if difficulty not in ["Easy", "Medium", "Hard"]:
        raise HTTPException(
            status_code=400,
            detail="Difficulty must be Easy, Medium or Hard."
        )

    if request.question_count not in [5, 10, 15, 20]:
        raise HTTPException(
            status_code=400,
            detail="Question count must be 5, 10, 15 or 20."
        )

    try:
        subject = db.query(Subject).filter(
            Subject.subject_name == subject_name,
            Subject.user_id == current_user.id
        ).first()

        questions = generate_quiz(
            subject=subject_name,
            topic=topic,
            difficulty=difficulty,
            question_count=request.question_count
        )

        new_quiz = Quiz(
            title=f"{subject_name} - {topic}",
            total_questions=len(questions),
            total_marks=len(questions),
            user_id=current_user.id,
            subject_id=subject.id if subject else None
        )

        db.add(new_quiz)
        db.flush()

        for question in questions:
            new_question = QuizQuestion(
                question_text=question["question_text"],
                option_a=question["option_a"],
                option_b=question["option_b"],
                option_c=question["option_c"],
                option_d=question["option_d"],
                correct_answer=question["correct_answer"],
                explanation=question["explanation"],
                quiz_id=new_quiz.id
            )
            db.add(new_question)

        db.commit()
        db.refresh(new_quiz)

        return {
            "id": new_quiz.id,
            "title": new_quiz.title,
            "total_questions": new_quiz.total_questions,
            "questions": [
                {
                    "id": question.id,
                    "question_text": question.question_text,
                    "option_a": question.option_a,
                    "option_b": question.option_b,
                    "option_c": question.option_c,
                    "option_d": question.option_d
                }
                for question in new_quiz.questions
            ]
        }

    except Exception as error:
        db.rollback()
        print("QUIZ GENERATION API ERROR:", repr(error))

        raise HTTPException(
            status_code=502,
            detail="Unable to generate quiz. Please try again."
        )

    
# =========================
# QUIZ SUBMISSION API
# =========================

@app.post(
    "/api/quizzes/{quiz_id}/submit",
    response_model=QuizSubmitResponse
)
def submit_quiz(
    quiz_id: int,
    request: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Find the quiz belonging to the current user
    quiz = db.query(Quiz).filter(
        Quiz.id == quiz_id,
        Quiz.user_id == current_user.id
    ).first()

    if not quiz:
        raise HTTPException(
            status_code=404,
            detail="Quiz not found."
        )

    questions = db.query(QuizQuestion).filter(
        QuizQuestion.quiz_id == quiz_id
    ).all()

    if not questions:
        raise HTTPException(
            status_code=400,
            detail="This quiz has no questions."
        )

    question_ids = {question.id for question in questions}

    # Validate submitted question IDs and answers
    for question_id, answer in request.answers.items():
        if question_id not in question_ids:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid question ID: {question_id}"
            )

        if answer.upper() not in ["A", "B", "C", "D"]:
            raise HTTPException(
                status_code=400,
                detail="Answers must be A, B, C or D."
            )

    correct_count = 0
    results = []

    for question in questions:
        selected_answer = request.answers.get(question.id)

        if selected_answer is not None:
            selected_answer = selected_answer.upper()

        correct_answer = question.correct_answer.upper()
        is_correct = selected_answer == correct_answer

        if is_correct:
            correct_count += 1

        results.append({
            "question_id": question.id,
            "selected_answer": selected_answer,
            "correct_answer": correct_answer,
            "is_correct": is_correct,
            "explanation": question.explanation
        })

    total_questions = len(questions)

    # Each correct answer carries one mark
    score = correct_count

    try:
        new_attempt = QuizAttempt(
            score=score,
            correct_answers=correct_count,
            total_questions=total_questions,
            user_id=current_user.id,
            quiz_id=quiz_id
        )

        db.add(new_attempt)
        db.commit()
        db.refresh(new_attempt)

        return {
            "attempt_id": new_attempt.id,
            "score": score,
            "correct_answers": correct_count,
            "total_questions": total_questions,
            "results": results
        }

    except Exception as error:
        db.rollback()
        print("QUIZ SUBMISSION API ERROR:", repr(error))

        raise HTTPException(
            status_code=500,
            detail="Unable to submit quiz. Please try again."
        )

