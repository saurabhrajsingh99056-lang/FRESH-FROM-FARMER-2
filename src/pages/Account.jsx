
import { useEffect, useState } from 'react'

function Account({ setActiveTab, user, onLogout }) {
  const [showAddressForm, setShowAddressForm] = useState(false)

  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [pincode, setPincode] = useState('')

  const [loadingAddress, setLoadingAddress] = useState(false)
  const [savingAddress, setSavingAddress] = useState(false)

  const menuItems = [
    {
      icon: '📦',
      title: 'My Orders',
      subtitle: 'Track and view your orders',
      action: 'Orders',
    },
    {
      icon: '🛒',
      title: 'My Cart',
      subtitle: 'View items added to your cart',
      action: 'Cart',
    },
  ]

  async function loadAddress() {
    const token = localStorage.getItem('token')

    if (!token) return

    setLoadingAddress(true)

    try {
      const response = await fetch(
        'http://localhost:5000/api/user/address',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        console.error(data.message)
        return
      }

      if (data.address) {
        setAddress(data.address.address || '')
        setCity(data.address.city || '')
        setState(data.address.state || '')
        setPincode(data.address.pincode || '')
      }
    } catch (error) {
      console.error('Address fetch error:', error)
    } finally {
      setLoadingAddress(false)
    }
  }

  async function handleSaveAddress(event) {
    event.preventDefault()

    if (
      !address.trim() ||
      !city.trim() ||
      !state.trim() ||
      !pincode.trim()
    ) {
      alert('Please fill all address fields.')
      return
    }

    if (!/^\d{6}$/.test(pincode.trim())) {
      alert('Please enter a valid 6-digit PIN code.')
      return
    }

    const token = localStorage.getItem('token')

    if (!token) {
      alert('Please login first.')
      return
    }

    setSavingAddress(true)

    try {
      const response = await fetch(
        'http://localhost:5000/api/user/address',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            address: address.trim(),
            city: city.trim(),
            state: state.trim(),
            pincode: pincode.trim(),
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        alert(data.message || 'Failed to save address.')
        return
      }

      alert('Address saved successfully!')

      setShowAddressForm(false)

    } catch (error) {
      console.error('Save address error:', error)

      alert(
        'Unable to connect to server. Please try again.'
      )
    } finally {
      setSavingAddress(false)
    }
  }

  function handleLogout() {
    const confirmed = window.confirm(
      'Are you sure you want to logout?'
    )

    if (confirmed) {
      onLogout()
    }
  }

  useEffect(() => {
    loadAddress()
  }, [])

  return (
    <div className="min-h-screen bg-[#f7f3ea] px-4 pb-24 pt-5">
      <div className="mx-auto max-w-2xl">

        {/* Back Button */}
        <button
          type="button"
          onClick={() => setActiveTab('Home')}
          className="mb-5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#31551e] shadow-sm"
        >
          ← Back to Home
        </button>

        {/* Page Title */}
        <h1 className="mb-5 text-2xl font-bold text-[#31551e]">
          My Account
        </h1>

        {/* Profile Card */}
        <div className="mb-6 flex items-center gap-4 rounded-2xl bg-[#4f772d] p-5 text-white shadow-md">

          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white text-4xl">
            👤
          </div>

          <div>
            <h2 className="text-xl font-bold">
              Welcome, {user?.fullName || 'Customer'}!
            </h2>

            <p className="mt-1 text-sm text-green-50">
              {user?.email || 'Fresh From Farmer customer'}
            </p>

            <p className="mt-1 text-xs text-green-100">
              Fresh From Farmer customer
            </p>
          </div>

        </div>

        {/* Account Options */}
        <h2 className="mb-3 text-lg font-bold text-gray-800">
          Your Account
        </h2>

        <div className="space-y-3">

          {menuItems.map((item) => (
            <button
              key={item.action}
              type="button"
              onClick={() => setActiveTab(item.action)}
              className="flex w-full items-center gap-4 rounded-xl bg-white p-4 text-left shadow-sm transition hover:shadow-md"
            >

              <span className="text-3xl">
                {item.icon}
              </span>

              <span className="flex-1">

                <span className="block font-bold text-gray-800">
                  {item.title}
                </span>

                <span className="mt-1 block text-sm text-gray-500">
                  {item.subtitle}
                </span>

              </span>

              <span className="text-xl text-gray-400">
                ›
              </span>

            </button>
          ))}

        </div>

        {/* My Addresses */}
        <div className="mt-3 rounded-xl bg-white shadow-sm">

          <button
            type="button"
            onClick={() =>
              setShowAddressForm(!showAddressForm)
            }
            className="flex w-full items-center gap-4 p-4 text-left"
          >

            <span className="text-3xl">
              📍
            </span>

            <span className="flex-1">

              <span className="block font-bold text-gray-800">
                My Addresses
              </span>

              <span className="mt-1 block text-sm text-gray-500">
                Manage your delivery address
              </span>

            </span>

            <span className="text-xl text-gray-400">
              {showAddressForm ? '⌃' : '›'}
            </span>

          </button>

          {/* Address Form */}
          {showAddressForm && (
            <div className="border-t border-gray-100 p-4">

              {loadingAddress ? (
                <p className="py-4 text-center text-sm text-gray-500">
                  Loading your address...
                </p>
              ) : (
                <form onSubmit={handleSaveAddress}>

                  {/* Address */}
                  <div>
                    <label className="mb-1 block text-sm font-semibold text-gray-700">
                      Full Address
                    </label>

                    <textarea
                      value={address}
                      onChange={(event) =>
                        setAddress(event.target.value)
                      }
                      rows="3"
                      placeholder="House no., street, area"
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#4f772d]"
                    />
                  </div>

                  {/* City */}
                  <div className="mt-3">
                    <label className="mb-1 block text-sm font-semibold text-gray-700">
                      City
                    </label>

                    <input
                      type="text"
                      value={city}
                      onChange={(event) =>
                        setCity(event.target.value)
                      }
                      placeholder="Enter city"
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#4f772d]"
                    />
                  </div>

                  {/* State */}
                  <div className="mt-3">
                    <label className="mb-1 block text-sm font-semibold text-gray-700">
                      State
                    </label>

                    <input
                      type="text"
                      value={state}
                      onChange={(event) =>
                        setState(event.target.value)
                      }
                      placeholder="Enter state"
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#4f772d]"
                    />
                  </div>

                  {/* PIN Code */}
                  <div className="mt-3">
                    <label className="mb-1 block text-sm font-semibold text-gray-700">
                      PIN Code
                    </label>

                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength="6"
                      value={pincode}
                      onChange={(event) =>
                        setPincode(
                          event.target.value.replace(/\D/g, '')
                        )
                      }
                      placeholder="Enter 6-digit PIN code"
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#4f772d]"
                    />
                  </div>

                  {/* Save */}
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="mt-4 w-full rounded-lg bg-[#4f772d] py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingAddress
                      ? 'Saving Address...'
                      : 'Save Address'}
                  </button>

                </form>
              )}

            </div>
          )}

        </div>

        {/* Help Section */}
        <div className="mt-6 rounded-xl bg-white p-4 shadow-sm">

          <h3 className="font-bold text-gray-800">
            Need Help?
          </h3>

          <p className="mt-1 text-sm text-gray-600">
            Fresh From Farmer customer support
          </p>

        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={handleLogout}
          className="mt-6 w-full rounded-xl border border-red-200 bg-white p-4 font-bold text-red-600 shadow-sm transition hover:bg-red-50"
        >
          🚪 Logout
        </button>

        {/* Footer */}
        <p className="mt-5 text-center text-xs text-gray-500">
          Fresh From Farmer 🌾
        </p>

      </div>
    </div>
  )
}

export default Account

