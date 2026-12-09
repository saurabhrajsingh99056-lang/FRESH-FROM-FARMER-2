import { useState } from 'react'

function Login({ onLogin, onRegister, onBack }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)

  // ==============================
  // LOGIN
  // ==============================

  async function handleSubmit(event) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)

    const loginEmail = formData.get('email')
    const password = formData.get('password')

    if (!loginEmail || !password) {
      alert('Please enter your email and password.')
      return
    }

    try {
      const response = await fetch(
        'http://localhost:5000/api/login',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: loginEmail,
            password,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        alert(data.message || 'Login failed!')
        return
      }

      localStorage.setItem('token', data.token)

      localStorage.setItem(
        'user',
        JSON.stringify(data.user)
      )

      alert(data.message || 'Login successful!')

      onLogin(data.user)
    } catch (error) {
      console.error('Login error:', error)

      alert(
        'Unable to connect to server. Please try again.'
      )
    }
  }

  // ==============================
  // SEND OTP
  // ==============================

  async function handleSendOTP(event) {
    event.preventDefault()

    if (!email.trim()) {
      alert('Please enter your registered email.')
      return
    }

    try {
      setLoading(true)

      const response = await fetch(
        'http://localhost:5000/api/forgot-password',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: email.trim(),
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        alert(data.message || 'Unable to send OTP.')
        return
      }

      alert(data.message)

      setMode('verify')
    } catch (error) {
      console.error('Send OTP error:', error)

      alert('Unable to connect to server.')
    } finally {
      setLoading(false)
    }
  }

  // ==============================
  // VERIFY OTP
  // ==============================

  async function handleVerifyOTP(event) {
    event.preventDefault()

    if (!/^\d{6}$/.test(otp)) {
      alert('Please enter a valid 6-digit OTP.')
      return
    }

    try {
      setLoading(true)

      const response = await fetch(
        'http://localhost:5000/api/verify-reset-otp',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: email.trim(),
            otp,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        alert(data.message || 'OTP verification failed.')
        return
      }

      setResetToken(data.resetToken)

      alert('OTP verified successfully!')

      setMode('reset')
    } catch (error) {
      console.error('OTP verification error:', error)

      alert('Unable to connect to server.')
    } finally {
      setLoading(false)
    }
  }

  // ==============================
  // RESET PASSWORD
  // ==============================

  async function handleResetPassword(event) {
    event.preventDefault()

    if (newPassword.length < 8) {
      alert('Password must be at least 8 characters long.')
      return
    }

    if (newPassword !== confirmPassword) {
      alert('Passwords do not match.')
      return
    }

    try {
      setLoading(true)

      const response = await fetch(
        'http://localhost:5000/api/reset-password',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            resetToken,
            newPassword,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        alert(data.message || 'Password reset failed.')
        return
      }

      alert('Password reset successfully! Please login.')

      setMode('login')
      setOtp('')
      setResetToken('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error) {
      console.error('Reset password error:', error)

      alert('Unable to connect to server.')
    } finally {
      setLoading(false)
    }
  }

  // ==============================
  // COMMON BACK TO LOGIN
  // ==============================

  function backToLogin() {
    setMode('login')
    setOtp('')
    setResetToken('')
    setNewPassword('')
    setConfirmPassword('')
  }

  // ==============================
  // UI
  // ==============================

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f7f3ea] p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg sm:p-8">

        <button
          type="button"
          onClick={mode === 'login' ? onBack : backToLogin}
          className="mb-6 text-sm font-semibold text-[#4f772d]"
        >
          ← Back
        </button>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#e8f5e9] text-4xl">
            🌾
          </div>

          <h1 className="text-2xl font-extrabold text-[#31551e]">
            {mode === 'login' && 'Welcome Back!'}

            {mode === 'forgot' && 'Forgot Password?'}

            {mode === 'verify' && 'Verify OTP'}

            {mode === 'reset' && 'Create New Password'}
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            {mode === 'login' && 'Login to Fresh From Farmer'}

            {mode === 'forgot' && 'Enter your registered Gmail address'}

            {mode === 'verify' && 'Enter the 6-digit OTP sent to your Gmail'}

            {mode === 'reset' && 'Enter your new password'}
          </p>
        </div>

        {/* LOGIN FORM */}

        {mode === 'login' && (
          <>
            <form
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              <div>
                <label className="mb-1 block text-sm font-semibold">
                  Email Address
                </label>

                <input
                  name="email"
                  type="email"
                  required
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#4f772d]"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold">
                  Password
                </label>

                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#4f772d]"
                />
              </div>

              <div className="text-right">
                <button
                  type="button"
                  onClick={() => setMode('forgot')}
                  className="text-sm font-bold text-[#4f772d] hover:underline"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-[#4f772d] py-3 font-bold text-white hover:bg-[#31551e]"
              >
                Login
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-gray-600">
              Don't have an account?{' '}

              <button
                type="button"
                onClick={onRegister}
                className="font-bold text-[#4f772d]"
              >
                Register
              </button>
            </p>
          </>
        )}

        {/* FORGOT PASSWORD FORM */}

        {mode === 'forgot' && (
          <form
            onSubmit={handleSendOTP}
            className="space-y-4"
          >
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Registered Email Address
              </label>

              <input
                type="email"
                required
                placeholder="Enter your Gmail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#4f772d]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#4f772d] py-3 font-bold text-white hover:bg-[#31551e] disabled:opacity-50"
            >
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>
          </form>
        )}

        {/* OTP VERIFICATION FORM */}

        {mode === 'verify' && (
          <form
            onSubmit={handleVerifyOTP}
            className="space-y-4"
          >
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Enter 6-Digit OTP
              </label>

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-center text-xl tracking-widest outline-none focus:border-[#4f772d]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#4f772d] py-3 font-bold text-white hover:bg-[#31551e] disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
          </form>
        )}

        {/* RESET PASSWORD FORM */}

        {mode === 'reset' && (
          <form
            onSubmit={handleResetPassword}
            className="space-y-4"
          >
            <div>
              <label className="mb-1 block text-sm font-semibold">
                New Password
              </label>

              <input
                type="password"
                required
                minLength={8}
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#4f772d]"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold">
                Confirm New Password
              </label>

              <input
                type="password"
                required
                minLength={8}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#4f772d]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#4f772d] py-3 font-bold text-white hover:bg-[#31551e] disabled:opacity-50"
            >
              {loading ? 'Updating Password...' : 'Reset Password'}
            </button>
          </form>
        )}

      </div>
    </div>
  )
}

export default Login