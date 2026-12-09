import { useEffect, useState } from 'react'

const API_URL = 'http://localhost:5000'

function AdminDashboard({ setActiveTab }) {
  const [products, setProducts] = useState([])

  const [selectedProductId, setSelectedProductId] =
    useState('')

  const [selectedFile, setSelectedFile] =
    useState(null)

  const [preview, setPreview] =
    useState('')

  const [message, setMessage] =
    useState('')

  const [uploading, setUploading] =
    useState(false)

  const [addingProduct, setAddingProduct] =
    useState(false)

  const [updatingProduct, setUpdatingProduct] =
    useState(false)

  // ===============================
  // ADMIN STATS
  // ===============================

  const [stats, setStats] = useState({
    totalOrders: 0,
    totalSales: 0,
    pendingOrders: 0,
    confirmedOrders: 0,
    packedOrders: 0,
    shippedOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
  })

  const [recentOrders, setRecentOrders] =
    useState([])

  const [statsLoading, setStatsLoading] =
    useState(true)

  const [refreshingStats, setRefreshingStats] =
    useState(false)

  // ===============================
  // ADD PRODUCT
  // ===============================

  const [productName, setProductName] =
    useState('')

  const [description, setDescription] =
    useState('')

  const [price, setPrice] =
    useState('')

  const [unit, setUnit] =
    useState('')

  const [stockQuantity, setStockQuantity] =
    useState('')

  const [categoryId, setCategoryId] =
    useState('')

  // ===============================
  // EDIT PRODUCT
  // ===============================

  const [editingProductId, setEditingProductId] =
    useState(null)

  const [editProductName, setEditProductName] =
    useState('')

  const [editDescription, setEditDescription] =
    useState('')

  const [editPrice, setEditPrice] =
    useState('')

  const [editUnit, setEditUnit] =
    useState('')

  const [editStockQuantity, setEditStockQuantity] =
    useState('')

  const [editCategoryId, setEditCategoryId] =
    useState('')

  // ===============================
  // LOAD DATA
  // ===============================

  useEffect(() => {
    loadProducts()
    loadAdminStats()
  }, [])

  function getAuthHeaders() {
    const token = localStorage.getItem('token')

    return {
      Authorization: `Bearer ${token}`,
    }
  }

  // ===============================
  // LOAD PRODUCTS
  // ===============================

  async function loadProducts() {
    try {
      const response = await fetch(
        `${API_URL}/api/products`
      )

      if (!response.ok) {
        throw new Error(
          'Could not load products.'
        )
      }

      const data = await response.json()

      const productList = Array.isArray(data)
        ? data
        : Array.isArray(data.products)
        ? data.products
        : []

      setProducts(productList)
    } catch (error) {
      setMessage(error.message)
    }
  }

  // ===============================
  // LOAD ADMIN STATS
  // ===============================

  async function loadAdminStats(
    showRefreshing = false
  ) {
    const token = localStorage.getItem('token')

    if (!token) {
      setStatsLoading(false)
      return
    }

    if (showRefreshing) {
      setRefreshingStats(true)
    } else {
      setStatsLoading(true)
    }

    try {
      const response = await fetch(
        `${API_URL}/api/admin/stats`,
        {
          headers: {
            ...getAuthHeaders(),
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message ||
            'Could not load admin statistics.'
        )
      }

      setStats(
        data.stats || {
          totalOrders: 0,
          totalSales: 0,
          pendingOrders: 0,
          confirmedOrders: 0,
          packedOrders: 0,
          shippedOrders: 0,
          deliveredOrders: 0,
          cancelledOrders: 0,
        }
      )

      setRecentOrders(
        data.recentOrders || []
      )
    } catch (error) {
      setMessage(
        error.message ||
          'Could not load admin statistics.'
      )
    } finally {
      setStatsLoading(false)
      setRefreshingStats(false)
    }
  }

  // ===============================
  // FORMAT DATE
  // ===============================

  function formatDate(dateString) {
    if (!dateString) {
      return 'Date not available'
    }

    const date = new Date(dateString)

    return new Intl.DateTimeFormat(
      undefined,
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }
    ).format(date)
  }

  // ===============================
  // FORMAT MONEY
  // ===============================

  function formatMoney(amount) {
    return `₹${Number(amount || 0).toLocaleString(
      'en-IN',
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }
    )}`
  }

  // ===============================
  // GET STATUS STYLE
  // ===============================

  function getStatusClass(status) {
    switch (status) {
      case 'Placed':
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800'

      case 'Confirmed':
        return 'bg-blue-100 text-blue-800'

      case 'Packed':
        return 'bg-purple-100 text-purple-800'

      case 'Shipped':
        return 'bg-indigo-100 text-indigo-800'

      case 'Delivered':
        return 'bg-green-100 text-green-800'

      case 'Cancelled':
        return 'bg-red-100 text-red-800'

      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  // ===============================
  // ADD PRODUCT
  // ===============================

  async function handleAddProduct(event) {
    event.preventDefault()

    if (
      !productName ||
      !price ||
      !unit ||
      !stockQuantity ||
      !categoryId
    ) {
      setMessage(
        'Please fill all required product fields.'
      )
      return
    }

    setAddingProduct(true)
    setMessage('')

    try {
      const response = await fetch(
        `${API_URL}/api/products`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            productName,
            description,
            price: Number(price),
            unit,
            stockQuantity: Number(
              stockQuantity
            ),
            categoryId: Number(categoryId),
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message ||
            'Could not add product.'
        )
      }

      setProducts(
        (previousProducts) => [
          data.product,
          ...previousProducts,
        ]
      )

      setProductName('')
      setDescription('')
      setPrice('')
      setUnit('')
      setStockQuantity('')
      setCategoryId('')

      setMessage(
        'Product added successfully!'
      )
    } catch (error) {
      setMessage(
        error.message ||
          'Something went wrong.'
      )
    } finally {
      setAddingProduct(false)
    }
  }

  // ===============================
  // START EDITING
  // ===============================

  function startEditing(product) {
    setEditingProductId(product.id)

    setEditProductName(
      product.name || ''
    )

    setEditDescription(
      product.description || ''
    )

    setEditPrice(
      product.price ?? ''
    )

    setEditUnit(
      product.unit || ''
    )

    setEditStockQuantity(
      product.stockQuantity ?? ''
    )

    setEditCategoryId(
      product.categoryId ?? ''
    )

    setMessage('')

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  // ===============================
  // CANCEL EDITING
  // ===============================

  function cancelEditing() {
    setEditingProductId(null)

    setEditProductName('')
    setEditDescription('')
    setEditPrice('')
    setEditUnit('')
    setEditStockQuantity('')
    setEditCategoryId('')

    setMessage('')
  }

  // ===============================
  // UPDATE PRODUCT
  // ===============================

  async function handleUpdateProduct(
    event
  ) {
    event.preventDefault()

    if (!editingProductId) {
      return
    }

    if (
      !editProductName ||
      !editPrice ||
      !editUnit ||
      !editStockQuantity ||
      !editCategoryId
    ) {
      setMessage(
        'Please fill all required fields.'
      )
      return
    }

    setUpdatingProduct(true)
    setMessage('')

    try {
      const response = await fetch(
        `${API_URL}/api/products/${editingProductId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            productName:
              editProductName,
            description:
              editDescription,
            price: Number(
              editPrice
            ),
            unit: editUnit,
            stockQuantity:
              Number(
                editStockQuantity
              ),
            categoryId:
              Number(
                editCategoryId
              ),
          }),
        }
      )

      const data =
        await response.json()

      if (!response.ok) {
        throw new Error(
          data.message ||
            'Could not update product.'
        )
      }

      setProducts(
        (previousProducts) =>
          previousProducts.map(
            (product) =>
              product.id ===
              editingProductId
                ? {
                    ...product,
                    name:
                      editProductName,
                    description:
                      editDescription,
                    price:
                      Number(
                        editPrice
                      ),
                    unit:
                      editUnit,
                    stockQuantity:
                      Number(
                        editStockQuantity
                      ),
                    categoryId:
                      Number(
                        editCategoryId
                      ),
                  }
                : product
          )
      )

      setMessage(
        'Product updated successfully!'
      )

      cancelEditing()
    } catch (error) {
      setMessage(
        error.message ||
          'Something went wrong.'
      )
    } finally {
      setUpdatingProduct(false)
    }
  }

  // ===============================
  // FILE CHANGE
  // ===============================

  function handleFileChange(event) {
    const file =
      event.target.files[0]

    if (!file) {
      return
    }

    if (
      ![
        'image/jpeg',
        'image/png',
        'image/webp',
      ].includes(file.type)
    ) {
      setMessage(
        'Please select a JPG, PNG or WEBP image.'
      )
      return
    }

    if (
      file.size >
      5 * 1024 * 1024
    ) {
      setMessage(
        'Image size must be less than 5 MB.'
      )
      return
    }

    setSelectedFile(file)

    setPreview(
      URL.createObjectURL(file)
    )

    setMessage('')
  }

  // ===============================
  // UPLOAD PRODUCT PHOTO
  // ===============================

  async function handleUpload() {
    if (!selectedProductId) {
      setMessage(
        'Please select a product first.'
      )
      return
    }

    if (!selectedFile) {
      setMessage(
        'Please select a product photo first.'
      )
      return
    }

    setUploading(true)
    setMessage('')

    try {
      const formData =
        new FormData()

      formData.append(
        'photo',
        selectedFile
      )

      const uploadResponse =
        await fetch(
          `${API_URL}/api/upload`,
          {
            method: 'POST',
            headers: {
              ...getAuthHeaders(),
            },
            body: formData,
          }
        )

      const uploadData =
        await uploadResponse.json()

      if (!uploadResponse.ok) {
        throw new Error(
          uploadData.message ||
            'Photo upload failed.'
        )
      }

      const saveResponse =
        await fetch(
          `${API_URL}/api/products/${selectedProductId}/image`,
          {
            method: 'PUT',
            headers: {
              'Content-Type':
                'application/json',
              ...getAuthHeaders(),
            },
            body: JSON.stringify({
              imageUrl:
                uploadData.photoUrl,
            }),
          }
        )

      const saveData =
        await saveResponse.json()

      if (!saveResponse.ok) {
        throw new Error(
          saveData.message ||
            'Could not save product photo.'
        )
      }

      setProducts(
        (previousProducts) =>
          previousProducts.map(
            (product) =>
              String(
                product.id
              ) ===
              String(
                selectedProductId
              )
                ? {
                    ...product,
                    imageUrl:
                      uploadData.photoUrl,
                  }
                : product
          )
      )

      setMessage(
        'Photo uploaded and linked to the product successfully!'
      )

      setSelectedFile(null)
      setPreview('')
      setSelectedProductId('')
    } catch (error) {
      setMessage(
        error.message ||
          'Something went wrong.'
      )
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f3ea] p-4 sm:p-6">
      <div className="mx-auto max-w-5xl space-y-6">

        {/* ===============================
            ADMIN HEADER
        =============================== */}

        <div className="rounded-2xl bg-white p-5 shadow-md sm:p-6">

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <h1 className="text-2xl font-bold text-[#31551e]">
                Admin Dashboard
              </h1>

              <p className="mt-1 text-sm text-gray-600">
                Manage products, sales and customer orders.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                setActiveTab(
                  'AdminOrders'
                )
              }
              className="rounded-lg bg-[#4f772d] px-5 py-3 font-bold text-white hover:bg-[#3f6124]"
            >
              📦 Manage Orders
            </button>

<button
  type="button"
  onClick={() =>
    setActiveTab(
      'AdminDeliveryPincodes'
    )
  }
  className="rounded-lg bg-[#4f772d] px-5 py-3 font-bold text-white hover:bg-[#3f6124]"
>
  📍 Manage Delivery PIN Codes
</button>

          </div>

        </div>

        {/* ===============================
            SALES & ORDER OVERVIEW
        =============================== */}

        <div className="rounded-2xl bg-white p-5 shadow-md sm:p-6">

          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <h2 className="text-2xl font-bold text-[#31551e]">
                Sales & Order Overview
              </h2>

              <p className="mt-1 text-sm text-gray-600">
                Monitor your store performance and order status.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                loadAdminStats(true)
              }
              disabled={
                refreshingStats
              }
              className="rounded-lg border border-[#4f772d] px-4 py-2 font-semibold text-[#4f772d] hover:bg-[#4f772d] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {refreshingStats
                ? 'Refreshing...'
                : '↻ Refresh'}
            </button>

          </div>

          {statsLoading ? (
            <div className="rounded-xl bg-[#f7f3ea] p-6 text-center text-sm font-semibold text-gray-600">
              Loading sales and order statistics...
            </div>
          ) : (
            <>
              {/* MAIN STATS */}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

                <div className="rounded-xl bg-[#eef6e8] p-4">
                  <p className="text-sm font-semibold text-gray-600">
                    Total Sales
                  </p>

                  <p className="mt-2 text-2xl font-bold text-[#31551e]">
                    {formatMoney(
                      stats.totalSales
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-blue-50 p-4">
                  <p className="text-sm font-semibold text-gray-600">
                    Total Orders
                  </p>

                  <p className="mt-2 text-2xl font-bold text-blue-700">
                    {stats.totalOrders}
                  </p>
                </div>

                <div className="rounded-xl bg-yellow-50 p-4">
                  <p className="text-sm font-semibold text-gray-600">
                    Pending / Placed
                  </p>

                  <p className="mt-2 text-2xl font-bold text-yellow-700">
                    {stats.pendingOrders}
                  </p>
                </div>

                <div className="rounded-xl bg-green-50 p-4">
                  <p className="text-sm font-semibold text-gray-600">
                    Delivered
                  </p>

                  <p className="mt-2 text-2xl font-bold text-green-700">
                    {stats.deliveredOrders}
                  </p>
                </div>

              </div>

              {/* ORDER STATUS */}

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">

                <div className="rounded-xl border bg-white p-4">
                  <p className="text-xs font-semibold text-gray-500">
                    Confirmed
                  </p>

                  <p className="mt-1 text-xl font-bold text-blue-700">
                    {stats.confirmedOrders}
                  </p>
                </div>

                <div className="rounded-xl border bg-white p-4">
                  <p className="text-xs font-semibold text-gray-500">
                    Packed
                  </p>

                  <p className="mt-1 text-xl font-bold text-purple-700">
                    {stats.packedOrders}
                  </p>
                </div>

                <div className="rounded-xl border bg-white p-4">
                  <p className="text-xs font-semibold text-gray-500">
                    Shipped
                  </p>

                  <p className="mt-1 text-xl font-bold text-indigo-700">
                    {stats.shippedOrders}
                  </p>
                </div>

                <div className="rounded-xl border bg-white p-4">
                  <p className="text-xs font-semibold text-gray-500">
                    Delivered
                  </p>

                  <p className="mt-1 text-xl font-bold text-green-700">
                    {stats.deliveredOrders}
                  </p>
                </div>

                <div className="rounded-xl border bg-white p-4">
                  <p className="text-xs font-semibold text-gray-500">
                    Cancelled
                  </p>

                  <p className="mt-1 text-xl font-bold text-red-700">
                    {stats.cancelledOrders}
                  </p>
                </div>

              </div>

              {/* RECENT ORDERS */}

              <div className="mt-6">

                <div className="mb-3 flex items-center justify-between">

                  <h3 className="text-lg font-bold text-[#31551e]">
                    Recent Orders
                  </h3>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveTab(
                        'AdminOrders'
                      )
                    }
                    className="text-sm font-bold text-[#4f772d] hover:underline"
                  >
                    View All
                  </button>

                </div>

                {recentOrders.length === 0 ? (
                  <div className="rounded-xl bg-[#f7f3ea] p-5 text-center text-sm text-gray-500">
                    No orders found.
                  </div>
                ) : (
                  <div className="space-y-3">

                    {recentOrders.map(
                      (order) => (
                        <div
                          key={
                            order.orderId
                          }
                          className="rounded-xl border bg-white p-4"
                        >

                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                            <div>
                              <p className="font-bold text-gray-800">
                                Order #
                                {
                                  order.orderId
                                }
                              </p>

                              <p className="text-sm text-gray-600">
                                {
                                  order.customerName
                                }
                              </p>

                              <p className="text-xs text-gray-400">
                                {
                                  formatDate(
                                    order.orderDate
                                  )
                                }
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-4 sm:justify-end">

                              <div className="text-right">

                                <p className="font-bold text-[#31551e]">
                                  {formatMoney(
                                    order.totalAmount
                                  )}
                                </p>

                                <p className="text-xs text-gray-500">
                                  {
                                    order.paymentMethod
                                  }
                                </p>

                              </div>

                              <span
                                className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusClass(
                                  order.orderStatus
                                )}`}
                              >
                                {
                                  order.orderStatus
                                }
                              </span>

                            </div>

                          </div>

                        </div>
                      )
                    )}

                  </div>
                )}

              </div>
            </>
          )}

        </div>

        {/* ===============================
            EDIT PRODUCT
        =============================== */}

        {editingProductId && (
          <div className="rounded-2xl bg-white p-5 shadow-md sm:p-6">

            <div className="mb-5 flex items-center justify-between gap-3">

              <div>
                <h2 className="text-2xl font-bold text-[#31551e]">
                  Edit Product
                </h2>

                <p className="mt-1 text-sm text-gray-600">
                  Update product information.
                </p>
              </div>

              <button
                type="button"
                onClick={
                  cancelEditing
                }
                className="rounded-lg bg-gray-100 px-4 py-2 font-semibold text-gray-700"
              >
                Cancel
              </button>

            </div>

            <form
              onSubmit={
                handleUpdateProduct
              }
              className="space-y-4"
            >

              <div>
                <label className="mb-1 block font-semibold">
                  Product Name *
                </label>

                <input
                  type="text"
                  value={
                    editProductName
                  }
                  onChange={(event) =>
                    setEditProductName(
                      event.target.value
                    )
                  }
                  className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-[#4f772d]"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">
                  Description
                </label>

                <textarea
                  value={
                    editDescription
                  }
                  onChange={(event) =>
                    setEditDescription(
                      event.target.value
                    )
                  }
                  rows="3"
                  className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-[#4f772d]"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">
                  Price (₹) *
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={
                    editPrice
                  }
                  onChange={(event) =>
                    setEditPrice(
                      event.target.value
                    )
                  }
                  className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-[#4f772d]"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">
                  Unit *
                </label>

                <select
                  value={
                    editUnit
                  }
                  onChange={(event) =>
                    setEditUnit(
                      event.target.value
                    )
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white p-3"
                >
                  <option value="">
                    -- Select Unit --
                  </option>

                  <option value="500 g">
                    500 g
                  </option>

                  <option value="1 kg">
                    1 kg
                  </option>

                  <option value="2 kg">
                    2 kg
                  </option>

                  <option value="5 kg">
                    5 kg
                  </option>

                  <option value="10 kg">
                    10 kg
                  </option>

                  <option value="25 kg">
                    25 kg
                  </option>

                  <option value="50 kg">
                    50 kg
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold">
                  Stock Quantity *
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={
                    editStockQuantity
                  }
                  onChange={(event) =>
                    setEditStockQuantity(
                      event.target.value
                    )
                  }
                  className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-[#4f772d]"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">
                  Category *
                </label>

                <select
                  value={
                    editCategoryId
                  }
                  onChange={(event) =>
                    setEditCategoryId(
                      event.target.value
                    )
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white p-3"
                >
                  <option value="">
                    -- Select Category --
                  </option>

                  <option value="1">
                    Wheat
                  </option>

                  <option value="2">
                    Rice
                  </option>

                  <option value="3">
                    Maize
                  </option>

                  <option value="4">
                    Pulses
                  </option>

                  <option value="5">
                    Flour
                  </option>

                  <option value="6">
                    Other
                  </option>
                </select>
              </div>

              <button
                type="submit"
                disabled={
                  updatingProduct
                }
                className="w-full rounded-lg bg-[#4f772d] px-4 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {updatingProduct
                  ? 'Updating Product...'
                  : 'Save Product Changes'}
              </button>

            </form>
          </div>
        )}

        {/* ===============================
            ADD PRODUCT
        =============================== */}

        {!editingProductId && (
          <div className="rounded-2xl bg-white p-5 shadow-md sm:p-6">

            <h2 className="mb-2 text-2xl font-bold text-[#31551e]">
              Add New Product
            </h2>

            <p className="mb-5 text-sm text-gray-600">
              Add a new product to your Fresh From Farmer store.
            </p>

            <form
              onSubmit={
                handleAddProduct
              }
              className="space-y-4"
            >

              <div>
                <label className="mb-1 block font-semibold">
                  Product Name *
                </label>

                <input
                  type="text"
                  value={
                    productName
                  }
                  onChange={(event) =>
                    setProductName(
                      event.target.value
                    )
                  }
                  placeholder="e.g. Organic Sattu"
                  className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-[#4f772d]"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">
                  Description
                </label>

                <textarea
                  value={
                    description
                  }
                  onChange={(event) =>
                    setDescription(
                      event.target.value
                    )
                  }
                  placeholder="Enter product description"
                  rows="3"
                  className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-[#4f772d]"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">
                  Price (₹) *
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(event) =>
                    setPrice(
                      event.target.value
                    )
                  }
                  placeholder="e.g. 120"
                  className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-[#4f772d]"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">
                  Unit *
                </label>

                <select
                  value={unit}
                  onChange={(event) =>
                    setUnit(
                      event.target.value
                    )
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white p-3"
                >
                  <option value="">
                    -- Select Unit --
                  </option>

                  <option value="500 g">
                    500 g
                  </option>

                  <option value="1 kg">
                    1 kg
                  </option>

                  <option value="2 kg">
                    2 kg
                  </option>

                  <option value="5 kg">
                    5 kg
                  </option>

                  <option value="10 kg">
                    10 kg
                  </option>

                  <option value="25 kg">
                    25 kg
                  </option>

                  <option value="50 kg">
                    50 kg
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold">
                  Stock Quantity *
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={
                    stockQuantity
                  }
                  onChange={(event) =>
                    setStockQuantity(
                      event.target.value
                    )
                  }
                  placeholder="e.g. 50"
                  className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-[#4f772d]"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">
                  Category *
                </label>

                <select
                  value={
                    categoryId
                  }
                  onChange={(event) =>
                    setCategoryId(
                      event.target.value
                    )
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white p-3"
                >
                  <option value="">
                    -- Select Category --
                  </option>

                  <option value="1">
                    Wheat
                  </option>

                  <option value="2">
                    Rice
                  </option>

                  <option value="3">
                    Maize
                  </option>

                  <option value="4">
                    Pulses
                  </option>

                  <option value="5">
                    Flour
                  </option>

                  <option value="6">
                    Other
                  </option>
                </select>
              </div>

              <button
                type="submit"
                disabled={
                  addingProduct
                }
                className="w-full rounded-lg bg-[#4f772d] px-4 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {addingProduct
                  ? 'Adding Product...'
                  : '➕ Add New Product'}
              </button>

            </form>
          </div>
        )}

        {/* ===============================
            PRODUCT PHOTO
        =============================== */}

        {!editingProductId && (
          <div className="rounded-2xl bg-white p-5 shadow-md sm:p-6">

            <h2 className="mb-2 text-xl font-bold text-[#31551e]">
              Product Photo
            </h2>

            <p className="mb-5 text-sm text-gray-600">
              Select a product and upload its original photo.
            </p>

            <label className="mb-2 block font-semibold">
              Select Product
            </label>

            <select
              value={
                selectedProductId
              }
              onChange={(event) => {
                setSelectedProductId(
                  event.target.value
                )
                setMessage('')
              }}
              className="mb-5 w-full rounded-lg border border-gray-300 bg-white p-3"
            >
              <option value="">
                -- Choose a product --
              </option>

              {products.map(
                (product) => (
                  <option
                    key={
                      product.id
                    }
                    value={
                      product.id
                    }
                  >
                    {product.name} — ₹
                    {product.price}
                  </option>
                )
              )}
            </select>

            <label className="mb-4 block cursor-pointer rounded-xl border-2 border-dashed border-[#4f772d] p-5 text-center">

              <span className="block text-4xl">
                📸
              </span>

              <span className="mt-2 block font-semibold">
                Choose a photo from your device
              </span>

              <span className="mt-1 block text-sm text-gray-500">
                JPG, PNG or WEBP · Maximum 5 MB
              </span>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={
                  handleFileChange
                }
                className="mt-4 block w-full"
              />

            </label>

            {preview && (
              <div className="mb-5">

                <p className="mb-2 font-semibold">
                  Photo Preview
                </p>

                <img
                  src={preview}
                  alt="Selected product"
                  className="h-64 w-full rounded-xl bg-gray-100 object-contain"
                />

              </div>
            )}

            <button
              onClick={
                handleUpload
              }
              disabled={
                !selectedProductId ||
                !selectedFile ||
                uploading
              }
              className="w-full rounded-lg bg-[#4f772d] px-4 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading
                ? 'Uploading...'
                : 'Upload & Save Product Photo'}
            </button>

          </div>
        )}

        {/* ===============================
            MESSAGE
        =============================== */}

        {message && (
          <div className="rounded-xl bg-white p-4 text-center shadow">

            <p className="break-words text-sm font-semibold text-[#31551e]">
              {message}
            </p>

          </div>
        )}

        {/* ===============================
            PRODUCTS
        =============================== */}

        <div className="rounded-2xl bg-white p-5 shadow-md sm:p-6">

          <h2 className="mb-3 font-bold text-[#31551e]">
            Products
          </h2>

          <div className="space-y-3">

            {products.map(
              (product) => (
                <div
                  key={
                    product.id
                  }
                  className="flex items-center gap-3 rounded-lg border p-3"
                >

                  {product.imageUrl ? (
                    <img
                      src={`${API_URL}${product.imageUrl}`}
                      alt={
                        product.name
                      }
                      className="h-14 w-14 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-gray-100 text-2xl">
                      📦
                    </div>
                  )}

                  <div className="min-w-0 flex-1">

                    <p className="font-semibold">
                      {product.name}
                    </p>

                    <p className="text-sm text-gray-500">
                      ₹
                      {
                        product.price
                      }{' '}
                      ·{' '}
                      {
                        product.unit
                      }
                    </p>

                    <p className="text-xs text-gray-400">
                      Stock:{' '}
                      {
                        product.stockQuantity
                      }
                    </p>

                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      startEditing(
                        product
                      )
                    }
                    className="shrink-0 rounded-lg border border-[#4f772d] px-3 py-2 text-sm font-bold text-[#4f772d] hover:bg-[#4f772d] hover:text-white"
                  >
                    Edit
                  </button>

                </div>
              )
            )}

          </div>

        </div>

      </div>
    </div>
  )
}

export default AdminDashboard