
function Register({ onLogin, onBack }) {
  async function handleSubmit(event) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)

    const name = formData.get('name')
    const email = formData.get('email')
    const password = formData.get('password')
    const confirmPassword = formData.get('confirmPassword')

    if (password !== confirmPassword) {
      alert('Passwords do not match!')
      return
    }

    try {
     const response = await fetch(
  'http://localhost:5000/api/register',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: name,
            email: email,
            password: password,
          }),
        }
      )

      // Read response safely
      const responseText = await response.text()

      let data = {}

      try {
        data = responseText
          ? JSON.parse(responseText)
          : {}
      } catch (parseError) {
        console.error(
          'Invalid JSON response from server:',
          responseText
        )

        alert(
          `Server returned an invalid response.\nStatus: ${response.status}`
        )

        return
      }

      if (!response.ok) {
        alert(
          data.message ||
            `Registration failed. Server status: ${response.status}`
        )

        return
      }

      alert(
        data.message ||
          'Registration successful!'
      )

      onLogin()
    } catch (error) {
      console.error(
        'Registration error:',
        error
      )

      alert(
        `Unable to connect to server.\n\nError: ${error.message}`
      )
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f7f3ea] p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg sm:p-8">

        <button
          type="button"
          onClick={onBack}
          className="mb-6 text-sm font-semibold text-[#4f772d]"
        >
          ← Back to Login
        </button>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#e8f5e9] text-4xl">
            🌾
          </div>

          <h1 className="text-2xl font-extrabold text-[#31551e]">
            Create Account
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Join Fresh From Farmer!
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >

          <div>
            <label className="mb-1 block text-sm font-semibold">
              Full Name
            </label>

            <input
              name="name"
              type="text"
              required
              placeholder="Enter your full name"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#4f772d]"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold">
              Email Address
            </label>

            <input
              name="email"
              type="email"
              required
              placeholder="Enter your email"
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
              placeholder="Create a password"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#4f772d]"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold">
              Confirm Password
            </label>

            <input
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              placeholder="Enter password again"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#4f772d]"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#4f772d] py-3 font-bold text-white hover:bg-[#31551e]"
          >
            Create Account
          </button>

        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{' '}

          <button
            type="button"
            onClick={onLogin}
            className="font-bold text-[#4f772d]"
          >
            Login
          </button>
        </p>

      </div>
    </div>
  )
}

export default Register
