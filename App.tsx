import { jsPDF } from 'jspdf'
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './App.css'
 
gsap.registerPlugin(ScrollTrigger)
 
const CANVAS_W = 700
const CANVAS_H = 550
const PARTICLE_COUNT = 2400
 
const scenes = [
  {
    number: '01',
    eyebrow: 'YOUR PERSONAL COMPANION',
    title: 'Meet a smarter way to learn.',
    description:
      'Explore unfamiliar ideas, ask questions, and get help when a subject feels difficult.',
  },
  {
    number: '02',
    eyebrow: 'INTELLIGENCE WITH PURPOSE',
    title: 'Turn questions into understanding.',
    description:
      'Break complex concepts into simpler explanations, useful summaries, and meaningful practice.',
  },
  {
    number: '03',
    eyebrow: 'YOUR WORLD OF KNOWLEDGE',
    title: 'Make learning a habit.',
    description:
      'Bring notes, study materials, revision sessions, and your study schedule together.',
  },
]
 
type Point = {
  x: number
  y: number
  size: number
  seed: number
}
 
function createShape(
  draw: (ctx: CanvasRenderingContext2D) => void,
): Point[] {
  const canvas = document.createElement('canvas')
  canvas.width = CANVAS_W
  canvas.height = CANVAS_H
 
  const ctx = canvas.getContext('2d')
  if (!ctx) return []
 
  ctx.strokeStyle = '#ffffff'
  ctx.fillStyle = '#ffffff'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
 
  draw(ctx)
 
  const pixels = ctx.getImageData(
    0,
    0,
    CANVAS_W,
    CANVAS_H,
  ).data
 
  const candidates: Point[] = []
 
  for (let y = 12; y < CANVAS_H - 12; y += 2) {
    for (let x = 12; x < CANVAS_W - 12; x += 2) {
      const alpha = pixels[(y * CANVAS_W + x) * 4 + 3]
 
      if (alpha > 20) {
        candidates.push({
          x,
          y,
          size: 0.5 + Math.random() * 1.2,
          seed: Math.random() * Math.PI * 2,
        })
      }
    }
  }
 
  if (candidates.length === 0) return []
 
  return Array.from({ length: PARTICLE_COUNT }, () => {
    const point = candidates[
      Math.floor(Math.random() * candidates.length)
    ]
 
    return { ...point }
  })
}
 
function drawRobot(ctx: CanvasRenderingContext2D) {
  // Head
  ctx.beginPath()
  ctx.moveTo(260, 115)
  ctx.quadraticCurveTo(260, 90, 290, 90)
  ctx.lineTo(410, 90)
  ctx.quadraticCurveTo(440, 90, 440, 120)
  ctx.lineTo(440, 310)
  ctx.quadraticCurveTo(440, 340, 410, 340)
  ctx.lineTo(290, 340)
  ctx.quadraticCurveTo(260, 340, 260, 310)
  ctx.closePath()
  ctx.stroke()
 
  // Ears
  ctx.strokeRect(225, 170, 35, 95)
  ctx.strokeRect(440, 170, 35, 95)
 
  // Eyes
  ctx.beginPath()
  ctx.roundRect(285, 160, 48, 42, 8)
  ctx.roundRect(367, 160, 48, 42, 8)
  ctx.stroke()
 
  // Mouth and sensor
  ctx.beginPath()
  ctx.arc(350, 125, 8, 0, Math.PI * 2)
  ctx.moveTo(315, 260)
  ctx.quadraticCurveTo(350, 280, 385, 260)
  ctx.stroke()
 
  // Neck and shoulders
  ctx.beginPath()
  ctx.moveTo(315, 340)
  ctx.lineTo(315, 380)
  ctx.moveTo(385, 340)
  ctx.lineTo(385, 380)
  ctx.moveTo(315, 380)
  ctx.quadraticCurveTo(245, 390, 220, 440)
  ctx.quadraticCurveTo(350, 490, 480, 440)
  ctx.quadraticCurveTo(455, 390, 385, 380)
  ctx.stroke()
}
 
function drawBrain(ctx: CanvasRenderingContext2D) {
  // Outer brain silhouette
  ctx.beginPath()
  ctx.moveTo(350, 145)
  ctx.bezierCurveTo(325, 105, 280, 115, 260, 150)
  ctx.bezierCurveTo(220, 140, 195, 180, 215, 215)
  ctx.bezierCurveTo(185, 245, 205, 285, 240, 295)
  ctx.bezierCurveTo(235, 330, 275, 360, 305, 340)
  ctx.bezierCurveTo(325, 370, 345, 350, 350, 335)
  ctx.bezierCurveTo(355, 350, 375, 370, 395, 340)
  ctx.bezierCurveTo(425, 360, 465, 330, 460, 295)
  ctx.bezierCurveTo(495, 285, 515, 245, 485, 215)
  ctx.bezierCurveTo(505, 180, 480, 140, 440, 150)
  ctx.bezierCurveTo(420, 115, 375, 105, 350, 145)
  ctx.stroke()
 
  // Left folds
  ctx.beginPath()
  ctx.moveTo(350, 150)
  ctx.bezierCurveTo(320, 175, 345, 195, 315, 215)
  ctx.bezierCurveTo(285, 230, 300, 255, 270, 265)
  ctx.bezierCurveTo(245, 275, 260, 305, 290, 315)
  ctx.moveTo(300, 145)
  ctx.bezierCurveTo(280, 170, 310, 180, 285, 205)
  ctx.bezierCurveTo(255, 225, 275, 240, 245, 250)
  ctx.moveTo(315, 255)
  ctx.bezierCurveTo(330, 280, 300, 295, 315, 320)
  ctx.stroke()
 
  // Right folds
  ctx.beginPath()
  ctx.moveTo(350, 150)
  ctx.bezierCurveTo(380, 175, 355, 195, 385, 215)
  ctx.bezierCurveTo(415, 230, 400, 255, 430, 265)
  ctx.bezierCurveTo(455, 275, 440, 305, 410, 315)
  ctx.moveTo(400, 145)
  ctx.bezierCurveTo(420, 170, 390, 180, 415, 205)
  ctx.bezierCurveTo(445, 225, 425, 240, 455, 250)
  ctx.moveTo(385, 255)
  ctx.bezierCurveTo(370, 280, 400, 295, 385, 320)
  ctx.stroke()
 
  // Central divide
  ctx.beginPath()
  ctx.moveTo(350, 150)
  ctx.bezierCurveTo(342, 205, 358, 255, 350, 335)
  ctx.stroke()
}
 
function drawBook(ctx: CanvasRenderingContext2D) {
  // Open book outline
  ctx.beginPath()
  ctx.moveTo(350, 190)
  ctx.bezierCurveTo(300, 160, 250, 160, 195, 180)
  ctx.lineTo(195, 365)
  ctx.bezierCurveTo(260, 345, 310, 355, 350, 390)
  ctx.bezierCurveTo(390, 355, 440, 345, 505, 365)
  ctx.lineTo(505, 180)
  ctx.bezierCurveTo(450, 160, 400, 160, 350, 190)
  ctx.stroke()
 
  // Pages
  ctx.beginPath()
  ctx.moveTo(350, 190)
  ctx.lineTo(350, 390)
 
  for (const y of [220, 250, 280, 310]) {
    ctx.moveTo(220, y)
    ctx.quadraticCurveTo(270, y - 15, 315, y + 5)
 
    ctx.moveTo(385, y + 5)
    ctx.quadraticCurveTo(430, y - 15, 480, y)
  }
 
  ctx.moveTo(195, 365)
  ctx.quadraticCurveTo(260, 385, 350, 410)
  ctx.quadraticCurveTo(440, 385, 505, 365)
  ctx.stroke()
}
 
function ParticleStory() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<HTMLElement>(null)
  const progressRef = useRef(0)
  const [activeScene, setActiveScene] = useState(0)
 
  useLayoutEffect(() => {
    const canvas = canvasRef.current
    const stage = stageRef.current
    const ctx = canvas?.getContext('2d')
 
    if (!canvas || !stage || !ctx) return
 
    const shapes = [
      createShape(drawRobot),
      createShape(drawBrain),
      createShape(drawBook),
    ]
 
    if (shapes.some((shape) => shape.length === 0)) return
 
    let width = 0
    let height = 0
    let dpr = 1
    let raf = 0
    let time = 0
 
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
 
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
 
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
 
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
 
    resize()
    window.addEventListener('resize', resize)
 
    const trigger = ScrollTrigger.create({
      trigger: stage,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1,
      onUpdate: (self) => {
        progressRef.current = self.progress
 
        const next = Math.min(
          2,
          Math.floor(self.progress * 3),
        )
 
        setActiveScene((previous) =>
          previous === next ? previous : next,
        )
      },
    })
 
    const render = () => {
      time += 0.012
 
      ctx.clearRect(0, 0, width, height)
 
      const progress = progressRef.current * 2
      const fromIndex = Math.min(1, Math.floor(progress))
      const toIndex = fromIndex + 1
      const blend = progress >= 2 ? 1 : progress - fromIndex
      const eased = blend * blend * (3 - 2 * blend)
 
      const scale = Math.min(
        width / CANVAS_W,
        height / CANVAS_H,
      ) * 0.92
 
      const offsetX = (width - CANVAS_W * scale) / 2
      const offsetY = (height - CANVAS_H * scale) / 2
 
      ctx.save()
      ctx.translate(offsetX, offsetY)
      ctx.scale(scale, scale)
 
      const glow = ctx.createRadialGradient(
        CANVAS_W / 2,
        CANVAS_H / 2,
        15,
        CANVAS_W / 2,
        CANVAS_H / 2,
        270,
      )
 
      glow.addColorStop(0, 'rgba(197, 179, 232, 0.10)')
      glow.addColorStop(1, 'rgba(17, 17, 15, 0)')
 
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
 
      const fromShape = shapes[fromIndex]
      const toShape = shapes[toIndex]
 
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const a = fromShape[i]
        const b = toShape[i]
 
        const x = a.x + (b.x - a.x) * eased
        const y = a.y + (b.y - a.y) * eased
 
        const driftX = Math.sin(time + a.seed) * 1.4
        const driftY = Math.cos(time * 0.8 + a.seed) * 1.8
        const shimmer =
          0.5 + (Math.sin(time * 2 + a.seed) + 1) * 0.22
 
        ctx.fillStyle =
          i % 7 === 0
            ? `rgba(197, 179, 232, ${shimmer})`
            : `rgba(238, 224, 187, ${shimmer})`
 
        ctx.beginPath()
        ctx.arc(
          x + driftX,
          y + driftY,
          a.size * (0.75 + shimmer * 0.5),
          0,
          Math.PI * 2,
        )
        ctx.fill()
      }
 
      ctx.restore()
      raf = requestAnimationFrame(render)
    }
 
    render()
 
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      trigger.kill()
    }
  }, [])
 
  const scene = scenes[activeScene]
 
  return (
    <section
      className="particle-story"
      ref={stageRef}
      id="experience"
    >
      <div className="particle-sticky">
        <div className="particle-heading">
          <span className="eyebrow">
            <span className="eyebrow-line" />
            THE LEARNING EXPERIENCE
          </span>
 
          <span className="particle-counter">
            {scene.number} / 03
          </span>
        </div>
 
        <div className="particle-canvas-wrap">
          <canvas
            ref={canvasRef}
            className="particle-canvas"
            aria-label="Particles transforming from a robot to a brain and an open book as you scroll"
            role="img"
          />
        </div>
 
        <div className="particle-caption" aria-live="polite">
          <span className="scene-eyebrow">{scene.eyebrow}</span>
          <h2>{scene.title}</h2>
          <p>{scene.description}</p>
 
          <div className="particle-progress">
            <span
              style={{
                width: `${((activeScene + 1) / 3) * 100}%`,
              }}
            />
          </div>
        </div>
 
        <span className="particle-scroll-hint">
          SCROLL TO TRANSFORM ↓
        </span>
      </div>
    </section>
  )
}
 
 function AuthModal({
  mode,
  setMode,
  onClose,
  onContinue,
  authError,
  authMessage,
  authLoading,
}: {
  mode: 'login' | 'signup'
  setMode: (mode: 'login' | 'signup') => void
  onClose: () => void
  onContinue: (data: {
    full_name: string
    email: string
    password: string
  }) => Promise<void>
  authError: string
  authMessage: string
  authLoading: boolean
}) {

  const [showPassword, setShowPassword] = useState(false)
  const [forgotPassword, setForgotPassword] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)
  const [resetMessage, setResetMessage] = useState('')
  const [resetError, setResetError] = useState('')
 
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
 
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])
 
  return (
    <div
      className="auth-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        <button
          className="auth-close"
          type="button"
          onClick={onClose}
          aria-label="Close authentication dialog"
        >
          ×
        </button>

      
{forgotPassword ? (
  <>
    <p className="auth-eyebrow">ACCOUNT RECOVERY</p>

    <h2 id="auth-title">Forgot your password?</h2>

    <p className="auth-description">
      Enter your registered email address to receive a secure reset link.
    </p>

    {resetMessage && (
      <p role="status" style={{ color: '#a9e6bd' }}>
        {resetMessage}
      </p>
    )}

    {resetError && (
      <p role="alert" style={{ color: '#ff7777' }}>
        {resetError}
      </p>
    )}

    <form
      className="auth-form"
      onSubmit={async (event) => {
        event.preventDefault()

        const formData = new FormData(event.currentTarget)
        const email = String(formData.get('resetEmail') ?? '').trim()

        setResetLoading(true)
        setResetError('')
        setResetMessage('')

        try {
          const response = await fetch(
            'http://127.0.0.1:8000/api/auth/forgot-password',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ email }),
            }
          )

          const result = await response.json()

          if (!response.ok) {
            throw new Error(
              typeof result.detail === 'string'
                ? result.detail
                : 'Unable to process your request. Please try again.'
            )
          }

          setResetMessage(
            'If an account exists with this email, password reset instructions will be sent. Please check your inbox and spam folder.'
          )
        } catch (error) {
          setResetError(
            error instanceof Error
              ? error.message
              : 'Something went wrong. Please try again.'
          )
        } finally {
          setResetLoading(false)
        }
      }}
    >
      <label>
        Email address
        <input
          type="email"
          name="resetEmail"
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
      </label>

      <button
        className="auth-submit"
        type="submit"
        disabled={resetLoading}
      >
        {resetLoading ? 'Sending...' : 'Send Reset Link'}
        <span>↗</span>
      </button>
    </form>

    <button
      type="button"
      className="auth-switch"
      onClick={() => {
        setForgotPassword(false)
        setResetError('')
        setResetMessage('')
      }}
    >
      ← Back to Login
    </button>
  </>
) : (
 
  <>
 
        <div className="auth-brand-mark" aria-hidden="true">s.</div>
        <p className="auth-eyebrow">YOUR PERSONAL STUDY SPACE</p>
 
        <h2 id="auth-title">
          {mode === 'login' ? 'Welcome back.' : 'Start learning smarter.'}
        </h2>
 
        <p className="auth-description">
          {mode === 'login'
            ? 'Pick up where your learning journey left off.'
            : 'Create your account and build your learning routine.'}
        </p>

        {authError && (
  <p role="alert" style={{ color: '#ff7777' }}>
    {authError}
  </p>
)}

{authMessage && (
  <p role="status" style={{ color: '#a9e6bd' }}>
    {authMessage}
  </p>
)}
 
 <form
  className="auth-form"
  onSubmit={(event) => {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)

    void onContinue({
      full_name: String(formData.get('name') ?? ''),
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
    })
  }}
>
        
          {mode === 'signup' && (
            <label>
              Full name
              <input
                type="text"
                name="name"
                placeholder="Enter your name"
                autoComplete="name"
                required
              />
            </label>
          )}
 
          <label>
            Email address
            <input
              type="email"
              name="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>
 
          <label>
            Password
            <div className="auth-password">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="At least 8 characters"
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
                minLength={8}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>

          {mode === 'login' && (
  <div className="forgot-password-row">
    <button
      type="button"
      onClick={() => setForgotPassword(true)}
    >
      Forgot Password?
    </button>
  </div>
)}
 
         <button
  className="auth-submit"
  type="submit"
  disabled={authLoading}
>
  {authLoading
    ? 'Please wait...'
    : mode === 'login'
      ? 'Login to your workspace'
      : 'Create my account'}
  <span aria-hidden="true">↗</span>
</button>
  
 
        
 
        </form>
 
        <button
          type="button"
          className="google-signin-button"
          onClick={() => alert('Google sign-in will be enabled soon!')}
        >
          <span className="google-logo" aria-hidden="true">
            G
          </span>
          Continue with Google
        </button>
 
 
 
        <p className="auth-switch">
          {mode === 'login'
            ? "Don't have an account?"
            : 'Already have an account?'}{' '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login')
              setShowPassword(false)
            }}
          >
            {mode === 'login' ? 'Sign up' : 'Login'}
          </button>
        </p>
 
     <p className="auth-privacy">Your learning journey starts here.</p>

      </>
      )}
      </section>  
    </div>
  )
}
 


function ResetPasswordPage() {
  const token = new URLSearchParams(window.location.search).get('token')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleReset = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setMessage('')

    if (!token) {
      setError('Invalid reset link. Please request a new password reset email.')
      return
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(
        'http://127.0.0.1:8000/api/auth/reset-password',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            token,
            new_password: password,
          }),
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof result.detail === 'string'
            ? result.detail
            : 'Password reset failed. Please request a new link.'
        )
      }

      setMessage('Your password has been reset successfully! You can now log in.')
      setPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-overlay">
      <section className="auth-modal" role="main">
        <div className="auth-brand-mark">s.</div>

        <p className="auth-eyebrow">ACCOUNT RECOVERY</p>

        <h2>Set a new password.</h2>

        <p className="auth-description">
          Create a new password to get back to your StudySpace account.
        </p>

        {error && (
          <p role="alert" style={{ color: '#ff7777' }}>
            {error}
          </p>
        )}

        {message && (
          <p role="status" style={{ color: '#a9e6bd' }}>
            {message}
          </p>
        )}

        {!message && (
          <form className="auth-form" onSubmit={handleReset}>
            <label>
              New password
              <div className="auth-password">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter new password"
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <label>
              Confirm new password
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm your new password"
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
              />
            </label>

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Resetting...' : 'Reset Password'}
              <span>↗</span>
            </button>
          </form>
        )}

        {message && (
          <button
            className="auth-submit"
            type="button"
            onClick={() => {
              window.location.href = '/'
            }}
          >
            Back to StudySpace <span>↗</span>
          </button>
        )}
      </section>
    </div>
  )
}


function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)

  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/')

  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }

  return outputArray
}

type NotificationPreferences = {
  studyReminders: boolean
  deadlineAlerts: boolean
  dailyProgressUpdates: boolean
}


 
function StudyDashboard({
  user,
  onLogout,
  onUserUpdated,
}: {
  user: {
    id: number
    full_name: string
    email: string
  } | null
  onLogout: () => void
  onUserUpdated: (updatedUser: {
    id: number
    full_name: string
    email: string
  }) => void
}) {
  const [semester, setSemester] = useState('Semester 5')
  const [activePage, setActivePage] = useState('Overview')
  const [profileName, setProfileName] = useState(user?.full_name ?? '')
const [profileEmail, setProfileEmail] = useState(user?.email ?? '')
const [profileSaving, setProfileSaving] = useState(false)
const [profileStatus, setProfileStatus] = useState('')
const [profileError, setProfileError] = useState('')

const [notificationStatus, setNotificationStatus] = useState('')
const [notificationLoading, setNotificationLoading] = useState(false)
const [preferencesLoaded, setPreferencesLoaded] = useState(false)

const [notificationPreferences, setNotificationPreferences] =
  useState<NotificationPreferences>(() => {
    const saved = localStorage.getItem('studyspace_notification_preferences')

    return saved
      ? (JSON.parse(saved) as NotificationPreferences)
      : {
          studyReminders: true,
          deadlineAlerts: true,
          dailyProgressUpdates: false,
        }
  })


useEffect(() => {
  const loadNotificationPreferences = async () => {
    const token = sessionStorage.getItem('studyspace_token')

    if (!token) {
      setPreferencesLoaded(true)
      return
    }

    try {
      const response = await fetch(
        'http://127.0.0.1:8000/api/notifications/preferences',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (!response.ok) {
        throw new Error('Failed to load notification preferences')
      }

      const data = await response.json()

      setNotificationPreferences({
        studyReminders: data.studyReminders,
        deadlineAlerts: data.deadlineAlerts,
        dailyProgressUpdates: data.dailyProgressUpdates,
      })

    } catch (error) {
      console.error('Notification preference loading error:', error)
    } finally {
      setPreferencesLoaded(true)
    }
  }

  loadNotificationPreferences()
}, [])

useEffect(() => {
  if (!preferencesLoaded) return

  localStorage.setItem(
    'studyspace_notification_preferences',
    JSON.stringify(notificationPreferences)
  )

  const token = sessionStorage.getItem('studyspace_token')
  if (!token) return

  const saveNotificationPreferences = async () => {
    try {
      const response = await fetch(
        'http://127.0.0.1:8000/api/notifications/preferences',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(notificationPreferences),
        }
      )

      if (!response.ok) {
        console.error('Failed to save notification preferences')
      }
    } catch (error) {
      console.error('Notification preference saving error:', error)
    }
  }

  saveNotificationPreferences()
}, [notificationPreferences, preferencesLoaded])


const enablePushNotifications = async () => {
  setNotificationLoading(true)
  setNotificationStatus('')

  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      throw new Error('Push notifications are not supported by this browser.')
    }

    if (!('Notification' in window)) {
      throw new Error('Browser notifications are not supported.')
    }

    const token = sessionStorage.getItem('studyspace_token')

    if (!token) {
      throw new Error('Please log in to enable notifications.')
    }

    const permission = await Notification.requestPermission()

    if (permission !== 'granted') {
      throw new Error('Notification permission was not granted.')
    }

    // Register the service worker
    const registration = await navigator.serviceWorker.register(
      '/service-worker.js'
    )

    await navigator.serviceWorker.ready

    // Get the VAPID public key from the backend
    const keyResponse = await fetch(
      'http://127.0.0.1:8000/api/notifications/vapid-public-key'
    )

    if (!keyResponse.ok) {
      throw new Error('Unable to retrieve the notification public key.')
    }

    const keyData = await keyResponse.json()

    if (!keyData.publicKey) {
      throw new Error('The VAPID public key is missing.')
    }

    // Reuse an existing subscription, or create a new one
    let subscription = await registration.pushManager.getSubscription()

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          keyData.publicKey
        ) as BufferSource,
      })
    }

    // Save the subscription against the logged-in user
    const saveResponse = await fetch(
      'http://127.0.0.1:8000/api/notifications/subscribe',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(subscription),
      }
    )

    const saveData = await saveResponse.json()

    if (!saveResponse.ok) {
      throw new Error(
        saveData.detail || 'Unable to save notification subscription.'
      )
    }

    setNotificationStatus('Notifications enabled successfully!')

  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Unable to enable notifications.'

    setNotificationStatus(message)
  } finally {
    setNotificationLoading(false)
  }
}


  const [tutorSubject, setTutorSubject] = useState('General')
const [tutorQuestion, setTutorQuestion] = useState('')
const [activeConversationId, setActiveConversationId] = useState<number | null>(null)
const [conversationHistory, setConversationHistory] = useState<
  {
    id: number
    title: string
    subject: string
    created_at: string
    updated_at: string
  }[]
>([])

const [historyLoading, setHistoryLoading] = useState(false)
const [conversationSearch, setConversationSearch] = useState('')
const [conversationSubjectFilter, setConversationSubjectFilter] = useState('All')
const filteredConversationHistory = conversationHistory.filter((conversation) =>
  conversation.title.toLowerCase().includes(conversationSearch.trim().toLowerCase()) && (
    conversationSubjectFilter === 'All' || conversation.subject === conversationSubjectFilter
  )
)

useEffect(() => {
  const fetchConversationHistory = async () => {
    const token = sessionStorage.getItem('studyspace_token')

    if (!token) return

    setHistoryLoading(true)

    try {
      const response = await fetch(
        'http://127.0.0.1:8000/api/ai/conversations',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (!response.ok) {
        throw new Error('Failed to load conversation history.')
      }

      const conversations = await response.json()
      setConversationHistory(conversations)

    } catch (error) {
      console.error('Conversation history error:', error)
    } finally {
      setHistoryLoading(false)
    }
  }

  fetchConversationHistory()
}, [])

const [tutorMessages, setTutorMessages] = useState<
  { role: 'user' | 'assistant'; content: string }[]
>([])

const [tutorLoading, setTutorLoading] = useState(false)
const [tutorError, setTutorError] = useState('')
const [copiedMessageIndex, setCopiedMessageIndex] = useState<number | null>(null)

const handleCopyAnswer = async (content: string, index: number) => {
  try {
    await navigator.clipboard.writeText(content)
    setCopiedMessageIndex(index)

    setTimeout(() => {
      setCopiedMessageIndex(null)
    }, 2000)
  } catch {
    setTutorError('Unable to copy the answer. Please try again.')
  }
}

const handleTutorSubmit = async (
  e: React.FormEvent<HTMLFormElement>
) => {
  e.preventDefault()

  const question = tutorQuestion.trim()
  if (!question || tutorLoading) return

  const token = sessionStorage.getItem('studyspace_token')

  if (!token) {
    setTutorError('Please log in again to use the AI Tutor.')
    return
  }

  setTutorLoading(true)
  setTutorError('')

  setTutorMessages((prev) => [
    ...prev,
    { role: 'user', content: question },
  ])

  try {
    const response = await fetch(
      'http://127.0.0.1:8000/api/ai/tutor',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          question,
          subject: tutorSubject,
          conversation_id: activeConversationId,
        }),
      }
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(
        result.detail || 'Failed to get an AI response.'
      )
    }

    if (result.conversation_id) {
      setActiveConversationId(result.conversation_id)
    }

    setTutorMessages((prev) => [
      ...prev,
      { role: 'assistant', content: result.answer },
    ])

    setTutorQuestion('')

    // Refresh conversation history after a successful response.
    const historyResponse = await fetch(
      'http://127.0.0.1:8000/api/ai/conversations',
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )

    if (historyResponse.ok) {
      const conversations = await historyResponse.json()
      setConversationHistory(conversations)
    }
  } catch (error) {
    setTutorError(
      error instanceof Error
        ? error.message
        : 'Something went wrong. Please try again.'
    )
  } finally {
    setTutorLoading(false)
  }
}

const [practiceSubject, setPracticeSubject] = useState('Database Management Systems')
const [practiceTopic, setPracticeTopic] = useState('')
const [practiceDifficulty, setPracticeDifficulty] = useState('Medium')
const [practiceCount, setPracticeCount] = useState('10')
const [practiceLoading, setPracticeLoading] = useState(false)
const [practiceError, setPracticeError] = useState('')
const handleGenerateQuiz = async () => {
  setPracticeLoading(true)
  setPracticeError('')
  setGeneratedQuiz(null)

  try {
    const token = sessionStorage.getItem('studyspace_token')

    if (!token) {
      throw new Error('Please log in again to generate a quiz.')
    }

    const response = await fetch('http://127.0.0.1:8000/api/quizzes/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        subject: practiceSubject,
        topic: practiceTopic,
        difficulty: practiceDifficulty,
        question_count: Number(practiceCount),
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'Failed to generate quiz.')
    }

    setGeneratedQuiz(data)
  } catch (error) {
    setPracticeError(
      error instanceof Error ? error.message : 'Something went wrong.'
    )
  } finally {
    setPracticeLoading(false)
  }
}

const [generatedQuiz, setGeneratedQuiz] = useState<{
  id: number
  title: string
  total_questions: number
  questions: {
    id: number
    question_text: string
    option_a: string
    option_b: string
    option_c: string
    option_d: string
  }[]
} | null>(null)
const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({})
// Quiz submission states
const [quizSubmitting, setQuizSubmitting] = useState(false)
const [quizSubmitError, setQuizSubmitError] = useState('')

const [quizResult, setQuizResult] = useState<{
  attempt_id: number
  score: number
  correct_answers: number
  total_questions: number
  results: {
    question_id: number
    selected_answer: string | null
    correct_answer: string
    is_correct: boolean
    explanation: string | null
  }[]
} | null>(null)
const handleAnswerSelect = (questionId: number, answer: string) => {
  setSelectedAnswers((previous) => ({
    ...previous,
    [questionId]: answer,
  }))
}


const handleSubmitQuiz = async () => {
  if (!generatedQuiz) return

  setQuizSubmitting(true)
  setQuizSubmitError('')

  try {
    const token = sessionStorage.getItem('studyspace_token')

    if (!token) {
      throw new Error('Please log in again.')
    }

    const response = await fetch(
      `http://127.0.0.1:8000/api/quizzes/${generatedQuiz.id}/submit`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          answers: selectedAnswers,
        }),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data.detail || 'Unable to submit quiz. Please try again.'
      )
    }

    setQuizResult(data)

  } catch (error) {
    setQuizSubmitError(
      error instanceof Error
        ? error.message
        : 'Something went wrong.'
    )
  } finally {
    setQuizSubmitting(false)
  }
}

const [plannerTask, setPlannerTask] = useState('')

const PLANNER_API = 'http://127.0.0.1:8000/api/study-tasks'


const getPlannerTasks = async () => {
  const token = sessionStorage.getItem('studyspace_token')
  if (!token) throw new Error('Please log in again.')

  const response = await fetch(PLANNER_API, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to load study tasks.')
  }

  setPlannerTasks(
    data.map((task: {
      id: number
      title: string
      subject: string
      due_date: string
      duration: number
      status: string
    }) => ({
      id: task.id,
      title: task.title,
      subject: task.subject,
      date: task.due_date?.slice(0, 10) || '',
      duration: String(task.duration),
      completed: task.status === 'Completed',
    }))
  )
}



const addPlannerTask = async () => {
  const token = sessionStorage.getItem('studyspace_token')

  if (!token) {
    throw new Error('Please log in again.')
  }

  const response = await fetch(PLANNER_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: plannerTask.trim(),
      subject: plannerSubject,
      due_date: `${plannerDate}T00:00:00`,
      duration: Number(plannerDuration),
      priority: 'Medium',
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to add study task.')
  }

  setPlannerTasks((previous) => [
    ...previous,
    {
      id: data.id,
      title: data.title,
      subject: data.subject,
      date: data.due_date?.slice(0, 10) || plannerDate,
      duration: String(data.duration),
      completed: data.status === 'Completed',
    },
  ])
}

const handleTogglePlannerTask = async (task: {
  id: number
  completed: boolean
}) => {
  const token = sessionStorage.getItem('studyspace_token')
  if (!token) throw new Error('Please log in again.')

  const response = await fetch(`${PLANNER_API}/${task.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      status: task.completed ? 'Pending' : 'Completed',
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to update task.')
  }

  setPlannerTasks((previous) =>
    previous.map((item) =>
      item.id === task.id
        ? { ...item, completed: !task.completed }
        : item
    )
  )
}

const handleDeletePlannerTask = async (taskId: number) => {
  const token = sessionStorage.getItem('studyspace_token')
  if (!token) throw new Error('Please log in again.')

  const response = await fetch(`${PLANNER_API}/${taskId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const data = await response.json()
    throw new Error(data.detail || 'Unable to delete task.')
  }

  setPlannerTasks((previous) =>
    previous.filter((item) => item.id !== taskId)
  )
}

const [plannerSubject, setPlannerSubject] = useState('Database Management Systems')
const [plannerDate, setPlannerDate] = useState('')
const [plannerDuration, setPlannerDuration] = useState('60')

 
const [plannerTasks, setPlannerTasks] = useState<
  {
    id: number
    title: string
    subject: string
    date: string
    duration: string
    completed: boolean
  }[]
>([])

useEffect(() => {
  getPlannerTasks().catch((error) => {
    console.error('Planner tasks loading error:', error)
  })
}, [])
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
const [noteInstruction, setNoteInstruction] = useState('')
const [savedNotes, setSavedNotes] = useState<any[]>([])
const [noteTitle, setNoteTitle] = useState('')
const [noteContent, setNoteContent] = useState('')
const [noteSaving, setNoteSaving] = useState(false)
const [noteError, setNoteError] = useState('')
const [noteSuccess, setNoteSuccess] = useState('')
const [editingNoteId, setEditingNoteId] = useState<number | null>(null)
const [editNoteTitle, setEditNoteTitle] = useState('')
const [editNoteContent, setEditNoteContent] = useState('')
const [noteUpdating, setNoteUpdating] = useState(false)
const [noteGenerating, setNoteGenerating] = useState(false)

const handleGenerateNotes = async () => {
  setNoteError('')
  setNoteSuccess('')

  if (!selectedFile) {
    setNoteError('Please select a study material file.')
    return
  }

  const token = sessionStorage.getItem('studyspace_token')

  if (!token) {
    setNoteError('Please log in again.')
    return
  }

  setNoteGenerating(true)

  try {
    const formData = new FormData()

    formData.append('file', selectedFile)
    formData.append(
      'instruction',
      noteInstruction.trim() ||
        'Create clear and detailed study notes.'
    )

    const response = await fetch(
      'http://127.0.0.1:8000/api/notes/generate',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      }
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(
        result.detail || 'Unable to generate study notes.'
      )
    }

    setNoteTitle(result.title)
    setNoteContent(result.content)
    setNoteSuccess('AI notes generated successfully! Review them below.')
  } catch (error) {
    setNoteError(
      error instanceof Error
        ? error.message
        : 'Something went wrong. Please try again.'
    )
  } finally {
    setNoteGenerating(false)
  }
}
const [noteDeleting, setNoteDeleting] = useState<number | null>(null)
const triggerNoteDownload = (blob: Blob, fileName: string) => {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = fileName

  document.body.appendChild(link)
  link.click()
  link.remove()

  window.setTimeout(() => {
    window.URL.revokeObjectURL(url)
  }, 1000)
}


const handleDownloadNote = async (
  format: 'pdf' | 'docx' | 'txt' | 'md',
  title = noteTitle,
  content = noteContent
) => {
  if (!title.trim() || !content.trim()) {
    setNoteError('Please enter note title and content before downloading.')
    return
  }

  setNoteError('')

  const safeTitle = title
    .replace(/[<>:"/\\|?*]/g, '')
    .trim()
    .replace(/\s+/g, '_')

  try {
    if (format === 'txt') {
      const blob = new Blob(
        [`${title}\n\n${content}`],
        { type: 'text/plain;charset=utf-8' }
      )

      triggerNoteDownload(blob, `${safeTitle}.txt`)
    }

    else if (format === 'md') {
      const markdown = `# ${title}\n\n${content}`

      const blob = new Blob(
        [markdown],
        { type: 'text/markdown;charset=utf-8' }
      )

      triggerNoteDownload(blob, `${safeTitle}.md`)
    }

    else if (format === 'pdf') {
      const pdf = new jsPDF()

      pdf.setFontSize(18)
      pdf.text(title, 15, 20)

      pdf.setFontSize(11)

      const lines = pdf.splitTextToSize(content, 180)
      let yPosition = 32

      lines.forEach((line: string) => {
        if (yPosition > 280) {
          pdf.addPage()
          yPosition = 20
        }

        pdf.text(line, 15, yPosition)
        yPosition += 7
      })

      pdf.save(`${safeTitle}.pdf`)
    }

    else if (format === 'docx') {
      const paragraphs = [
        new Paragraph({
          text: title,
          heading: HeadingLevel.HEADING_1,
          spacing: { after: 300 },
        }),

        ...content.split(/\r?\n/).map((line) => {
          const trimmedLine = line.trim()

          if (trimmedLine.startsWith('### ')) {
            return new Paragraph({
              text: trimmedLine.substring(4),
              heading: HeadingLevel.HEADING_3,
            })
          }

          if (trimmedLine.startsWith('## ')) {
            return new Paragraph({
              text: trimmedLine.substring(3),
              heading: HeadingLevel.HEADING_2,
            })
          }

          if (trimmedLine.startsWith('# ')) {
            return new Paragraph({
              text: trimmedLine.substring(2),
              heading: HeadingLevel.HEADING_1,
            })
          }

          if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
            return new Paragraph({
              children: [
                new TextRun(`• ${trimmedLine.substring(2)}`),
              ],
            })
          }

          return new Paragraph({
            children: [new TextRun(line)],
          })
        }),
      ]

      const doc = new Document({
        sections: [
          {
            children: paragraphs,
          },
        ],
      })

      const blob = await Packer.toBlob(doc)

      triggerNoteDownload(blob, `${safeTitle}.docx`)
    }
  } catch (error) {
    console.error('Note download error:', error)
    setNoteError('Unable to download notes. Please try again.')
  }
}
const handleSaveNote = async () => {
  setNoteError('')
  setNoteSuccess('')

  if (!noteTitle.trim() || !noteContent.trim()) {
    setNoteError('Please enter both note title and content.')
    return
  }

  const token = sessionStorage.getItem('studyspace_token')

  if (!token) {
    setNoteError('Please log in again.')
    return
  }

  setNoteSaving(true)

  try {
    const response = await fetch('http://127.0.0.1:8000/api/notes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: noteTitle.trim(),
        content: noteContent.trim(),
        subject_id: null,
      }),
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.detail || 'Unable to save note.')
    }

    setSavedNotes((previous) => [result, ...previous])
    setNoteTitle('')
    setNoteContent('')
    setNoteSuccess('Note saved successfully!')
  } catch (error) {
    setNoteError(
      error instanceof Error ? error.message : 'Something went wrong.'
    )
  } finally {
    setNoteSaving(false)
  }
}


const handleUpdateNote = async (noteId: number) => {
  setNoteError('')
  setNoteSuccess('')

  if (!editNoteTitle.trim() || !editNoteContent.trim()) {
    setNoteError('Please enter both note title and content.')
    return
  }

  const token = sessionStorage.getItem('studyspace_token')

  if (!token) {
    setNoteError('Please log in again.')
    return
  }

  setNoteUpdating(true)

  try {
    const response = await fetch(
      `http://127.0.0.1:8000/api/notes/${noteId}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editNoteTitle.trim(),
          content: editNoteContent.trim(),
          subject_id: null,
        }),
      }
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.detail || 'Unable to update note.')
    }

    setSavedNotes((previous) =>
      previous.map((note) => note.id === noteId ? result : note)
    )

    setEditingNoteId(null)
    setEditNoteTitle('')
    setEditNoteContent('')
    setNoteSuccess('Note updated successfully!')
  } catch (error) {
    setNoteError(
      error instanceof Error ? error.message : 'Something went wrong.'
    )
  } finally {
    setNoteUpdating(false)
  }
}

const handleDeleteNote = async (noteId: number) => {
  const confirmed = window.confirm(
    'Are you sure you want to delete this note?'
  )

  if (!confirmed) return

  setNoteError('')
  setNoteSuccess('')

  const token = sessionStorage.getItem('studyspace_token')

  if (!token) {
    setNoteError('Please log in again.')
    return
  }

  setNoteDeleting(noteId)

  try {
    const response = await fetch(
      `http://127.0.0.1:8000/api/notes/${noteId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.detail || 'Unable to delete note.')
    }

    setSavedNotes((previous) =>
      previous.filter((note) => note.id !== noteId)
    )

    setNoteSuccess('Note deleted successfully!')
  } catch (error) {
    setNoteError(
      error instanceof Error ? error.message : 'Something went wrong.'
    )
  } finally {
    setNoteDeleting(null)
  }
}



useEffect(() => {
  const fetchSavedNotes = async () => {
    const token = sessionStorage.getItem('studyspace_token')

    if (!token) return

    try {
      const response = await fetch('http://127.0.0.1:8000/api/notes', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.detail || 'Unable to load saved notes.')
      }

      setSavedNotes(result)
    } catch (error) {
      setNoteError(
        error instanceof Error ? error.message : 'Unable to load notes.'
      )
    }
  }

  fetchSavedNotes()
}, [])



const [subjects, setSubjects] = useState<
  {
    id: number
    name: string
    code: string
    semester: number
    progress: number
  }[]
>([])
const [showSubjectForm, setShowSubjectForm] = useState(false)
const [newSubjectName, setNewSubjectName] = useState('')
const [newSubjectCode, setNewSubjectCode] = useState('')
const [newSubjectSemester, setNewSubjectSemester] = useState('5')
const [subjectError, setSubjectError] = useState('')
const [subjectSaving, setSubjectSaving] = useState(false)
const [editingSubjectId, setEditingSubjectId] = useState<number | null>(null)
const [editSubjectName, setEditSubjectName] = useState('')
const [editSubjectCode, setEditSubjectCode] = useState('')
const [editSubjectSemester, setEditSubjectSemester] = useState('5')

useEffect(() => {
  const fetchSubjects = async () => {
    const token = sessionStorage.getItem('studyspace_token')

    if (!token) return

    try {
      const response = await fetch(
        'http://127.0.0.1:8000/api/subjects',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (!response.ok) {
        throw new Error('Failed to load subjects.')
      }

      const result = await response.json()

      setSubjects(
        result.map((subject: {
          id: number
          subject_name: string
          subject_code: string
          semester: number
        }) => ({
          id: subject.id,
          name: subject.subject_name,
          code: subject.subject_code,
          semester: subject.semester,
          progress: 0,
        }))
      )
    } catch (error) {
      console.error('Subject loading error:', error)
    }
  }

  fetchSubjects()
}, [])

const handleAddSubject = async () => {
  const token = sessionStorage.getItem('studyspace_token')

  if (!token) {
    setSubjectError('Please log in again.')
    return
  }

  if (!newSubjectName.trim() || !newSubjectCode.trim()) {
    setSubjectError('Please enter both subject name and code.')
    return
  }

  setSubjectSaving(true)
  setSubjectError('')

  try {
    const response = await fetch(
      'http://127.0.0.1:8000/api/subjects',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subject_name: newSubjectName.trim(),
          subject_code: newSubjectCode.trim(),
          semester: Number(newSubjectSemester),
        }),
      }
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.detail || 'Unable to add subject.')
    }

    setSubjects((previous) => [
      ...previous,
      {
        id: result.id,
        name: result.subject_name,
        code: result.subject_code,
        semester: result.semester,
        progress: 0,
      },
    ])

    setNewSubjectName('')
    setNewSubjectCode('')
    setNewSubjectSemester('5')
    setShowSubjectForm(false)
  } catch (error) {
    setSubjectError(
      error instanceof Error ? error.message : 'Something went wrong.'
    )
  } finally {
    setSubjectSaving(false)
  }
}

const handleUpdateSubject = async (subjectId: number) => {
  const token = sessionStorage.getItem('studyspace_token')

  if (!token) {
    setSubjectError('Please log in again.')
    return
  }

  if (!editSubjectName.trim() || !editSubjectCode.trim()) {
    setSubjectError('Please enter both subject name and code.')
    return
  }

  setSubjectSaving(true)
  setSubjectError('')

  try {
    const response = await fetch(
      `http://127.0.0.1:8000/api/subjects/${subjectId}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subject_name: editSubjectName.trim(),
          subject_code: editSubjectCode.trim(),
          semester: Number(editSubjectSemester),
        }),
      }
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.detail || 'Unable to update subject.')
    }

    setSubjects((previous) =>
      previous.map((subject) =>
        subject.id === subjectId
          ? {
              ...subject,
              name: result.subject_name,
              code: result.subject_code,
              semester: result.semester,
            }
          : subject
      )
    )

    setEditingSubjectId(null)
    setSubjectError('')
  } catch (error) {
    setSubjectError(
      error instanceof Error ? error.message : 'Something went wrong.'
    )
  } finally {
    setSubjectSaving(false)
  }
}

const handleDeleteSubject = async (subjectId: number) => {
  const confirmed = window.confirm(
    'Are you sure you want to delete this subject?'
  )

  if (!confirmed) return

  const token = sessionStorage.getItem('studyspace_token')

  if (!token) {
    setSubjectError('Please log in again.')
    return
  }

  try {
    const response = await fetch(
      `http://127.0.0.1:8000/api/subjects/${subjectId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.detail || 'Unable to delete subject.')
    }

    setSubjects((previous) =>
      previous.filter((subject) => subject.id !== subjectId)
    )
  } catch (error) {
    setSubjectError(
      error instanceof Error ? error.message : 'Something went wrong.'
    )
  }
}

 
  const tools = [
    { icon: '✎', name: 'Smart Notes', description: 'Generate clear notes' },
    { icon: '✧', name: 'AI Tutor', description: 'Explore any concept' },
    { icon: '✓', name: 'Practice', description: 'Test what you know' },
    { icon: '▦', name: 'Study Planner', description: 'Plan your next session' },
  ]
 
  return (
    <main className="dashboard-page">
      <aside className="dashboard-sidebar">
        <a className="dashboard-brand" href="#dashboard">
          <span className="brand-mark">s.</span>
          <span>studyspace</span>
        </a>
 
        <p className="dashboard-menu-label">WORKSPACE</p>
 
        {['Overview', 'My Subjects'].map((item) => (
          <button
            key={item}
            className={`dashboard-nav-item ${
              activePage === item ? 'active' : ''
            }`}
            onClick={() => setActivePage(item)}
          >
            {item}
          </button>
        ))}
 
        <p className="dashboard-menu-label">STUDY TOOLS</p>
 
        {['Smart Notes', 'AI Tutor', 'Practice', 'Study Planner'].map(
          (item) => (
            <button
              key={item}
              className={`dashboard-nav-item ${
                activePage === item ? 'active' : ''
              }`}
              onClick={() => setActivePage(item)}
            >
              {item}
            </button>
          ),
        )}

        <button
  className={`dashboard-nav-item ${
    activePage === 'Settings' ? 'active' : ''
  }`}
  onClick={() => setActivePage('Settings')}
>
  ⚙ Settings
</button>
 
        <div className="dashboard-sidebar-bottom">
          <button className="dashboard-nav-item" onClick={onLogout}>
            Log out ↗
          </button>
        </div>
      </aside>
 
      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <span>STUDENT WORKSPACE</span>
        <span className="dashboard-profile">
  {user?.full_name ?? 'Student'}
</span>
        </header>
 
        <div className="dashboard-content">
 
          {/* OVERVIEW */}
          {activePage === 'Overview' && (
            <>
              <div className="dashboard-welcome">
                <div>
                  <p className="dashboard-eyebrow">YOUR LEARNING SPACE</p>
                  <h1>Welcome back, {user?.full_name?.split(' ')[0] ?? 'Student'}!</h1>
                  <p>Make today a meaningful step in your learning journey.</p>
                </div>
 
                <label className="semester-selector">
                  <span>Current semester</span>
                  <select
                    value={semester}
                    onChange={(event) => setSemester(event.target.value)}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((number) => (
                      <option key={number} value={`Semester ${number}`}>
                        Semester {number}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
 
              <div className="dashboard-stats">
                <article className="dashboard-stat-card">
                  <span>My subjects</span>
                  <strong>04</strong>
                  <small>Available subjects</small>
                </article>
 
                <article className="dashboard-stat-card">
                  <span>Study sessions</span>
                  <strong>12</strong>
                  <small>Sample activity</small>
                </article>
 
                <article className="dashboard-stat-card">
                  <span>Study progress</span>
                  <strong>65%</strong>
                  <small>Sample progress</small>
                </article>
              </div>
            </>
          )}
 
       {/* MY SUBJECTS */}
{(activePage === 'Overview' || activePage === 'My Subjects') && (
  <section className="dashboard-section">
    <div className="dashboard-section-heading">
      <div>
        <p className="dashboard-eyebrow">YOUR ACADEMICS</p>
        <h2>My subjects</h2>
      </div>

      <button
        type="button"
        onClick={() => {
          setShowSubjectForm(!showSubjectForm)
          setSubjectError('')
        }}
      >
        {showSubjectForm ? 'Cancel' : '+ Add Subject'}
      </button>
    </div>

    {showSubjectForm && (
      <div className="dashboard-subject-card">
        <h3>Add a new subject</h3>

        <input
          type="text"
          placeholder="Subject name"
          value={newSubjectName}
          onChange={(e) => setNewSubjectName(e.target.value)}
        />

        <input
          type="text"
          placeholder="Subject code (e.g. DBMS)"
          value={newSubjectCode}
          onChange={(e) => setNewSubjectCode(e.target.value)}
        />

        <select
          value={newSubjectSemester}
          onChange={(e) => setNewSubjectSemester(e.target.value)}
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((number) => (
            <option key={number} value={number}>
              Semester {number}
            </option>
          ))}
        </select>

        {subjectError && (
          <p role="alert" style={{ color: '#ff6b81' }}>
            {subjectError}
          </p>
        )}

        <button
          type="button"
          onClick={handleAddSubject}
          disabled={subjectSaving}
        >
          {subjectSaving ? 'Saving...' : 'Save Subject'}
        </button>
      </div>
    )}

    <div className="dashboard-subject-grid">
      {subjects.map((subject) => (
  <article
    className="dashboard-subject-card"
    key={subject.id}
  >
    {editingSubjectId === subject.id ? (
      <>
        <h3>Edit subject</h3>

        <input
          type="text"
          value={editSubjectName}
          onChange={(e) => setEditSubjectName(e.target.value)}
          placeholder="Subject name"
        />

        <input
          type="text"
          value={editSubjectCode}
          onChange={(e) => setEditSubjectCode(e.target.value)}
          placeholder="Subject code"
        />

        <select
          value={editSubjectSemester}
          onChange={(e) => setEditSubjectSemester(e.target.value)}
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((number) => (
            <option key={number} value={number}>
              Semester {number}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => handleUpdateSubject(subject.id)}
          disabled={subjectSaving}
        >
          {subjectSaving ? 'Updating...' : 'Save Changes'}
        </button>

        <button
          type="button"
          onClick={() => setEditingSubjectId(null)}
        >
          Cancel
        </button>
      </>
    ) : (
      <>
        <span className="dashboard-subject-code">
          {subject.code}
        </span>

        <h3>{subject.name}</h3>

        <small>Semester {subject.semester}</small>

        <div className="dashboard-progress-track">
          <div
            className="dashboard-progress-fill"
            style={{ width: `${subject.progress}%` }}
          />
        </div>

        <small>{subject.progress}% sample progress</small>

        <button
          type="button"
          onClick={() => {
            setEditingSubjectId(subject.id)
            setEditSubjectName(subject.name)
            setEditSubjectCode(subject.code)
            setEditSubjectSemester(String(subject.semester))
            setSubjectError('')
          }}
        >
              
          Edit Subject
        </button>

        <button
          type="button"
          onClick={() => handleDeleteSubject(subject.id)}
        >
          Delete Subject
        </button>
      </>
    )}
        </article>
      ))}
    </div>
  </section>
  )}
 
          {/* STUDY TOOLS ON OVERVIEW */}
          {activePage === 'Overview' && (
            <section className="dashboard-section">
              <p className="dashboard-eyebrow">LEARN SMARTER</p>
              <h2>Your study tools</h2>
 
              <div className="dashboard-tools-grid">
                {tools.map((tool) => (
                  <button
                    className="dashboard-tool-card"
                    key={tool.name}
                    onClick={() => setActivePage(tool.name)}
                  >
                    <span className="dashboard-tool-icon">{tool.icon}</span>
                    <strong>{tool.name}</strong>
                    <small>{tool.description}</small>
                  </button>
                ))}
              </div>
            </section>
          )}
 
         
{/* SMART NOTES */}
{activePage === 'Smart Notes' && (
  <section className="dashboard-section smart-notes-page">
    <p className="dashboard-eyebrow">YOUR AI STUDY TOOL</p>
    <h2>Smart Notes</h2>
    <p className="smart-notes-description">
      Transform your study material into clear, organized notes.
    </p>
 
    <div className="smart-notes-layout">
      <div className="smart-notes-upload">
        <span className="smart-notes-icon">✧</span>
        <h3>Upload your study material</h3>
        <p>Choose a PDF or TXT file from your device.</p>
 
        <label className="smart-notes-upload-button">
          <span>＋ Choose File</span>
          <input
        
  type="file"
  accept=".pdf,.docx,.txt,.rtf,.pptx,.xlsx,.xls,.csv,.jpg,.jpeg,.png,.webp"
  onChange={(event) => {
    setSelectedFile(event.target.files?.[0] ?? null)
    setNoteError('')
    setNoteSuccess('')
  }}
/>
        </label>
 
        <small>
  Supported: PDF, DOCX, TXT, RTF, PPTX, XLSX, XLS, CSV and Images
</small>
 
        {selectedFile && (
          <div className="smart-notes-file">
            <span>📄</span>
            <div>
              <strong>{selectedFile.name}</strong>
              <small>
                {(selectedFile.size / 1024).toFixed(1)} KB
              </small>
            </div>
            <button
              type="button"
              onClick={() => setSelectedFile(null)}
              aria-label="Remove selected file"
            >
              ×
            </button>
          </div>
        )}
      </div>

      
 
      <div className="smart-notes-options">

<label htmlFor="note-title">Note Title</label>
<input
  id="note-title"
  type="text"
  value={noteTitle}
  onChange={(event) => setNoteTitle(event.target.value)}
  placeholder="Enter your note title..."
/>

<label htmlFor="note-content">Note Content</label>
<textarea
  id="note-content"
  value={noteContent}
  onChange={(event) => setNoteContent(event.target.value)}
  placeholder="Write your study notes here..."
  rows={8}
/>

        <label htmlFor="note-instruction">
          What kind of notes do you need?
        </label>
 
        <textarea
          id="note-instruction"
          value={noteInstruction}
          onChange={(event) => setNoteInstruction(event.target.value)}
          placeholder="Example: Create detailed notes with definitions, examples and important points..."
          rows={5}
        />
 
 
 <button
  className="smart-notes-generate"
  type="button"
  onClick={handleGenerateNotes}
  disabled={!selectedFile || noteGenerating}
>
  {noteGenerating ? 'Generating Notes...' : 'Generate Notes'}
  <span>↗</span>
</button>

<button
  className="smart-notes-generate"
  type="button"
  onClick={handleSaveNote}
  disabled={noteSaving || !noteTitle.trim() || !noteContent.trim()}
>
  {noteSaving ? 'Saving Note...' : 'Save Note'}
  {noteTitle.trim() && noteContent.trim() && (
  <div className="note-download-actions">
    <button
      type="button"
      onClick={() => handleDownloadNote('pdf')}
    >
      ↓ PDF
    </button>

    <button
      type="button"
      onClick={() => handleDownloadNote('docx')}
    >
      ↓ DOCX
    </button>

    <button
      type="button"
      onClick={() => handleDownloadNote('txt')}
    >
      ↓ TXT
    </button>

    <button
      type="button"
      onClick={() => handleDownloadNote('md')}
    >
      ↓ Markdown
    </button>
  </div>
)}
  <span>↗</span>
</button>

{noteError && <p className="note-error">{noteError}</p>}
{noteSuccess && <p className="note-success">{noteSuccess}</p>}
       
 
        <small>
          Generate your notes with AI, review the content, and save it to your workspace.
        </small>
      </div>
    </div>



<div className="smart-notes-preview">
  <p className="dashboard-eyebrow">YOUR WORKSPACE</p>
  <h3>Your Saved Notes</h3>

  {noteError && <p className="note-error">{noteError}</p>}
  {noteSuccess && <p className="note-success">{noteSuccess}</p>}

  {savedNotes.length === 0 ? (
    <p>No saved notes yet. Create your first note above!</p>
  ) : (
    <div className="saved-notes-list">
      {savedNotes.map((note) => (
        <article className="saved-note-card" key={note.id}>
          {editingNoteId === note.id ? (
            <>
              <input
                type="text"
                value={editNoteTitle}
                onChange={(event) =>
                  setEditNoteTitle(event.target.value)
                }
                placeholder="Note title"
              />

              <textarea
                value={editNoteContent}
                onChange={(event) =>
                  setEditNoteContent(event.target.value)
                }
                placeholder="Note content"
                rows={6}
              />

              <button
                type="button"
                onClick={() => handleUpdateNote(note.id)}
                disabled={noteUpdating}
              >
                {noteUpdating ? 'Updating...' : 'Save Changes'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingNoteId(null)
                  setEditNoteTitle('')
                  setEditNoteContent('')
                  setNoteError('')
                }}
                disabled={noteUpdating}
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <h4>{note.title}</h4>
              <p>{note.content}</p>

              <small>
                Saved on{' '}
                {new Date(note.created_at).toLocaleDateString()}
              </small>

              <div className="note-download-actions">
  <button
    type="button"
    onClick={() =>
      handleDownloadNote('pdf', note.title, note.content)
    }
  >
    ↓ PDF
  </button>

  <button
    type="button"
    onClick={() =>
      handleDownloadNote('docx', note.title, note.content)
    }
  >
    ↓ DOCX
  </button>

  <button
    type="button"
    onClick={() =>
      handleDownloadNote('txt', note.title, note.content)
    }
  >
    ↓ TXT
  </button>

  <button
    type="button"
    onClick={() =>
      handleDownloadNote('md', note.title, note.content)
    }
  >
    ↓ Markdown
  </button>
</div>

              <button
  type="button"
  onClick={() => handleDeleteNote(note.id)}
  disabled={noteDeleting === note.id}
>
  {noteDeleting === note.id ? 'Deleting...' : 'Delete Note'}
</button>

              <button
                type="button"
                onClick={() => {
                  setEditingNoteId(note.id)
                  setEditNoteTitle(note.title)
                  setEditNoteContent(note.content)
                  setNoteError('')
                  setNoteSuccess('')
                }}
              >
                Edit Note
              </button>
            </>
          )}
        </article>
      ))}
    </div>
  )}
</div>

  </section>
)}

 
 
 
{/* AI TUTOR */}
{activePage === 'AI Tutor' && (
  <section className="dashboard-section ai-tutor-page">
    <div className="ai-tutor-heading">
      <div>
        <p className="dashboard-eyebrow">YOUR PERSONAL AI LEARNING COMPANION</p>
        <h2>AI Tutor</h2>
        <p className="ai-tutor-description">
          Ask anything. Understand everything. Learn at your own pace.
        </p>
      </div>
 
      <span className="ai-tutor-status">
        <span className="ai-status-dot" />
        AI Tutor
      </span>
    </div>
 
    <div className="ai-tutor-subject">
      <label htmlFor="tutor-subject">Choose your subject</label>
      <select
        id="tutor-subject"
        value={tutorSubject}
        onChange={(event) => setTutorSubject(event.target.value)}
      >
        <option value="General">General</option>
        <option value="Database Management Systems">Database Management Systems</option>
        <option value="Operating Systems">Operating Systems</option>
        <option value="Computer Networks">Computer Networks</option>
        <option value="Machine Learning">Machine Learning</option>
        <option value="Software Engineering">Software Engineering</option>
        <option value="Artificial Intelligence">Artificial Intelligence</option>
      </select>
    </div>
 

<div className="ai-conversation-history">
  <div className="ai-history-heading">
  <h3>Previous Conversations</h3>

  <div className="ai-history-actions">
    <span>{conversationHistory.length}</span>

    <button
      type="button"
      className="ai-new-chat-btn"
      onClick={() => {
        setActiveConversationId(null)
        setTutorMessages([])
        setTutorQuestion('')
        setTutorError('')
      }}
    >
      + New Chat
    </button>
  </div>
</div>

<input
  type="search"
  className="ai-history-search"
  value={conversationSearch}
  onChange={(event) => setConversationSearch(event.target.value)}
  placeholder="Search conversations..."
  aria-label="Search previous conversations"
/>

<select
  className="ai-history-filter"
  value={conversationSubjectFilter}
  onChange={(event) => setConversationSubjectFilter(event.target.value)}
>
  <option value="All">All Subjects</option>
  <option value="General">General</option>
  <option value="Database Management Systems">Database Management Systems</option>
  <option value="Operating Systems">Operating Systems</option>
  <option value="Computer Networks">Computer Networks</option>
  <option value="Machine Learning">Machine Learning</option>
  <option value="Software Engineering">Software Engineering</option>
  <option value="Artificial Intelligence">Artificial Intelligence</option>
</select>

  {historyLoading ? (
    <p>Loading conversations...</p>
  ) : conversationHistory.length === 0 ? (
  <p>No previous conversations yet.</p>
) : filteredConversationHistory.length === 0 ? (
  <p>No conversations match your search.</p>
) : (
  <div className="ai-history-list">
   
{filteredConversationHistory.map((conversation) => (
  <div className="ai-history-row" key={conversation.id}>
    <button
      type="button"
      className={`ai-history-item ${
        activeConversationId === conversation.id ? 'active' : ''
      }`}
      onClick={async () => {
        const token = sessionStorage.getItem('studyspace_token')
        if (!token) return

        try {
          const response = await fetch(
            `http://127.0.0.1:8000/api/ai/conversations/${conversation.id}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          )

          if (!response.ok) {
            throw new Error('Failed to load conversation.')
          }

          const result = await response.json()
          setActiveConversationId(result.id)

          setTutorMessages(
            result.messages.map(
              (message: { role: 'user' | 'assistant'; content: string }) => ({
                role: message.role,
                content: message.content,
              })
            )
          )

          setTutorError('')
        } catch (error) {
          console.error('Conversation loading error:', error)
          setTutorError('Unable to load this conversation.')
        }
      }}
    >
      <span>{conversation.title}</span>
      <span className="ai-history-subject">
  {conversation.subject || 'General'}
</span>
    </button>


<button
  type="button"
  className="ai-rename-conversation"
  aria-label={`Rename ${conversation.title}`}
  title="Rename conversation"
  onClick={async () => {
    const newTitle = window.prompt(
      'Enter a new conversation title:',
      conversation.title
    )

    if (newTitle === null) return

    const trimmedTitle = newTitle.trim()

    if (!trimmedTitle) {
      window.alert('Conversation title cannot be empty.')
      return
    }

    if (trimmedTitle.length > 100) {
      window.alert('Title must be 100 characters or fewer.')
      return
    }

    if (trimmedTitle === conversation.title) return

    const token = sessionStorage.getItem('studyspace_token')
    if (!token) return

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/ai/conversations/${conversation.id}/rename`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ title: trimmedTitle }),
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.detail || 'Failed to rename conversation.')
      }

      setConversationHistory((previous) =>
        previous.map((item) =>
          item.id === conversation.id
            ? { ...item, title: result.title }
            : item
        )
      )
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : 'Unable to rename conversation.'
      )
    }
  }}
>
  ✎
</button>

    <button
      type="button"
      className="ai-delete-conversation"
      aria-label={`Delete ${conversation.title}`}
      title="Delete conversation"
      onClick={async () => {
        if (!window.confirm(`Are you sure you want to delete "${conversation.title}"?`)) {
          return
        }

        const token = sessionStorage.getItem('studyspace_token')
        if (!token) return

        try {
          const response = await fetch(
            `http://127.0.0.1:8000/api/ai/conversations/${conversation.id}`,
            {
              method: 'DELETE',
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          )

          const result = await response.json()

          if (!response.ok) {
            throw new Error(result.detail || 'Failed to delete conversation.')
          }

          setConversationHistory((previous) =>
            previous.filter((item) => item.id !== conversation.id)
          )

          if (activeConversationId === conversation.id) {
            setActiveConversationId(null)
            setTutorMessages([])
            setTutorQuestion('')
            setTutorError('')
          }
        } catch (error) {
          console.error('Delete conversation error:', error)
          setTutorError(
            error instanceof Error
              ? error.message
              : 'Unable to delete conversation.'
          )
        }
      }}
    >
      ×
    </button>
  </div>
))}

    </div>
  )}
</div>


    <div className="ai-tutor-chat">
      <div className="ai-tutor-welcome">
        <div className="ai-tutor-avatar">✧</div>
        <p className="dashboard-eyebrow">STUDYSPACE AI TUTOR</p>
        <h3>What would you like to learn today?</h3>
        <p>
          Ask a question about your subject. I'll help you understand
          the concept step by step.
        </p>
      </div>
 
      <div className="ai-tutor-suggestions">
        <p>TRY ASKING</p>
 
        {[
          'Explain this topic in simple words',
          'Give me a real-world example',
          'Help me prepare for my exam',
        ].map((suggestion) => (
          <button
            type="button"
            key={suggestion}
            onClick={() => setTutorQuestion(suggestion)}
          >
            {suggestion}
            <span>↗</span>
          </button>
        ))}
      </div>
 
 <div className="ai-tutor-messages" aria-live="polite">
  {tutorMessages.map((message, index) => (
  <div
    key={index}
    className={`ai-tutor-message ${
      message.role === 'user' ? 'user-message' : 'assistant-message'
    }`}
  >
    <span className="ai-message-role">
      {message.role === 'user' ? 'You' : 'StudySpace AI'}
    </span>

    <p>{message.content}</p>

    {message.role === 'assistant' && (
      <button
        type="button"
        className="ai-copy-button"
        onClick={() => handleCopyAnswer(message.content, index)}
      >
        {copiedMessageIndex === index ? '✓ Copied!' : 'Copy answer'}
      </button>
    )}
  </div>
))}

  {tutorLoading && (
    <div className="ai-tutor-message assistant-message">
      <span className="ai-message-role">StudySpace AI</span>
      <p>Thinking... Please wait.</p>
    </div>
  )}

  {tutorError && (
    <p className="ai-tutor-error">{tutorError}</p>
  )}
</div>
      <form
  className="ai-tutor-input-area"
  onSubmit={handleTutorSubmit}
>
       
        <textarea
          value={tutorQuestion}
          onChange={(event) => setTutorQuestion(event.target.value)}
          placeholder={`Ask your ${tutorSubject === 'General' ? 'study' : tutorSubject} question here...`}
          rows={3}
        />
 
        <div className="ai-tutor-input-footer">
          <span>Press the button to submit your question</span>
          <button type="submit" disabled={!tutorQuestion.trim()}>
            Ask AI <span>↗</span>
          </button>
        </div>
      </form>
    </div>
 
    <div className="ai-tutor-tip">
      <span>✦</span>
      <p>
        <strong>Study tip:</strong> Ask specific questions to get
        more focused explanations.
      </p>
    </div>
  </section>
)}
 
         
{/* PRACTICE */}
{activePage === 'Practice' && (
  <section className="dashboard-section practice-page">
    <div className="practice-heading">
      <div>
        <p className="dashboard-eyebrow">TEST YOUR KNOWLEDGE</p>
        <h2>Practice & Quizzes</h2>
        <p className="practice-description">
          Strengthen your understanding with personalized practice.
        </p>
      </div>
 
      <span className="practice-heading-icon">✧</span>
    </div>
 
    <div className="practice-setup">
      <div className="practice-setup-heading">
        <span className="practice-icon">✎</span>
        <div>
          <h3>Create your practice session</h3>
          <p>Customize your quiz based on your learning needs.</p>
        </div>
      </div>
 
      <div className="practice-form-grid">
        <label className="practice-field">
          <span>Select subject</span>
          <select
            value={practiceSubject}
            onChange={(event) => setPracticeSubject(event.target.value)}
          >
            <option>Database Management Systems</option>
            <option>Operating Systems</option>
            <option>Computer Networks</option>
            <option>Machine Learning</option>
            <option>Software Engineering</option>
            <option>Artificial Intelligence</option>
          </select>
        </label>
 
        <label className="practice-field">
          <span>Topic</span>
          <input
            type="text"
            value={practiceTopic}
            onChange={(event) => setPracticeTopic(event.target.value)}
            placeholder="Example: Normalization"
          />
        </label>
 
        <label className="practice-field">
          <span>Difficulty level</span>
          <select
            value={practiceDifficulty}
            onChange={(event) => setPracticeDifficulty(event.target.value)}
          >
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
        </label>
 
        <label className="practice-field">
          <span>Number of questions</span>
          <select
            value={practiceCount}
            onChange={(event) => setPracticeCount(event.target.value)}
          >
            <option value="5">5 Questions</option>
            <option value="10">10 Questions</option>
            <option value="15">15 Questions</option>
            <option value="20">20 Questions</option>
          </select>
        </label>
      </div>
 
      <button
        type="button"
        className="practice-generate-button"
        disabled={!practiceTopic.trim() || practiceLoading}
        onClick={handleGenerateQuiz}
      >
        {practiceLoading ? 'Generating Quiz...' : 'Generate Practice Quiz'}
<span>↗</span>
      </button>

      {practiceError && (
  <p className="practice-note" style={{ color: '#ff6b81' }}>
    {practiceError}
  </p>
)}
 
      <small className="practice-note">
        Enter a topic to enable quiz generation.
      </small>
    </div>
 
    <div className="practice-info-grid">
      <article className="practice-info-card">
        <span>01</span>
        <h3>Learn by doing</h3>
        <p>Test your understanding through topic-based questions.</p>
      </article>
 
      <article className="practice-info-card">
        <span>02</span>
        <h3>Choose your level</h3>
        <p>Practice at a difficulty that matches your preparation.</p>
      </article>
 
      <article className="practice-info-card">
        <span>03</span>
        <h3>Track improvement</h3>
        <p>Review your answers and monitor your learning progress.</p>
      </article>
    </div>
 
   <div className="practice-preview">
  <p className="dashboard-eyebrow">YOUR PRACTICE SPACE</p>

  {!generatedQuiz ? (
    <>
      <h3>Your quiz will appear here</h3>
      <p>
        Choose a subject, enter a topic and configure your practice
        session to get started.
      </p>
    </>
  ) : (
    <>
      <h3>{generatedQuiz.title}</h3>

      <p>
        {generatedQuiz.total_questions} questions generated successfully.
      </p>

      <div className="practice-questions">
        {generatedQuiz.questions.map((question, index) => (
          <article className="practice-question-card" key={question.id}>
            <h4>
              Question {index + 1}
            </h4>

            <p>{question.question_text}</p>

          

<div className="practice-options">
  <button
    type="button"
    className={`practice-option ${
      selectedAnswers[question.id] === 'A' ? 'selected' : ''
    }`}
    onClick={() => {
      console.log('Selected A:', question.id)
      handleAnswerSelect(question.id, 'A')
    }}
  >
    A. {question.option_a}
  </button>

  <button
    type="button"
    className={`practice-option ${
      selectedAnswers[question.id] === 'B' ? 'selected' : ''
    }`}
    onClick={() => {
      console.log('Selected B:', question.id)
      handleAnswerSelect(question.id, 'B')
    }}
  >
    B. {question.option_b}
  </button>

  <button
    type="button"
    className={`practice-option ${
      selectedAnswers[question.id] === 'C' ? 'selected' : ''
    }`}
    onClick={() => {
      console.log('Selected C:', question.id)
      handleAnswerSelect(question.id, 'C')
    }}
  >
    C. {question.option_c}
  </button>

  <button
    type="button"
    className={`practice-option ${
      selectedAnswers[question.id] === 'D' ? 'selected' : ''
    }`}
    onClick={() => {
      console.log('Selected D:', question.id)
      handleAnswerSelect(question.id, 'D')
    }}
  >
    D. {question.option_d}
  </button>
</div>


                 </article>
        ))}
      </div>

      <div className="quiz-actions">
        {!quizResult && (
          <button
            type="button"
            onClick={handleSubmitQuiz}
            disabled={quizSubmitting}
          >
            {quizSubmitting ? 'Submitting...' : 'Submit Quiz'}
          </button>
        )}
      </div>

      {quizSubmitError && (
        <p className="practice-note" style={{ color: '#ff6b81' }}>
          {quizSubmitError}
        </p>
      )}

      {quizResult && (
        <div className="quiz-results-section">
          <h2>Quiz Results</h2>
          <h1>
            {quizResult.score} / {quizResult.total_questions}
          </h1>

          <p>
            Score: {Math.round(
              (quizResult.score / quizResult.total_questions) * 100
            )}%
          </p>

          <p>Correct Answers: {quizResult.correct_answers}</p>
          <p>
            Incorrect Answers:{' '}
            {quizResult.total_questions - quizResult.correct_answers}
          </p>

          <div className="quiz-review-list">
            <h2>Answer Review</h2>

            {quizResult.results.map((result, index) => {
              const question = generatedQuiz.questions.find(
                (q) => q.id === result.question_id
              )

              return (
                <div className="quiz-review-card" key={result.question_id}>
                  <h3>Question {index + 1}</h3>
                  <p>{question?.question_text}</p>
                  <p>
                    Your Answer: {result.selected_answer || 'Not answered'}
                  </p>
                  <p>Correct Answer: {result.correct_answer}</p>
                  <p>{result.is_correct ? 'Correct!' : 'Incorrect'}</p>
                  <p>
                    Explanation:{' '}
                    {result.explanation || 'No explanation available.'}
                  </p>
                </div>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setQuizResult(null)
              setSelectedAnswers({})
              setQuizSubmitError('')
            }}
          >
            Retry Quiz
          </button>
        </div>
      )}
    </>
  )}
</div>  
  </section>
)}
 
 
{/* STUDY PLANNER */}
{activePage === 'Study Planner' && (
  <section className="dashboard-section planner-page">
 
    {/* PAGE HEADING */}
    <div className="planner-heading">
      <div>
        <p className="dashboard-eyebrow">ORGANIZE YOUR LEARNING</p>
        <h2>Study Planner</h2>
        <p className="planner-description">
          Plan your study sessions, stay organized and reach your goals.
        </p>
      </div>
      <span className="planner-heading-icon">▦</span>
    </div>
 
    {/* PLANNER STATISTICS */}
    <div className="planner-stats">
      <article className="planner-stat-card">
        <span>Total tasks</span>
        <strong>{plannerTasks.length}</strong>
        <small>Your planned study sessions</small>
      </article>
 
      <article className="planner-stat-card">
        <span>Completed</span>
        <strong>{plannerTasks.filter((task) => task.completed).length}</strong>
        <small>Tasks finished</small>
      </article>
 
      <article className="planner-stat-card">
        <span>Pending</span>
        <strong>{plannerTasks.filter((task) => !task.completed).length}</strong>
        <small>Tasks remaining</small>
      </article>
    </div>
 
    {/* ADD STUDY TASK FORM */}
    <form
      className="planner-form"
      onSubmit={(event) => {
        event.preventDefault()
 
        if (!plannerTask.trim() || !plannerDate) return
 
      void addPlannerTask()
  .then(() => {
    setPlannerTask('')
    setPlannerDate('')
    setPlannerDuration('60')
  })
  .catch((error) => {
    console.error('Planner task creation error:', error)
    window.alert(
      error instanceof Error
        ? error.message
        : 'Unable to add study task.'
    )
  })
      }}
    >
      <div className="planner-form-heading">
        <span className="planner-form-icon">＋</span>
        <div>
          <h3>Add a study task</h3>
          <p>Create a new session for your study schedule.</p>
        </div>
      </div>
 
      <div className="planner-fields">
 
        {/* TASK NAME */}
        <label className="planner-field planner-field-full">
          <span>Task name</span>
          <input
            type="text"
            value={plannerTask}
            onChange={(event) => setPlannerTask(event.target.value)}
            placeholder="Example: Revise DBMS Normalization"
            required
          />
        </label>
 
        {/* SUBJECT */}
        <label className="planner-field">
          <span>Subject</span>
          <select
            value={plannerSubject}
            onChange={(event) => setPlannerSubject(event.target.value)}
          >
            <option>Database Management Systems</option>
            <option>Operating Systems</option>
            <option>Computer Networks</option>
            <option>Machine Learning</option>
            <option>Software Engineering</option>
            <option>Artificial Intelligence</option>
          </select>
        </label>
 
        {/* STUDY DATE */}
        <label className="planner-field">
          <span>Study date</span>
          <input
            type="date"
            value={plannerDate}
            onChange={(event) => setPlannerDate(event.target.value)}
            required
          />
        </label>
 
        {/* DURATION */}
        <label className="planner-field">
          <span>Study duration</span>
          <select
            value={plannerDuration}
            onChange={(event) => setPlannerDuration(event.target.value)}
          >
            <option value="30">30 minutes</option>
            <option value="45">45 minutes</option>
            <option value="60">1 hour</option>
            <option value="90">1 hour 30 minutes</option>
            <option value="120">2 hours</option>
          </select>
        </label>
 
      </div>
 
      <button className="planner-add-button" type="submit">
        Add to Study Plan <span>＋</span>
      </button>
    </form>
 
    {/* STUDY TASK LIST */}
    <div className="planner-task-section">
 
      <div className="planner-task-heading">
        <div>
          <p className="dashboard-eyebrow">YOUR SCHEDULE</p>
          <h3>Study tasks</h3>
        </div>
        <span>{plannerTasks.length} tasks</span>
      </div>
 
      {plannerTasks.length === 0 ? (
        <div className="planner-empty">
          <span>▦</span>
          <h3>Your study schedule is empty</h3>
          <p>
            Add your first study task above to start organizing
            your learning routine.
          </p>
        </div>
      ) : (
        <div className="planner-task-list">
          {[...plannerTasks]
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((task) => (
              <article
                className={`planner-task-card ${
                  task.completed ? 'completed' : ''
                }`}
                key={task.id}
              >
                {/* COMPLETE TASK */}
                <label className="planner-task-check">
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => {
  handleTogglePlannerTask(task).catch((error) => {
    alert(error.message || 'Unable to update task.')
  })
}}
                  />
                  <span className="planner-custom-check" />
                </label>
 
                {/* TASK DETAILS */}
                <div className="planner-task-details">
                  <h4>{task.title}</h4>
                  <p>{task.subject}</p>
 
                  <div className="planner-task-meta">
                    <span>▦ {task.date}</span>
                    <span>◷ {task.duration} min</span>
                  </div>
                </div>
 
                {/* TASK STATUS */}
                <span
                  className={`planner-task-status ${
                    task.completed ? 'done' : ''
                  }`}
                >
                  {task.completed ? 'Completed' : 'Pending'}
                </span>
 
                {/* DELETE TASK */}
                <button
                  type="button"
                  className="planner-delete-button"
                  aria-label={`Delete ${task.title}`}
                 onClick={() => {
  handleDeletePlannerTask(task.id).catch((error) => {
    alert(error.message || 'Unable to delete task.')
  })
}}
                >
                  ×
                </button>
              </article>
            ))}
        </div>
      )}
    </div>
 
  </section>
)}
 
{/* SETTINGS PAGE */}
{activePage === 'Settings' && (
  <section className="dashboard-section settings-page">

    {/* SETTINGS HEADER */}
    <div className="settings-heading">
      <div>
        <p className="dashboard-eyebrow">PERSONALIZE YOUR EXPERIENCE</p>
        <h2>Settings</h2>
        <p>Manage your account and customize your StudySpace experience.</p>
      </div>
      <span className="settings-heading-icon">⚙</span>
    </div>

    <form
  className="settings-form"
  onSubmit={async (event) => {
    event.preventDefault()

    setProfileSaving(true)
    setProfileError('')
    setProfileStatus('')

    try {
      const token = sessionStorage.getItem('studyspace_token')

      if (!token) {
        throw new Error('Please log in again to update your profile.')
      }

      const response = await fetch('http://127.0.0.1:8000/api/auth/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          full_name: profileName.trim(),
          email: profileEmail.trim(),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to update your profile.')
      }

      onUserUpdated(data)
      setProfileStatus('Profile updated successfully!')
    } catch (error) {
      setProfileError(
        error instanceof Error
          ? error.message
          : 'Something went wrong while updating your profile.'
      )
    } finally {
      setProfileSaving(false)
    }
  }}
>

      {/* ACCOUNT SETTINGS */}
      <div className="settings-card">
        <div className="settings-card-heading">
          <span className="settings-icon">♙</span>
          <div>
            <h3>Account Settings</h3>
            <p>Manage your personal information.</p>
          </div>
        </div>

        <div className="settings-fields">
          <label className="settings-field">
  <span>Full Name</span>
  <input
    type="text"
    value={profileName}
    onChange={(event) => setProfileName(event.target.value)}
    placeholder="Enter your name"
    minLength={2}
    maxLength={100}
    required
  />
</label>

          <label className="settings-field">
  <span>Email Address</span>
  <input
    type="email"
    value={profileEmail}
    onChange={(event) => setProfileEmail(event.target.value)}
    placeholder="Enter your email"
    required
  />
</label>

          <label className="settings-field">
            <span>College / University</span>
            <input type="text" placeholder="Enter your institution" />
          </label>

          <label className="settings-field">
            <span>Course / Branch</span>
            <input type="text" placeholder="Example: B.Tech CSE AIML" />
          </label>
        </div>
      </div>

      {/* ACADEMIC SETTINGS */}
      <div className="settings-card">
        <div className="settings-card-heading">
          <span className="settings-icon">⌘</span>
          <div>
            <h3>Academic Settings</h3>
            <p>Customize your academic details.</p>
          </div>
        </div>

        <div className="settings-fields">
          <label className="settings-field">
            <span>Current Semester</span>
            <select
              value={semester}
              onChange={(event) => setSemester(event.target.value)}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((number) => (
                <option key={number} value={`Semester ${number}`}>
                  Semester {number}
                </option>
              ))}
            </select>
          </label>

          <label className="settings-field">
            <span>Academic Year</span>
            <select defaultValue="2026-2027">
              <option>2025-2026</option>
              <option>2026-2027</option>
              <option>2027-2028</option>
            </select>
          </label>
        </div>
      </div>

      {/* STUDY PREFERENCES */}
      <div className="settings-card">
        <div className="settings-card-heading">
          <span className="settings-icon">◷</span>
          <div>
            <h3>Study Preferences</h3>
            <p>Set your daily learning goals.</p>
          </div>
        </div>

        <div className="settings-fields">
          <label className="settings-field">
            <span>Daily Study Goal</span>
            <select defaultValue="3">
              <option value="1">1 Hour</option>
              <option value="2">2 Hours</option>
              <option value="3">3 Hours</option>
              <option value="4">4 Hours</option>
              <option value="5">5 Hours</option>
              <option value="6">6 Hours</option>
            </select>
          </label>

          <label className="settings-field">
            <span>Preferred Study Session</span>
            <select defaultValue="Evening">
              <option>Morning</option>
              <option>Afternoon</option>
              <option>Evening</option>
              <option>Night</option>
            </select>
          </label>
        </div>
      </div>

      {/* AI PREFERENCES */}
      <div className="settings-card">
        <div className="settings-card-heading">
          <span className="settings-icon">✧</span>
          <div>
            <h3>AI Preferences</h3>
            <p>Customize how StudySpace AI helps you learn.</p>
          </div>
        </div>

        <div className="settings-fields">
          <label className="settings-field">
            <span>Explanation Level</span>
            <select defaultValue="Detailed">
              <option>Simple</option>
              <option>Moderate</option>
              <option>Detailed</option>
            </select>
          </label>

          <label className="settings-field">
            <span>Response Style</span>
            <select defaultValue="Step-by-step">
              <option>Short and concise</option>
              <option>Step-by-step</option>
              <option>Detailed with examples</option>
            </select>
          </label>
        </div>
      </div>

      

{/* NOTIFICATIONS */}
<div className="settings-card">
  <div className="settings-card-heading">
    <span className="settings-icon">♧</span>
    <div>
      <h3>Notifications</h3>
      <p>Control your study reminders and alerts.</p>
    </div>
  </div>

  <div className="settings-toggle-list">
    <label className="settings-toggle">
      <span>
        <strong>Study Reminders</strong>
        <small>Receive reminders for your planned sessions.</small>
      </span>
      <input
        type="checkbox"
        checked={notificationPreferences.studyReminders}
        onChange={(e) =>
          setNotificationPreferences((prev) => ({
            ...prev,
            studyReminders: e.target.checked,
          }))
        }
      />
    </label>

    <label className="settings-toggle">
      <span>
        <strong>Deadline Alerts</strong>
        <small>Get notified about upcoming deadlines.</small>
      </span>
      <input
        type="checkbox"
        checked={notificationPreferences.deadlineAlerts}
        onChange={(e) =>
          setNotificationPreferences((prev) => ({
            ...prev,
            deadlineAlerts: e.target.checked,
          }))
        }
      />
    </label>

    <label className="settings-toggle">
      <span>
        <strong>Daily Progress Updates</strong>
        <small>Stay informed about your learning progress.</small>
      </span>
      <input
        type="checkbox"
        checked={notificationPreferences.dailyProgressUpdates}
        onChange={(e) =>
          setNotificationPreferences((prev) => ({
            ...prev,
            dailyProgressUpdates: e.target.checked,
          }))
        }
      />
    </label>
  </div>
</div>




<button
  type="button"
  className="settings-save-button"
  onClick={enablePushNotifications}
  disabled={notificationLoading}
>
  {notificationLoading
    ? 'Enabling Notifications...'
    : 'Enable Browser Notifications'}
</button>

{notificationStatus && (
  <p role="status">
    {notificationStatus}
  </p>
)}


      {/* APPEARANCE */}
      <div className="settings-card">
        <div className="settings-card-heading">
          <span className="settings-icon">◐</span>
          <div>
            <h3>Appearance</h3>
            <p>Choose your preferred interface theme.</p>
          </div>
        </div>

        <label className="settings-field">
          <span>Theme Preference</span>
          <select defaultValue="Dark">
            <option>Dark</option>
            <option>Light</option>
            <option>System Default</option>
          </select>
        </label>
      </div>

      {/* PRIVACY & SECURITY */}
      <div className="settings-card">
        <div className="settings-card-heading">
          <span className="settings-icon">♧</span>
          <div>
            <h3>Privacy & Security</h3>
            <p>Manage your account security.</p>
          </div>
        </div>

        <div className="settings-security-info">
          <div>
            <strong>Password & Security</strong>
            <small>Password management will be enabled after authentication integration.</small>
          </div>
          <span className="settings-coming-soon">Coming soon</span>
        </div>
      </div>

      {/* SAVE BUTTON */}
      <div className="settings-save-area">
  <p>
    Your profile details are saved to your StudySpace account.
    Other settings will be connected in upcoming steps.
  </p>

  {profileError && (
    <p role="alert" className="settings-error-message">
      {profileError}
    </p>
  )}

  {profileStatus && (
    <p role="status" className="settings-success-message">
      {profileStatus}
    </p>
  )}

  <button
    type="submit"
    className="settings-save-button"
    disabled={profileSaving}
  >
    {profileSaving ? 'Saving...' : 'Save Changes'} <span>↗</span>
  </button>
</div>

    </form>
  </section>
)}

        </div>
      </section>
    </main>
  )
}


 
 
 
 
function App() {
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [showDashboard, setShowDashboard] = useState(false)
  const [currentUser, setCurrentUser] = useState<{
  id: number
  full_name: string
  email: string
} | null>(null)
  const [authError, setAuthError] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  // Magnetic cursor effect lives here so no separate magnetic.ts file is needed.
  useLayoutEffect(() => {
    const interactiveElements = document.querySelectorAll<HTMLElement>(
      'button, a, [role="button"], input[type="button"], input[type="submit"]',
    )
    const cleanups: Array<() => void> = []
 
    // Magnetic motion is only useful on devices with a real hover cursor.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      interactiveElements.forEach((element) => {
        if (element.dataset.magnetic === 'off') return
 
        const originalTranslate = element.style.translate
        const originalTranslateTransition = element.style.transition
        element.style.transition = `${originalTranslateTransition ? `${originalTranslateTransition}, ` : ''}translate 180ms cubic-bezier(0.2, 0.8, 0.2, 1)`
        element.style.willChange = 'translate'
 
        const onMove = (event: MouseEvent) => {
          const rect = element.getBoundingClientRect()
          const centerX = rect.left + rect.width / 2
          const centerY = rect.top + rect.height / 2
          const x = (event.clientX - centerX) * 0.16
          const y = (event.clientY - centerY) * 0.16
          // CSS individual translate composes with the existing hover transform.
          element.style.translate = `${x}px ${y}px`
        }
 
        const onLeave = () => {
          element.style.translate = '0px 0px'
        }
 
        element.addEventListener('mousemove', onMove)
        element.addEventListener('mouseleave', onLeave)
        cleanups.push(() => {
          element.removeEventListener('mousemove', onMove)
          element.removeEventListener('mouseleave', onLeave)
          element.style.translate = originalTranslate
          element.style.transition = originalTranslateTransition
          element.style.willChange = ''
        })
      })
    }
 
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [])
 
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      // Hero entrance animation
      const heroTimeline = gsap.timeline({
        defaults: { ease: 'power3.out' },
      })
 
      heroTimeline
        .from('.hero-content .eyebrow', {
          y: 18,
          opacity: 0,
          duration: 0.6,
        })
        .from(
          '.hero h1',
          {
            y: 35,
            opacity: 0,
            duration: 0.9,
          },
          '-=0.3',
        )
        .from(
          '.hero-content > p',
          {
            y: 20,
            opacity: 0,
            duration: 0.7,
          },
          '-=0.45',
        )
        .from(
          '.hero-content .primary-button',
          {
            y: 15,
            opacity: 0,
            duration: 0.6,
          },
          '-=0.35',
        )
        .from(
          '.hero-orbit',
          {
            scale: 0.85,
            opacity: 0,
            duration: 1,
          },
          '-=0.7',
        )
 
      // Feature section heading
      gsap.from('.features > .eyebrow', {
        y: 20,
        opacity: 0,
        duration: 0.7,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.features',
          start: 'top 80%',
          once: true,
        },
      })
 
      gsap.from('.features > h2', {
        y: 30,
        opacity: 0,
        duration: 0.85,
        delay: 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.features',
          start: 'top 80%',
          once: true,
        },
      })
 
      // Feature cards appear in sequence
      gsap.from('.feature-card', {
        y: 35,
        opacity: 0,
        duration: 0.75,
        stagger: 0.14,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.feature-grid',
          start: 'top 82%',
          once: true,
        },
      })
 
      // Footer entrance
      gsap.from('.footer > *', {
        y: 15,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.footer',
          start: 'top 95%',
          once: true,
        },
      })
    })
 
    return () => ctx.revert()
  }, [])
if (window.location.pathname === '/reset-password') {
  return <ResetPasswordPage />
}
return showDashboard ? (
  <StudyDashboard
  user={currentUser}
  onUserUpdated={setCurrentUser}
  onLogout={() => {
    setShowDashboard(false)
    setCurrentUser(null)
    sessionStorage.removeItem('studyspace_token')
  }}
/>
) : (
  <main>
<header className="site-header">
  <a className="brand" href="#home" aria-label="Studyspace home">
    <span className="brand-mark">s.</span>
    <span>studyspace</span>
  </a>
 
  <nav className="navigation" aria-label="Main navigation">
    <a href="#home">Home</a>
    <a href="#features">Features</a>
    <a href="#about">About</a>
  </nav>
 
  <div className="header-actions">
    <a
      className="login-link"
      href="#login"
      onClick={(event) => {
        event.preventDefault()
        setAuthMode('login')
        setAuthOpen(true)
      }}
    >
      Login
    </a>
 
    <a
      className="header-button"
      href="#login"
      onClick={(event) => {
        event.preventDefault()
        setAuthMode('signup')
        setAuthOpen(true)
      }}
    >
      Get Started <span aria-hidden="true">↗</span>
    </a>
  </div>
 
 
      </header>
 
      <section className="hero" id="home">
        <div className="hero-content">
          <span className="eyebrow">
            <span className="eyebrow-line" />
            A DIFFERENT WAY TO STUDY
          </span>
 
          <h1>
            Learning,
            <br />
            <em>reimagined.</em>
          </h1>
 
          <p>
            Understand difficult topics, create better notes, and
            organize your studies in a space designed around your
            curiosity.
          </p>
 
          <a className="primary-button" href="#experience">
            Experience the journey ↓
          </a>
        </div>
      
<div className="hero-orbit">
  <div className="robot-aura" />
 
  {/* Rotating orbital rings */}
  <div className="robot-ring robot-ring-one" />
  <div className="robot-ring robot-ring-two" />
  <div className="robot-ring robot-ring-three" />
 
  {/* Robot built entirely with HTML and CSS */}
  <div className="study-robot" aria-label="Animated AI study robot">
    <div className="robot-antenna">
      <span />
    </div>
 
    <div className="robot-head">
      <div className="robot-ear robot-ear-left" />
      <div className="robot-ear robot-ear-right" />
 
      <div className="robot-face">
        <span className="robot-eye robot-eye-left" />
        <span className="robot-eye robot-eye-right" />
        <span className="robot-mouth" />
      </div>
    </div>
 
    <div className="robot-neck" />
 
    <div className="robot-body">
      <span className="robot-body-light" />
      <span className="robot-body-dot" />
    </div>
 
    <div className="robot-shadow" />
  </div>
 
  {/* Floating interactive study cards */}
  <button
    className="orbit-card notes-card"
    onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
  >
    <span className="orbit-card-icon">♧</span>
    <span className="orbit-card-copy">
      <strong>Smart Notes</strong>
      <small>Generate clear notes</small>
    </span>
    <span className="orbit-card-arrow">↗</span>
  </button>
 
  <button
    className="orbit-card tutor-card"
    onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
  >
    <span className="orbit-card-icon">✳</span>
    <span className="orbit-card-copy">
      <strong>AI Tutor</strong>
      <small>Explore any concept</small>
    </span>
    <span className="orbit-card-arrow">↗</span>
  </button>
 
  <button
    className="orbit-card practice-card"
    onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
  >
    <span className="orbit-card-icon">✓</span>
    <span className="orbit-card-copy">
      <strong>Practice</strong>
      <small>Test what you know</small>
    </span>
    <span className="orbit-card-arrow">↗</span>
  </button>
 
  <button
    className="orbit-card planner-card"
    onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
  >
    <span className="orbit-card-icon">▦</span>
    <span className="orbit-card-copy">
      <strong>Study Planner</strong>
      <small>Plan your next session</small>
    </span>
    <span className="orbit-card-arrow">↗</span>
  </button>
 
  {/* Decorative orbit particles */}
  <span className="orbit-star star-one">✦</span>
  <span className="orbit-star star-two">✧</span>
  <span className="orbit-star star-three">✦</span>
</div>
 
 
        <div className="scroll-hint">SCROLL TO BEGIN ↓</div>
      </section>
 
      <ParticleStory />
 
      <section className="features" id="features">
        <span className="eyebrow">
          <span className="eyebrow-line" />
          YOUR STUDY TOOLKIT
        </span>
 
        <h2>
          Everything in
          <br />
          its <em>right place.</em>
        </h2>
 
        <div className="feature-grid">
          {[
            [
              '01',
              'AI-powered notes',
              'Turn lengthy material into clear, structured notes.',
            ],
            [
              '02',
              'A smarter study plan',
              'Organize subjects, set priorities, and plan sessions.',
            ],
            [
              '03',
              'Practice and revise',
              'Prepare with topic-based questions and quizzes.',
            ],
            [
              '04',
              'Track your progress',
              'Build consistent habits and monitor your progress.',
            ],
          ].map(([number, title, description]) => (
            <article className="feature-card" key={number}>
              <span className="feature-icon">{number}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>
 
      <footer className="footer" id="about">
        <a className="brand" href="#home">
          <span className="brand-mark">s.</span>
          <span>studyspace</span>
        </a>
 
        <span>Made for curious minds.</span>
 
        <a href="#home">Back to top ↑</a>
      </footer>
 
{authOpen && (
  <AuthModal
    mode={authMode}
    setMode={(mode) => {
      setAuthMode(mode)
      setAuthError('')
      setAuthMessage('')
    }}
    onClose={() => {
      setAuthOpen(false)
      setAuthError('')
      setAuthMessage('')
    }}
    authError={authError}
    authMessage={authMessage}
    authLoading={authLoading}
    onContinue={async (data) => {
      setAuthError('')
      setAuthMessage('')
if (authMode === 'login') {
  setAuthLoading(true)

  try {
    const response = await fetch(
      'http://127.0.0.1:8000/api/auth/login',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
        }),
      }
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(
        typeof result.detail === 'string'
          ? result.detail
          : 'Login failed. Please check your credentials.'
      )
    }

    const profileResponse = await fetch(
      'http://127.0.0.1:8000/api/auth/me',
      {
        headers: {
          Authorization: `Bearer ${result.access_token}`,
        },
      }
    )

    const profile = await profileResponse.json()

    if (!profileResponse.ok) {
      throw new Error('Unable to retrieve your student profile.')
    }

    sessionStorage.setItem('studyspace_token', result.access_token)
    setCurrentUser(profile)
  

    setAuthOpen(false)
    setAuthError('')
    setAuthMessage('')
    setShowDashboard(true)

  } catch (error) {
    setAuthError(
      error instanceof Error
        ? error.message
        : 'Something went wrong. Please try again.'
    )
  } finally {
    setAuthLoading(false)
  }

  return
}

      setAuthLoading(true)

      try {
        const response = await fetch(
          'http://127.0.0.1:8000/api/auth/register',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
          }
        )

        const result = await response.json()

        if (!response.ok) {
          throw new Error(
            typeof result.detail === 'string'
              ? result.detail
              : 'Registration failed. Please try again.'
          )
        }

        setAuthMode('login')
        setAuthMessage(
          'Account created successfully! You can now log in.'
        )
      } catch (error) {
        setAuthError(
          error instanceof Error
            ? error.message
            : 'Something went wrong. Please try again.'
        )
      } finally {
        setAuthLoading(false)
      }
    }}
  />
)}
    </main>
  )
}
 
export default App
