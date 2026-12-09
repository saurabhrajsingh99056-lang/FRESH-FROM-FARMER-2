import { useState } from 'react'

const API_URL = 'http://localhost:5000'

const categories = [
  'All Products',
  'Rice',
  'Wheat',
  'Maize',
  'Pulses',
  'Flour',
]

function Home({
  products = [],
  cart = {},
  updateCart,
  search = '',
  setSearch,
  activeCategory = 'All Products',
  setActiveCategory,
  setActiveTab,
  user,
}) {
  const [selectedPhoto, setSelectedPhoto] = useState(null)

  const filteredProducts = products.filter((product) => {
    const productName = (
      product.name ||
      product.productName ||
      ''
    ).toLowerCase()

    const productDescription = (
      product.description ||
      ''
    ).toLowerCase()

    const searchText = search.toLowerCase().trim()

    const matchesSearch =
      productName.includes(searchText) ||
      productDescription.includes(searchText)

    if (activeCategory === 'All Products') {
      return matchesSearch
    }

    const category = (
      product.category ||
      ''
    ).toLowerCase()

    const name = productName

    let matchesCategory = false

    if (activeCategory === 'Rice') {
      matchesCategory =
        category.includes('rice') ||
        name.includes('rice') ||
        name.includes('basmati')
    }

    if (activeCategory === 'Wheat') {
      matchesCategory =
        category.includes('wheat') ||
        name.includes('wheat') ||
        name.includes('atta')
    }

    if (activeCategory === 'Maize') {
      matchesCategory =
        category.includes('maize') ||
        name.includes('maize') ||
        name.includes('corn')
    }

    if (activeCategory === 'Pulses') {
      matchesCategory =
        category.includes('pulse') ||
        name.includes('dal') ||
        name.includes('chana') ||
        name.includes('masoor') ||
        name.includes('moong')
    }

    if (activeCategory === 'Flour') {
      matchesCategory =
        category.includes('flour') ||
        name.includes('flour') ||
        name.includes('sattu')
    }

    return matchesSearch && matchesCategory
  })

  function getCartQuantity(productId) {
    return cart[productId] || 0
  }

  function getImageUrl(product) {
    const imageUrl =
      product.imageUrl ||
      product.image_url ||
      ''

    if (!imageUrl) {
      return ''
    }

    if (
      imageUrl.startsWith('http://') ||
      imageUrl.startsWith('https://')
    ) {
      return imageUrl
    }

    return `${API_URL}${imageUrl}`
  }

  function openCategories() {
    const categorySection =
      document.getElementById(
        'category-section'
      )

    if (categorySection) {
      categorySection.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }
  }

  function goHome() {
    setActiveCategory('All Products')
    setSearch('')

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  return (
    <main className="min-h-screen bg-[#f7f3ea] pb-24">

      {/* ===============================
          HERO SECTION
      =============================== */}

      <section className="bg-[#e8f0df] px-4 py-6 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-7xl">

          <p className="mb-2 text-sm font-bold uppercase tracking-wider text-[#4f772d]">
            Fresh From Farmer
          </p>
          {user?.role === 'admin' && (
  <button
    type="button"
    onClick={() => setActiveTab('Admin')}
    className="mt-5 rounded-lg bg-[#31551e] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#264516]"
  >
    ⚙️ Admin Dashboard
  </button>
)}

          <h1 className="max-w-2xl text-3xl font-extrabold leading-tight text-[#31551e] sm:text-5xl">
            Fresh produce, straight from the source.
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-gray-600 sm:text-base">
            Quality grains and everyday essentials for your family.
          </p>

        </div>
      </section>

      {/* ===============================
          SEARCH + CATEGORY
      =============================== */}

      <section
        id="category-section"
        className="mx-auto max-w-7xl scroll-mt-4 px-4 py-5 sm:px-6"
      >

        <input
          type="search"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder="Search paneer, dal, milk, rice..."
          aria-label="Search products"
          className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#4f772d] focus:ring-2 focus:ring-[#4f772d]/20"
        />

        <h2 className="mb-3 mt-5 text-lg font-bold text-[#31551e]">
          Shop by Category
        </h2>

        <div className="flex gap-2 overflow-x-auto pb-2">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() =>
                setActiveCategory(category)
              }
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${
                activeCategory === category
                  ? 'border-[#4f772d] bg-[#4f772d] text-white'
                  : 'border-gray-200 bg-white text-gray-700'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

      </section>

      {/* ===============================
          PRODUCTS
      =============================== */}

      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">

        <div className="mb-4">

          <h2 className="text-xl font-extrabold text-[#31551e]">
            {activeCategory === 'All Products'
              ? 'Our Products'
              : activeCategory}
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            {filteredProducts.length} product(s) found
          </p>

        </div>

        {filteredProducts.length === 0 ? (

          <div className="rounded-xl bg-white p-8 text-center">

            <p className="font-semibold text-gray-700">
              No matching products found.
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Try another product name or clear your search.
            </p>

            <button
              type="button"
              onClick={() => {
                setSearch('')
                setActiveCategory(
                  'All Products'
                )
              }}
              className="mt-4 rounded-lg bg-[#4f772d] px-4 py-2 font-bold text-white"
            >
              Show All Products
            </button>

          </div>

        ) : (

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">

            {filteredProducts.map((product) => {

              const imageUrl =
                getImageUrl(product)

              const quantity =
                getCartQuantity(
                  product.id
                )

              return (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm"
                >

                  {/* PRODUCT IMAGE */}

                  <div className="relative">

                    <button
                      type="button"
                      disabled={!imageUrl}
                      onClick={() =>
                        imageUrl &&
                        setSelectedPhoto({
                          url: imageUrl,
                          name:
                            product.name,
                        })
                      }
                      className="flex h-36 w-full items-center justify-center overflow-hidden bg-[#edf5e7] sm:h-48"
                      aria-label={`View photo of ${product.name}`}
                    >

                      {imageUrl ? (

                        <img
                          src={imageUrl}
                          alt={
                            product.name
                          }
                          loading="lazy"
                          className="h-full w-full object-cover transition hover:scale-105"
                          onError={(event) => {
                            console.error(
                              'Product image failed to load:',
                              imageUrl
                            )

                            event.currentTarget.style.display =
                              'none'
                          }}
                        />

                      ) : (

                        <div className="flex flex-col items-center gap-2 text-[#4f772d]">

                          <span className="text-5xl">
                            {product.icon ||
                              '🌾'}
                          </span>

                          <span className="text-xs">
                            Photo coming soon
                          </span>

                        </div>

                      )}

                    </button>

                    <span className="absolute left-2 top-2 rounded bg-[#4f772d] px-2 py-1 text-[10px] font-bold text-white">
                      FARM PICK
                    </span>

                  </div>

                  {/* PRODUCT DETAILS */}

                  <div className="p-3">

                    <h3 className="min-h-10 text-sm font-bold text-gray-800">
                      {product.name}
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      Pack:{' '}
                      {product.weight ||
                        product.unit ||
                        'Standard pack'}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">

                      <span className="font-extrabold text-[#31551e]">
                        ₹{product.price}
                      </span>

                      {product.oldPrice && (
                        <span className="text-xs text-gray-400 line-through">
                          ₹
                          {
                            product.oldPrice
                          }
                        </span>
                      )}

                    </div>

                    {/* CART BUTTON */}

                    <div className="mt-3">

                      {quantity === 0 ? (

                        <button
                          type="button"
                          onClick={() =>
                            updateCart(
                              product.id,
                              1
                            )
                          }
                          className="w-full rounded-lg border border-[#4f772d] py-2 text-sm font-bold text-[#4f772d] hover:bg-[#4f772d] hover:text-white"
                        >
                          ADD +
                        </button>

                      ) : (

                        <div className="flex items-center justify-between rounded-lg bg-[#4f772d] px-2 py-1.5 text-white">

                          <button
                            type="button"
                            onClick={() =>
                              updateCart(
                                product.id,
                                -1
                              )
                            }
                            className="h-7 w-8 rounded font-bold hover:bg-white/20"
                            aria-label={`Remove one ${product.name}`}
                          >
                            −
                          </button>

                          <span className="text-sm font-bold">
                            {quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              updateCart(
                                product.id,
                                1
                              )
                            }
                            className="h-7 w-8 rounded font-bold hover:bg-white/20"
                            aria-label={`Add one ${product.name}`}
                          >
                            +
                          </button>

                        </div>

                      )}

                    </div>

                  </div>

                </article>
              )
            })}

          </div>

        )}

      </section>

      {/* ===============================
          PRODUCT PHOTO MODAL
      =============================== */}

      {selectedPhoto && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() =>
            setSelectedPhoto(null)
          }
        >

          <div
            className="w-full max-w-3xl rounded-2xl bg-white p-4"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div className="mb-3 flex items-center justify-between">

              <h2 className="font-bold text-[#31551e]">
                {selectedPhoto.name}
              </h2>

              <button
                type="button"
                onClick={() =>
                  setSelectedPhoto(null)
                }
                className="rounded-lg bg-gray-100 px-3 py-1 text-xl font-bold"
                aria-label="Close photo"
              >
                ×
              </button>

            </div>

            <img
              src={selectedPhoto.url}
              alt={
                selectedPhoto.name
              }
              className="max-h-[75vh] w-full rounded-xl object-contain"
            />

          </div>

        </div>

      )}

      {/* ===============================
          BOTTOM NAVIGATION
      =============================== */}

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200 bg-white shadow-[0_-4px_15px_rgba(0,0,0,0.08)]">

        <div className="mx-auto flex max-w-2xl items-center justify-around px-2 py-2">

          {/* HOME */}

          <button
            type="button"
            onClick={goHome}
            className={`flex min-w-[60px] flex-col items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold ${
              activeCategory ===
                'All Products' &&
              !search
                ? 'text-[#4f772d]'
                : 'text-gray-500'
            }`}
          >
            <span className="text-xl">
              🏠
            </span>

            <span>
              Home
            </span>
          </button>

          {/* CATEGORIES */}

          <button
            type="button"
            onClick={openCategories}
            className="flex min-w-[60px] flex-col items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-gray-500"
          >
            <span className="text-xl">
              🗂️
            </span>

            <span>
              Categories
            </span>
          </button>

          {/* CART */}

          <button
            type="button"
            onClick={() =>
              setActiveTab(
                'Cart'
              )
            }
            className="relative flex min-w-[60px] flex-col items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-gray-500"
          >
            <span className="text-xl">
              🛒
            </span>

            <span>
              Cart
            </span>

            {Object.values(cart).reduce(
              (total, quantity) =>
                total +
                Number(quantity || 0),
              0
            ) > 0 && (
              <span className="absolute right-1 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#4f772d] px-1 text-[10px] font-bold text-white">
                {Object.values(
                  cart
                ).reduce(
                  (
                    total,
                    quantity
                  ) =>
                    total +
                    Number(
                      quantity ||
                        0
                    ),
                  0
                )}
              </span>
            )}

          </button>

          {/* ORDERS */}

          <button
            type="button"
            onClick={() =>
              setActiveTab(
                'Orders'
              )
            }
            className="flex min-w-[60px] flex-col items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-gray-500"
          >
            <span className="text-xl">
              📦
            </span>

            <span>
              Orders
            </span>
          </button>

          {/* ACCOUNT */}

          <button
            type="button"
            onClick={() =>
              setActiveTab(
                'Account'
              )
            }
            className="flex min-w-[60px] flex-col items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-gray-500"
          >
            <span className="text-xl">
              👤
            </span>

            <span>
              Account
            </span>
          </button>

        </div>

      </nav>

    </main>
  )
}

export default Home