import { useEffect, useState } from 'react'

const API_URL = 'http://localhost:5000'

function AdminDeliveryPincodes({ setActiveTab }) {
  const [pincodes, setPincodes] = useState([])
  const [pincode, setPincode] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingPincode, setEditingPincode] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function getAuthHeaders() {
    const token = localStorage.getItem('token')

    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }
  }

  async function loadPincodes() {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(
        `${API_URL}/api/admin/delivery-pincodes`,
        {
          headers: getAuthHeaders(),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Could not load PIN codes.'
        )
      }

      setPincodes(
        Array.isArray(data)
          ? data
          : data.pincodes || []
      )
    } catch (err) {
      console.error('Load PIN codes error:', err)
      setError(
        err.message || 'Could not load PIN codes.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPincodes()
  }, [])

  async function handleAddPincode(event) {
    event.preventDefault()

    const cleanPincode = pincode.trim()

    if (!/^\d{6}$/.test(cleanPincode)) {
      setError('Please enter a valid 6-digit PIN code.')
      setMessage('')
      return
    }

    try {
      setSaving(true)
      setError('')
      setMessage('')

      const response = await fetch(
        `${API_URL}/api/admin/delivery-pincodes`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            pincode: cleanPincode,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Could not add PIN code.'
        )
      }

      setPincode('')
      setMessage('PIN code added successfully.')

      await loadPincodes()
    } catch (err) {
      console.error('Add PIN code error:', err)
      setError(
        err.message || 'Could not add PIN code.'
      )
    } finally {
      setSaving(false)
    }
  }

  function startEdit(item) {
    setEditingId(item.pincodeId)
    setEditingPincode(item.pincode)
    setError('')
    setMessage('')
  }

  function cancelEdit() {
    setEditingId(null)
    setEditingPincode('')
  }

  async function handleUpdatePincode(item) {
    const cleanPincode = editingPincode.trim()

    if (!/^\d{6}$/.test(cleanPincode)) {
      setError('Please enter a valid 6-digit PIN code.')
      setMessage('')
      return
    }

    try {
      setSaving(true)
      setError('')
      setMessage('')

      const response = await fetch(
        `${API_URL}/api/admin/delivery-pincodes/${item.pincodeId}`,
        {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            pincode: cleanPincode,
            isActive: item.isActive,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Could not update PIN code.'
        )
      }

      setEditingId(null)
      setEditingPincode('')
      setMessage('PIN code updated successfully.')

      await loadPincodes()
    } catch (err) {
      console.error('Update PIN code error:', err)
      setError(
        err.message || 'Could not update PIN code.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatus(item) {
    try {
      setSaving(true)
      setError('')
      setMessage('')

      const response = await fetch(
        `${API_URL}/api/admin/delivery-pincodes/${item.pincodeId}`,
        {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            pincode: item.pincode,
            isActive: !item.isActive,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Could not update PIN status.'
        )
      }

      setMessage(
        item.isActive
          ? 'PIN code disabled.'
          : 'PIN code enabled.'
      )

      await loadPincodes()
    } catch (err) {
      console.error('Toggle PIN status error:', err)
      setError(
        err.message || 'Could not update PIN status.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDeletePincode(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this PIN code?'
    )

    if (!confirmed) {
      return
    }

    try {
      setSaving(true)
      setError('')
      setMessage('')

      const response = await fetch(
        `${API_URL}/api/admin/delivery-pincodes/${id}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Could not delete PIN code.'
        )
      }

      setMessage('PIN code deleted successfully.')

      await loadPincodes()
    } catch (err) {
      console.error('Delete PIN code error:', err)
      setError(
        err.message || 'Could not delete PIN code.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f3ea] p-4 sm:p-6">
      <div className="mx-auto max-w-3xl">

        {/* Header */}
        <div className="mb-6 rounded-2xl bg-white p-5 shadow-md sm:p-6">

          <div className="flex items-center justify-between gap-3">

            <div>
              <h1 className="text-2xl font-bold text-[#31551e]">
                Manage Delivery PIN Codes
              </h1>

              <p className="mt-1 text-sm text-gray-600">
                Manage the PIN codes where Fresh From Farmer delivers.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('Admin')}
              className="rounded-lg bg-gray-100 px-4 py-2 font-semibold text-gray-700"
            >
              ← Back
            </button>

          </div>

        </div>

        {/* Add PIN */}
        <div className="mb-6 rounded-2xl bg-white p-5 shadow-md sm:p-6">

          <h2 className="mb-4 text-xl font-bold text-[#31551e]">
            Add Delivery PIN Code
          </h2>

          <form
            onSubmit={handleAddPincode}
            className="flex flex-col gap-3 sm:flex-row"
          >

            <input
              type="text"
              inputMode="numeric"
              maxLength="6"
              value={pincode}
              onChange={(event) => {
                const value = event.target.value
                  .replace(/\D/g, '')
                  .slice(0, 6)

                setPincode(value)
                setError('')
              }}
              placeholder="Enter 6-digit PIN code"
              className="flex-1 rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#4f772d]"
            />

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#4f772d] px-6 py-3 font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Add PIN'}
            </button>

          </form>

        </div>

        {/* Messages */}
        {message && (
          <div className="mb-4 rounded-lg bg-green-100 px-4 py-3 text-sm font-medium text-green-800">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-lg bg-red-100 px-4 py-3 text-sm font-medium text-red-800">
            {error}
          </div>
        )}

        {/* PIN List */}
        <div className="rounded-2xl bg-white p-5 shadow-md sm:p-6">

          <div className="mb-4 flex items-center justify-between">

            <h2 className="text-xl font-bold text-[#31551e]">
              Delivery PIN Codes
            </h2>

            <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-semibold text-gray-700">
              {pincodes.length} PINs
            </span>

          </div>

          {loading ? (
            <p className="py-6 text-center text-gray-500">
              Loading PIN codes...
            </p>
          ) : pincodes.length === 0 ? (
            <p className="py-6 text-center text-gray-500">
              No delivery PIN codes found.
            </p>
          ) : (
            <div className="space-y-3">

              {pincodes.map((item) => (
                <div
                  key={item.pincodeId}
                  className="rounded-xl border border-gray-200 p-4"
                >

                  {editingId === item.pincodeId ? (

                    <div className="flex flex-col gap-3 sm:flex-row">

                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength="6"
                        value={editingPincode}
                        onChange={(event) => {
                          const value = event.target.value
                            .replace(/\D/g, '')
                            .slice(0, 6)

                          setEditingPincode(value)
                          setError('')
                        }}
                        className="flex-1 rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-[#4f772d]"
                      />

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          handleUpdatePincode(item)
                        }
                        className="rounded-lg bg-[#4f772d] px-4 py-2 font-semibold text-white disabled:opacity-50"
                      >
                        Save
                      </button>

                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="rounded-lg bg-gray-100 px-4 py-2 font-semibold text-gray-700"
                      >
                        Cancel
                      </button>

                    </div>

                  ) : (

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                      <div>

                        <p className="text-lg font-bold text-gray-800">
                          {item.pincode}
                        </p>

                        <span
                          className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                            item.isActive
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {item.isActive
                            ? 'Active'
                            : 'Inactive'}
                        </span>

                      </div>

                      <div className="flex flex-wrap gap-2">

                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="rounded-lg bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            handleToggleStatus(item)
                          }
                          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                            item.isActive
                              ? 'bg-yellow-100 text-yellow-700'
                              : 'bg-green-100 text-green-700'
                          } disabled:opacity-50`}
                        >
                          {item.isActive
                            ? 'Disable'
                            : 'Enable'}
                        </button>

                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            handleDeletePincode(
                              item.pincodeId
                            )
                          }
                          className="rounded-lg bg-red-100 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"
                        >
                          Delete
                        </button>

                      </div>

                    </div>

                  )}

                </div>
              ))}

            </div>
          )}

        </div>

      </div>
    </div>
  )
}

export default AdminDeliveryPincodes