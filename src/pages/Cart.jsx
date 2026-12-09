import { useEffect, useState } from 'react'

function Cart({
  products,
  cart,
  updateCart,
  onContinueShopping,
  onOrderPlaced,
  setActiveTab,
}) {
  const [shippingAddress, setShippingAddress] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('COD')
  const [isPlacingOrder, setIsPlacingOrder] = useState(false)

  const [savedAddress, setSavedAddress] = useState(null)
  const [loadingAddress, setLoadingAddress] = useState(true)

  const cartProducts = products.filter(
    (product) => (cart[product.id] || 0) > 0
  )

  const total = cartProducts.reduce(
    (sum, product) =>
      sum + product.price * cart[product.id],
    0
  )

  const cartCount = cartProducts.reduce(
    (sum, product) =>
      sum + cart[product.id],
    0
  )

  // ===============================
  // LOAD SAVED ADDRESS
  // ===============================

  useEffect(() => {
    async function fetchSavedAddress() {
      const token = localStorage.getItem('token')

      if (!token) {
        setLoadingAddress(false)
        return
      }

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

        const userAddress = data.address

        if (
          userAddress &&
          userAddress.address &&
          userAddress.city &&
          userAddress.state &&
          userAddress.pincode
        ) {
          setSavedAddress(userAddress)

          setShippingAddress(
            `${userAddress.address}, ${userAddress.city}, ${userAddress.state} - ${userAddress.pincode}`
          )
        }
      } catch (error) {
        console.error(
          'Saved address fetch error:',
          error
        )
      } finally {
        setLoadingAddress(false)
      }
    }

    fetchSavedAddress()
  }, [])

  // ===============================
  // PLACE ORDER
  // ===============================

  async function handlePlaceOrder() {
    const token = localStorage.getItem('token')

    if (!token) {
      alert(
        'Please login before placing an order.'
      )
      return
    }

    if (!savedAddress) {
      alert(
        'Please add your delivery address from My Account → My Addresses.'
      )
      return
    }

    if (!savedAddress.pincode) {
      alert(
        'Delivery PIN code is missing from your address.'
      )
      return
    }

    if (
      !/^\d{6}$/.test(
        String(savedAddress.pincode).trim()
      )
    ) {
      alert(
        'Please enter a valid 6-digit PIN code.'
      )
      return
    }

    if (!shippingAddress.trim()) {
      alert(
        'Please add your delivery address from My Account → My Addresses.'
      )
      return
    }

    if (cartProducts.length === 0) {
      alert('Your cart is empty.')
      return
    }

    setIsPlacingOrder(true)

    try {
      const items = cartProducts.map(
        (product) => ({
          productId: product.id,
          quantity: cart[product.id],
        })
      )

      // Send complete address object as JSON string.
      // Backend will read the pincode from this object.
      const orderShippingAddress =
        JSON.stringify({
          address:
            savedAddress.address,
          city:
            savedAddress.city,
          state:
            savedAddress.state,
          pincode:
            String(
              savedAddress.pincode
            ).trim(),
        })

      const response = await fetch(
        'http://localhost:5000/api/orders',
        {
          method: 'POST',

          headers: {
            'Content-Type':
              'application/json',

            Authorization:
              `Bearer ${token}`,
          },

          body: JSON.stringify({
            items,

            shippingAddress:
              orderShippingAddress,

            paymentMethod,
          }),
        }
      )

      const data =
        await response.json()

      if (!response.ok) {
        alert(
          data.message ||
            'Failed to place order.'
        )
        return
      }

      alert(
        `Order placed successfully!\nOrder ID: ${data.orderId}`
      )

      if (onOrderPlaced) {
        onOrderPlaced()
      }
    } catch (error) {
      console.error(
        'Order error:',
        error
      )

      alert(
        'Unable to connect to server. Please try again.'
      )
    } finally {
      setIsPlacingOrder(false)
    }
  }

  return (
    <div className="min-h-screen overflow-y-auto bg-[#f7f3ea] p-4 pb-28">
      <div className="mx-auto max-w-2xl">

        {/* Continue Shopping */}
        <button
          onClick={onContinueShopping}
          className="mb-6 rounded-lg bg-white px-4 py-2 shadow"
        >
          ← Continue Shopping
        </button>

        {/* Title */}
        <h1 className="mb-6 text-2xl font-bold text-[#31551e]">
          My Cart 🛒
        </h1>

        {/* Empty Cart */}
        {cartProducts.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-center shadow">

            <p className="mb-4 text-lg">
              Your cart is empty!
            </p>

            <button
              onClick={onContinueShopping}
              className="rounded-lg bg-[#4f772d] px-5 py-3 font-bold text-white"
            >
              Shop Now
            </button>

          </div>
        ) : (
          <>

            {/* ===============================
                CART PRODUCTS
            =============================== */}

            <div className="space-y-3">

              {cartProducts.map(
                (product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-white p-4 shadow"
                  >

                    <div className="flex items-center gap-3">

                      <span className="text-3xl">
                        {product.icon}
                      </span>

                      <div>

                        <h2 className="font-bold">
                          {product.name}
                        </h2>

                        <p className="text-sm text-gray-500">
                          {product.weight}
                        </p>

                        <p className="font-bold text-[#4f772d]">
                          ₹
                          {product.price *
                            cart[product.id]}
                        </p>

                      </div>

                    </div>

                    {/* Quantity */}
                    <div className="flex items-center gap-3">

                      <button
                        onClick={() =>
                          updateCart(
                            product.id,
                            -1
                          )
                        }
                        className="rounded bg-gray-200 px-3 py-1"
                      >
                        −
                      </button>

                      <span className="font-semibold">
                        {cart[product.id]}
                      </span>

                      <button
                        onClick={() =>
                          updateCart(
                            product.id,
                            1
                          )
                        }
                        className="rounded bg-[#4f772d] px-3 py-1 text-white"
                      >
                        +
                      </button>

                    </div>

                  </div>
                )
              )}

            </div>

            {/* ===============================
                TOTAL
            =============================== */}

            <div className="mt-6 rounded-xl bg-white p-5 shadow">

              <p className="text-sm text-gray-600">
                Total items: {cartCount}
              </p>

              <div className="mt-2 flex justify-between text-xl font-bold">

                <span>
                  Total Amount
                </span>

                <span>
                  ₹{total}
                </span>

              </div>

            </div>

            {/* ===============================
                CHECKOUT
            =============================== */}

            <div className="mt-4 rounded-xl bg-white p-5 shadow">

              <h2 className="text-lg font-bold text-[#31551e]">
                Checkout
              </h2>

              {/* ===============================
                  SAVED ADDRESS
              =============================== */}

              <div className="mt-4">

                <div className="mb-2 flex items-center justify-between">

                  <label className="text-sm font-semibold text-gray-700">
                    Delivery Address
                  </label>

                  {savedAddress && (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTab &&
                        setActiveTab('Account')
                      }
                      className="text-sm font-bold text-[#4f772d]"
                    >
                      Edit Address
                    </button>
                  )}

                </div>

                {loadingAddress ? (
                  <div className="rounded-lg bg-[#f7f3ea] p-4 text-sm text-gray-600">
                    Loading saved address...
                  </div>

                ) : savedAddress ? (

                  <div className="rounded-lg border border-green-200 bg-green-50 p-4">

                    <p className="font-semibold text-gray-800">
                      📍 {savedAddress.address}
                    </p>

                    <p className="mt-1 text-sm text-gray-600">
                      {savedAddress.city},{' '}
                      {savedAddress.state}
                    </p>

                    <p className="mt-1 text-sm font-semibold text-gray-700">
                      PIN Code:{' '}
                      {savedAddress.pincode}
                    </p>

                    <p className="mt-2 text-xs text-green-700">
                      Delivery availability will be checked when you place the order.
                    </p>

                  </div>

                ) : (

                  <div className="rounded-lg border border-orange-200 bg-orange-50 p-4">

                    <p className="text-sm text-orange-700">
                      No delivery address saved.
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        setActiveTab &&
                        setActiveTab('Account')
                      }
                      className="mt-3 rounded-lg bg-[#4f772d] px-4 py-2 text-sm font-bold text-white"
                    >
                      Add Address
                    </button>

                  </div>

                )}

              </div>

              {/* ===============================
                  PAYMENT METHOD
              =============================== */}

              <div className="mt-4">

                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Payment Method
                </label>

                <div className="space-y-2">

                  <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 p-3">

                    <input
                      type="radio"
                      name="paymentMethod"
                      value="COD"
                      checked={
                        paymentMethod ===
                        'COD'
                      }
                      onChange={(event) =>
                        setPaymentMethod(
                          event.target.value
                        )
                      }
                    />

                    <span className="font-semibold">
                      Cash on Delivery
                    </span>

                  </label>

                  <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 p-3">

                    <input
                      type="radio"
                      name="paymentMethod"
                      value="Razorpay"
                      checked={
                        paymentMethod ===
                        'Razorpay'
                      }
                      onChange={(event) =>
                        setPaymentMethod(
                          event.target.value
                        )
                      }
                    />

                    <span className="font-semibold">
                      Razorpay
                    </span>

                  </label>

                </div>

              </div>

              {/* ===============================
                  PLACE ORDER
              =============================== */}

              <button
                onClick={
                  handlePlaceOrder
                }
                disabled={
                  isPlacingOrder ||
                  loadingAddress ||
                  !savedAddress
                }
                className="mt-5 w-full rounded-lg bg-[#4f772d] py-3 font-bold text-white transition hover:bg-[#31551e] disabled:cursor-not-allowed disabled:opacity-60"
              >

                {isPlacingOrder
                  ? 'Placing Order...'
                  : `Place Order • ₹${total}`}

              </button>

            </div>

          </>
        )}

      </div>
    </div>
  )
}

export default Cart