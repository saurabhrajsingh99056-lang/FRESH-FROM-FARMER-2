import { useEffect, useState } from 'react'

const API_URL = 'http://localhost:5000'

function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [updatingOrderId, setUpdatingOrderId] = useState(null)
  const [selectedStatuses, setSelectedStatuses] = useState({})

  const statusOptions = [
    'Pending',
    'Confirmed',
    'Packed',
    'Shipped',
    'Delivered',
    'Cancelled',
  ]

  useEffect(() => {
    loadOrders()
  }, [])

  function getAuthHeaders() {
    const token = localStorage.getItem('token')

    return {
      Authorization: `Bearer ${token}`,
    }
  }

  async function loadOrders() {
    setLoading(true)
    setMessage('')

    try {
      const response = await fetch(
        `${API_URL}/api/admin/orders`,
        {
          headers: {
            ...getAuthHeaders(),
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Could not load orders.'
        )
      }

      const loadedOrders = data.orders || []

      setOrders(loadedOrders)

      const initialStatuses = {}

      loadedOrders.forEach((order) => {
        initialStatuses[order.orderId] =
          order.orderStatus || 'Pending'
      })

      setSelectedStatuses(initialStatuses)
    } catch (error) {
      setMessage(
        error.message || 'Could not load customer orders.'
      )
    } finally {
      setLoading(false)
    }
  }

  function handleStatusChange(orderId, status) {
    setSelectedStatuses((previous) => ({
      ...previous,
      [orderId]: status,
    }))
  }

  async function updateOrderStatus(orderId) {
    const newStatus =
      selectedStatuses[orderId]

    if (!newStatus) {
      setMessage('Please select an order status.')
      return
    }

    const currentOrder = orders.find(
      (order) => order.orderId === orderId
    )

    if (
      currentOrder &&
      currentOrder.orderStatus === newStatus
    ) {
      setMessage(
        'Please select a different status before updating.'
      )
      return
    }

    setUpdatingOrderId(orderId)
    setMessage('')

    try {
      const token = localStorage.getItem('token')

      const response = await fetch(
        `${API_URL}/api/admin/orders/${orderId}/status`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            orderStatus: newStatus,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message ||
            'Could not update order status.'
        )
      }

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order.orderId === orderId
            ? {
                ...order,
                orderStatus: newStatus,
              }
            : order
        )
      )

      setMessage(
        `Order #${orderId} status updated to ${newStatus}.`
      )
    } catch (error) {
      setMessage(
        error.message ||
          'Could not update order status.'
      )
    } finally {
      setUpdatingOrderId(null)
    }
  }

  function formatDate(dateString) {
    if (!dateString) {
      return 'Date not available'
    }

    const date = new Date(dateString)

    if (Number.isNaN(date.getTime())) {
      return 'Date not available'
    }

    return new Intl.DateTimeFormat(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date)
  }

  function getStatusClass(status) {
    switch (status) {
      case 'Delivered':
        return 'bg-green-100 text-green-800'

      case 'Cancelled':
        return 'bg-red-100 text-red-800'

      case 'Shipped':
        return 'bg-blue-100 text-blue-800'

      case 'Packed':
        return 'bg-purple-100 text-purple-800'

      case 'Confirmed':
        return 'bg-indigo-100 text-indigo-800'

      case 'Pending':
        return 'bg-yellow-100 text-yellow-800'

      case 'Placed':
        return 'bg-yellow-100 text-yellow-800'

      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f3ea] p-4 sm:p-6">
      <div className="mx-auto max-w-5xl">

        {/* HEADER */}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#31551e]">
              Manage Orders
            </h1>

            <p className="mt-1 text-sm text-gray-600">
              View and manage customer orders.
            </p>
          </div>

          <button
            type="button"
            onClick={loadOrders}
            disabled={loading}
            className="rounded-lg bg-[#4f772d] px-4 py-2 font-bold text-white disabled:opacity-50"
          >
            {loading
              ? 'Loading...'
              : 'Refresh Orders'}
          </button>
        </div>

        {/* MESSAGE */}

        {message && (
          <div className="mb-5 rounded-xl bg-white p-4 text-center shadow">
            <p
              className={`font-semibold ${
                message.includes('updated')
                  ? 'text-green-600'
                  : 'text-red-600'
              }`}
            >
              {message}
            </p>
          </div>
        )}

        {/* LOADING */}

        {loading && (
          <div className="rounded-2xl bg-white p-8 text-center shadow">
            <p className="font-semibold text-gray-600">
              Loading customer orders...
            </p>
          </div>
        )}

        {/* EMPTY */}

        {!loading &&
          orders.length === 0 &&
          !message && (
            <div className="rounded-2xl bg-white p-8 text-center shadow">
              <div className="mb-3 text-4xl">
                📦
              </div>

              <p className="font-bold text-gray-700">
                No customer orders found.
              </p>

              <p className="mt-1 text-sm text-gray-500">
                New customer orders will appear here.
              </p>
            </div>
          )}

        {/* ORDERS */}

        {!loading && orders.length > 0 && (
          <div className="space-y-5">

            {orders.map((order) => {
              const currentStatus =
                order.orderStatus || 'Pending'

              const selectedStatus =
                selectedStatuses[order.orderId] ||
                currentStatus

              return (
                <div
                  key={order.orderId}
                  className="overflow-hidden rounded-2xl bg-white shadow-md"
                >

                  {/* ORDER HEADER */}

                  <div className="border-b bg-gray-50 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">

                      <div>
                        <p className="text-xl font-bold text-[#31551e]">
                          Order #{order.orderId}
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                          {formatDate(
                            order.orderDate
                          )}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusClass(
                          currentStatus
                        )}`}
                      >
                        {currentStatus}
                      </span>

                    </div>

                    {/* STATUS UPDATE */}

                    <div className="mt-4 rounded-xl border bg-white p-4">

                      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">

                        <div className="flex-1">
                          <label className="mb-1 block text-sm font-bold text-gray-700">
                            Update Order Status
                          </label>

                          <select
                            value={selectedStatus}
                            onChange={(event) =>
                              handleStatusChange(
                                order.orderId,
                                event.target.value
                              )
                            }
                            disabled={
                              updatingOrderId ===
                              order.orderId
                            }
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#4f772d] focus:ring-2 focus:ring-[#4f772d]/20"
                          >

                            {currentStatus ===
                              'Placed' && (
                              <option value="Placed">
                                Placed
                              </option>
                            )}

                            {statusOptions.map(
                              (status) => (
                                <option
                                  key={status}
                                  value={status}
                                >
                                  {status}
                                </option>
                              )
                            )}

                          </select>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            updateOrderStatus(
                              order.orderId
                            )
                          }
                          disabled={
                            updatingOrderId ===
                              order.orderId ||
                            selectedStatus ===
                              currentStatus
                          }
                          className="rounded-lg bg-[#4f772d] px-5 py-2 font-bold text-white transition hover:bg-[#3f6124] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {updatingOrderId ===
                          order.orderId
                            ? 'Updating...'
                            : 'Update Status'}
                        </button>

                      </div>

                    </div>

                  </div>

                  {/* CUSTOMER */}

                  <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">

                    <div className="rounded-xl border bg-white p-4">
                      <h2 className="mb-3 font-bold text-[#31551e]">
                        Customer
                      </h2>

                      <div className="space-y-1 text-sm text-gray-600">
                        <p>
                          <span className="font-semibold">
                            Name:
                          </span>{' '}
                          {order.customerName ||
                            'N/A'}
                        </p>

                        <p>
                          <span className="font-semibold">
                            Email:
                          </span>{' '}
                          {order.customerEmail ||
                            'N/A'}
                        </p>

                        <p>
                          <span className="font-semibold">
                            Phone:
                          </span>{' '}
                          {order.customerPhone ||
                            'N/A'}
                        </p>
                      </div>
                    </div>

                    {/* DELIVERY */}

                    <div className="rounded-xl border bg-white p-4">
                      <h2 className="mb-3 font-bold text-[#31551e]">
                        Delivery Address
                      </h2>

                      <p className="text-sm leading-6 text-gray-600">
                        {order.shippingAddress ||
                          'Address not available'}
                      </p>
                    </div>

                  </div>

                  {/* PRODUCTS */}

                  <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                    <div className="rounded-xl border bg-white p-4">

                      <h2 className="mb-4 font-bold text-[#31551e]">
                        Ordered Products
                      </h2>

                      <div className="space-y-3">

                        {order.items &&
                        order.items.length > 0 ? (
                          order.items.map(
                            (item) => (
                              <div
                                key={
                                  item.orderItemId
                                }
                                className="flex flex-wrap items-center gap-3 border-b pb-3 last:border-b-0 last:pb-0"
                              >

                                {item.imageUrl ? (
                                  <img
                                    src={`${API_URL}${item.imageUrl}`}
                                    alt={
                                      item.productName
                                    }
                                    className="h-14 w-14 rounded-lg object-cover"
                                  />
                                ) : (
                                  <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-gray-100 text-2xl">
                                    📦
                                  </div>
                                )}

                                <div className="min-w-0 flex-1">
                                  <p className="font-semibold text-gray-800">
                                    {
                                      item.productName
                                    }
                                  </p>

                                  <p className="text-sm text-gray-500">
                                    Quantity:{' '}
                                    {
                                      item.quantity
                                    }{' '}
                                    {item.unit}
                                  </p>

                                  <p className="text-sm text-gray-500">
                                    Price: ₹
                                    {Number(
                                      item.priceAtPurchase
                                    ).toFixed(
                                      2
                                    )}
                                  </p>
                                </div>

                                <div className="text-right">
                                  <p className="font-bold text-[#31551e]">
                                    ₹
                                    {(
                                      Number(
                                        item.priceAtPurchase
                                      ) *
                                      Number(
                                        item.quantity
                                      )
                                    ).toFixed(
                                      2
                                    )}
                                  </p>
                                </div>

                              </div>
                            )
                          )
                        ) : (
                          <p className="text-sm text-gray-500">
                            No products found for
                            this order.
                          </p>
                        )}

                      </div>
                    </div>
                  </div>

                  {/* PAYMENT + TOTAL */}

                  <div className="border-t bg-[#f7f3ea] p-4 sm:p-5">

                    <div className="flex flex-wrap items-center justify-between gap-4">

                      <div className="flex flex-wrap gap-3">

                        <div>
                          <p className="text-xs text-gray-500">
                            Payment Method
                          </p>

                          <p className="font-bold text-gray-800">
                            {order.paymentMethod ||
                              'N/A'}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Payment Status
                          </p>

                          <p className="font-bold text-gray-800">
                            {order.paymentStatus ||
                              'N/A'}
                          </p>
                        </div>

                      </div>

                      <div className="text-right">
                        <p className="text-xs text-gray-500">
                          Order Total
                        </p>

                        <p className="text-2xl font-bold text-[#31551e]">
                          ₹
                          {Number(
                            order.totalAmount ||
                              0
                          ).toFixed(2)}
                        </p>
                      </div>

                    </div>

                  </div>

                </div>
              )
            })}

          </div>
        )}

      </div>
    </div>
  )
}

export default AdminOrders