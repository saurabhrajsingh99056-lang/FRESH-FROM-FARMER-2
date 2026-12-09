import { useCallback, useEffect, useState } from 'react'

const API_URL = 'http://localhost:5000'

function Orders({ setActiveTab }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const trackingSteps = [
    {
      status: 'Placed',
      title: 'Order Placed',
      icon: '🛒',
      description: 'Your order has been placed successfully.',
    },
    {
      status: 'Confirmed',
      title: 'Order Confirmed',
      icon: '✓',
      description: 'Your order has been confirmed.',
    },
    {
      status: 'Packed',
      title: 'Packed',
      icon: '📦',
      description: 'Your items have been packed.',
    },
    {
      status: 'Shipped',
      title: 'Shipped',
      icon: '🚚',
      description: 'Your order is on the way.',
    },
    {
      status: 'Delivered',
      title: 'Delivered',
      icon: '🏠',
      description: 'Your order has been delivered.',
    },
  ]

  const fetchOrders = useCallback(
    async (showLoader = false) => {
      const token = localStorage.getItem('token')

      if (!token) {
        setLoading(false)
        return
      }

      if (showLoader) {
        setLoading(true)
      } else {
        setRefreshing(true)
      }

      try {
        const response = await fetch(
          `${API_URL}/api/orders`,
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

        setOrders(data.orders || [])
      } catch (error) {
        console.error('Orders fetch error:', error)
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    []
  )

  useEffect(() => {
    fetchOrders(true)
  }, [fetchOrders])

  // Automatically refresh order status every 15 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchOrders(false)
    }, 15000)

    return () => {
      clearInterval(interval)
    }
  }, [fetchOrders])

  function formatDate(dateString) {
    if (!dateString) return 'Date not available'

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

  function getStatusIndex(status) {
    const normalizedStatus =
      status === 'Pending'
        ? 'Placed'
        : status

    return trackingSteps.findIndex(
      (step) => step.status === normalizedStatus
    )
  }

  function getCurrentStatus(order) {
    return order.orderStatus || 'Placed'
  }

  function getStepState(
    orderStatus,
    stepIndex
  ) {
    if (orderStatus === 'Cancelled') {
      return 'cancelled'
    }

    const currentIndex =
      getStatusIndex(orderStatus)

    if (currentIndex === -1) {
      return 'upcoming'
    }

    if (stepIndex < currentIndex) {
      return 'completed'
    }

    if (stepIndex === currentIndex) {
      return 'current'
    }

    return 'upcoming'
  }

  function getCurrentStatusText(status) {
    switch (status) {
      case 'Placed':
      case 'Pending':
        return 'Order Placed'

      case 'Confirmed':
        return 'Order Confirmed'

      case 'Packed':
        return 'Packed'

      case 'Shipped':
        return 'Shipped'

      case 'Delivered':
        return 'Delivered'

      case 'Cancelled':
        return 'Order Cancelled'

      default:
        return status || 'Order Placed'
    }
  }

  function getStatusBadgeClass(status) {
    switch (status) {
      case 'Delivered':
        return 'bg-green-100 text-green-800'

      case 'Shipped':
        return 'bg-blue-100 text-blue-800'

      case 'Packed':
        return 'bg-purple-100 text-purple-800'

      case 'Confirmed':
        return 'bg-indigo-100 text-indigo-800'

      case 'Cancelled':
        return 'bg-red-100 text-red-800'

      default:
        return 'bg-yellow-100 text-yellow-800'
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f3ea] p-4 pb-28">
      <div className="mx-auto max-w-2xl">

        {/* HEADER */}

        <div className="mb-6 flex items-center justify-between gap-3">

          <button
            onClick={() => setActiveTab('Home')}
            className="rounded-lg bg-white px-4 py-2 shadow"
          >
            ← Home
          </button>

          {refreshing && (
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
              <span className="animate-spin">
                ⟳
              </span>
              Updating...
            </div>
          )}

        </div>

        <div className="mb-6">

          <h1 className="text-2xl font-bold text-[#31551e]">
            My Orders 📦
          </h1>

          <p className="mt-1 text-xs text-gray-500">
            Order status updates automatically.
          </p>

        </div>

        {/* LOADING */}

        {loading ? (
          <div className="rounded-xl bg-white p-8 text-center shadow">

            <p className="text-lg font-semibold">
              Loading your orders...
            </p>

          </div>

        ) : orders.length === 0 ? (

          /* EMPTY */

          <div className="rounded-xl bg-white p-8 text-center shadow">

            <p className="text-5xl">
              📦
            </p>

            <h2 className="mt-4 text-lg font-bold">
              No orders yet
            </h2>

            <p className="mt-2 text-sm text-gray-600">
              Your orders will appear here after placing an order.
            </p>

            <button
              onClick={() => setActiveTab('Home')}
              className="mt-5 rounded-lg bg-[#4f772d] px-5 py-3 font-bold text-white"
            >
              Start Shopping
            </button>

          </div>

        ) : (

          /* ORDERS */

          <div className="space-y-5">

            {orders.map((order) => {

              const currentStatus =
                getCurrentStatus(order)

              const isCancelled =
                currentStatus === 'Cancelled'

              return (
                <div
                  key={order.orderId}
                  className="overflow-hidden rounded-xl bg-white shadow"
                >

                  {/* ORDER HEADER */}

                  <div className="border-b bg-white p-5">

                    <div className="flex items-start justify-between gap-3">

                      <div>

                        <p className="text-xs text-gray-500">
                          Order ID
                        </p>

                        <p className="font-bold text-[#31551e]">
                          #{order.orderId}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {formatDate(
                            order.orderDate
                          )}
                        </p>

                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusBadgeClass(
                          currentStatus
                        )}`}
                      >
                        {getCurrentStatusText(
                          currentStatus
                        )}
                      </span>

                    </div>

                  </div>

                  {/* TRACKING */}

                  <div className="border-b bg-[#f7f3ea] p-5">

                    <div className="mb-5">

                      <p className="text-sm font-bold text-[#31551e]">
                        Order Tracking
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        Your order progress
                      </p>

                    </div>

                    {isCancelled ? (

                      <div className="rounded-xl border border-red-200 bg-red-50 p-4">

                        <div className="flex items-center gap-3">

                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-xl">
                            ❌
                          </div>

                          <div>

                            <p className="font-bold text-red-700">
                              Order Cancelled
                            </p>

                            <p className="mt-1 text-xs text-red-600">
                              This order has been cancelled.
                            </p>

                          </div>

                        </div>

                      </div>

                    ) : (

                      <div className="relative">

                        {trackingSteps.map(
                          (step, index) => {

                            const state =
                              getStepState(
                                currentStatus,
                                index
                              )

                            const isLast =
                              index ===
                              trackingSteps.length -
                                1

                            const currentIndex =
                              getStatusIndex(
                                currentStatus
                              )

                            const lineCompleted =
                              currentIndex >
                              index

                            return (
                              <div
                                key={
                                  step.status
                                }
                                className="relative flex gap-4"
                              >

                                {/* LINE */}

                                {!isLast && (
                                  <div
                                    className={`absolute left-[19px] top-[42px] h-[calc(100%-2px)] w-[3px] ${
                                      lineCompleted
                                        ? 'bg-[#4f772d]'
                                        : 'bg-gray-200'
                                    }`}
                                  />
                                )}

                                {/* ICON */}

                                <div
                                  className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                                    state ===
                                    'completed'
                                      ? 'bg-[#4f772d] text-white'
                                      : state ===
                                        'current'
                                      ? 'bg-[#31551e] text-white ring-4 ring-[#dce8d3]'
                                      : 'bg-gray-200 text-gray-500'
                                  }`}
                                >
                                  {state ===
                                  'completed'
                                    ? '✓'
                                    : step.icon}
                                </div>

                                {/* STEP TEXT */}

                                <div
                                  className={`pb-6 ${
                                    isLast
                                      ? 'pb-0'
                                      : ''
                                  }`}
                                >

                                  <p
                                    className={`font-bold ${
                                      state ===
                                        'current' ||
                                      state ===
                                        'completed'
                                        ? 'text-[#31551e]'
                                        : 'text-gray-400'
                                    }`}
                                  >
                                    {step.title}
                                  </p>

                                  <p
                                    className={`mt-1 text-xs ${
                                      state ===
                                        'current' ||
                                      state ===
                                        'completed'
                                        ? 'text-gray-600'
                                        : 'text-gray-400'
                                    }`}
                                  >
                                    {
                                      step.description
                                    }
                                  </p>

                                  {state ===
                                    'current' && (
                                    <span className="mt-2 inline-block rounded-full bg-[#dce8d3] px-3 py-1 text-[11px] font-bold text-[#31551e]">
                                      Current Status
                                    </span>
                                  )}

                                </div>

                              </div>
                            )
                          }
                        )}

                      </div>

                    )}

                  </div>

                  {/* PRODUCTS */}

                  <div className="p-5">

                    <h2 className="mb-3 font-bold text-gray-800">
                      Items Ordered
                    </h2>

                    <div className="space-y-3">

                      {order.items?.map(
                        (item) => (
                          <div
                            key={
                              item.orderItemId ||
                              item.productId
                            }
                            className="flex items-center gap-3 rounded-lg border border-gray-100 p-3"
                          >

                            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#f7f3ea]">

                              {item.imageUrl ? (
                                <img
                                  src={`${API_URL}${item.imageUrl}`}
                                  alt={
                                    item.productName
                                  }
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <span className="text-2xl">
                                  🛒
                                </span>
                              )}

                            </div>

                            <div className="flex-1">

                              <p className="font-bold text-gray-800">
                                {
                                  item.productName
                                }
                              </p>

                              <p className="text-sm text-gray-500">
                                Quantity:{' '}
                                {
                                  item.quantity
                                }
                              </p>

                              {item.unit && (
                                <p className="text-xs text-gray-400">
                                  {
                                    item.unit
                                  }
                                </p>
                              )}

                            </div>

                            <div className="text-right">

                              <p className="font-bold text-[#4f772d]">
                                ₹
                                {Number(
                                  item.priceAtPurchase
                                ).toFixed(
                                  2
                                )}
                              </p>

                              <p className="text-xs text-gray-500">
                                each
                              </p>

                            </div>

                          </div>
                        )
                      )}

                    </div>

                  </div>

                  {/* TOTAL / PAYMENT / ADDRESS */}

                  <div className="border-t bg-[#f7f3ea] p-5">

                    <div className="flex justify-between text-lg font-bold">

                      <span>
                        Total Amount
                      </span>

                      <span className="text-[#4f772d]">
                        ₹
                        {Number(
                          order.totalAmount
                        ).toFixed(2)}
                      </span>

                    </div>

                    <div className="mt-3 flex justify-between text-sm">

                      <span className="text-gray-500">
                        Payment
                      </span>

                      <span className="font-semibold">
                        {order.paymentMethod}
                      </span>

                    </div>

                    <div className="mt-3">

                      <p className="text-xs text-gray-500">
                        Delivery Address
                      </p>

                      <p className="mt-1 text-sm text-gray-700">
                        {order.shippingAddress}
                      </p>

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

export default Orders