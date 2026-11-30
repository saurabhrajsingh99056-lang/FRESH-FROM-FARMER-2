
import { useEffect, useState } from 'react'

import Cart from './pages/Cart'
import Home from './pages/Home'
import Orders from './pages/Orders'
import Account from './pages/Account'
import Login from './pages/Login'
import Register from './pages/Register'
import AdminDashboard from './pages/AdminDashboard'
import AdminOrders from './pages/Adminorders'
import AdminDeliveryPincodes from './AdminDeliveryPincodes'

const API_URL = 'http://localhost:5000'

const productDetails = {
  'Fresh Milk': {
    icon: '🥛',
  },
  'Desi Ghee': {
    icon: '🧈',
  },
  'Fresh Paneer': {
    icon: '🧀',
  },
  'Premium Basmati Rice': {
    icon: '🍚',
    oldPrice: 450,
  },
  'Whole Wheat': {
    icon: '🌾',
    oldPrice: 240,
  },
  'Yellow Maize': {
    icon: '🌽',
    oldPrice: 210,
  },
  'Chana Dal': {
    icon: '🫘',
    oldPrice: 120,
  },
}

function getCategory(productName = '') {
  const name = productName.toLowerCase()

  if (
    name.includes('rice') ||
    name.includes('basmati')
  ) {
    return 'Rice'
  }

  if (
    name.includes('wheat') ||
    name.includes('atta')
  ) {
    return 'Wheat'
  }

  if (
    name.includes('maize') ||
    name.includes('corn')
  ) {
    return 'Maize'
  }

  if (
    name.includes('dal') ||
    name.includes('pulse') ||
    name.includes('chana') ||
    name.includes('masoor') ||
    name.includes('moong')
  ) {
    return 'Pulses'
  }

  if (
    name.includes('flour') ||
    name.includes('sattu')
  ) {
    return 'Flour'
  }

  return 'All Products'
}

function App() {
  const [activeTab, setActiveTab] = useState('Home')

  const [products, setProducts] = useState([])

  const [cart, setCart] = useState({})

  const [search, setSearch] = useState('')

  const [activeCategory, setActiveCategory] =
    useState('All Products')

  const [user, setUser] = useState(() => {
    const savedUser =
      localStorage.getItem('user')

    if (!savedUser) {
      return null
    }

    try {
      return JSON.parse(savedUser)
    } catch {
      return null
    }
  })

  // ===============================
  // LOAD PRODUCTS
  // ===============================

  useEffect(() => {
    loadProducts()
  }, [])

  async function loadProducts() {
    try {
      const response = await fetch(
        `${API_URL}/api/products`
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message ||
            'Could not load products.'
        )
      }

      const productList = Array.isArray(data)
        ? data
        : Array.isArray(data.products)
        ? data.products
        : []

      setProducts(productList)

      console.log(
        'Products loaded:',
        productList
      )
    } catch (error) {
      console.error(
        'Load products error:',
        error
      )
    }
  }

  // ===============================
  // CART
  // ===============================

  function updateCart(
    productId,
    quantityChange
  ) {
    setCart((previousCart) => {
      const currentQuantity =
        previousCart[productId] || 0

      const newQuantity =
        currentQuantity + quantityChange

      const updatedCart = {
        ...previousCart,
      }

      if (newQuantity <= 0) {
        delete updatedCart[productId]
      } else {
        updatedCart[productId] =
          newQuantity
      }

      return updatedCart
    })
  }

  // ===============================
  // LOGIN
  // ===============================

  function handleLogin(loginUser) {
    setUser(loginUser)

    localStorage.setItem(
      'user',
      JSON.stringify(loginUser)
    )

    setActiveTab('Account')
  }

  // ===============================
  // REGISTER
  // ===============================

  function handleRegister(
    registerUser
  ) {
    setUser(registerUser)

    localStorage.setItem(
      'user',
      JSON.stringify(registerUser)
    )

    setActiveTab('Account')
  }

  // ===============================
  // LOGOUT
  // ===============================

  function handleLogout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')

    setUser(null)
    setCart({})
    setActiveTab('Login')
  }

  // ===============================
  // PRODUCT DETAILS
  // ===============================

  function getProductDetails(
    product
  ) {
    return (
      productDetails[
        product.productName
      ] || {
        icon: '🌾',
      }
    )
  }

  // ===============================
  // ENRICH PRODUCTS
  // ===============================

  const enrichedProducts =
    products.map((product) => {
      const details =
        getProductDetails(product)

      return {
        ...product,

        category:
          product.category ||
          getCategory(
            product.productName
          ),

        icon: details.icon,

        oldPrice:
          details.oldPrice || null,
      }
    })

  return (
    <div className="min-h-screen bg-[#f7f3ea]">

      {/* =========================
          LOGIN
      ========================= */}

      {activeTab === 'Login' && (
        <Login
          onLogin={handleLogin}
          onRegister={() =>
            setActiveTab('Register')
          }
          onBack={() =>
            setActiveTab('Home')
          }
        />
      )}

      {/* =========================
          REGISTER
      ========================= */}

      {activeTab === 'Register' && (
        <Register
          onLogin={() =>
            setActiveTab('Login')
          }
          onBack={() =>
            setActiveTab('Home')
          }
          onRegister={
            handleRegister
          }
        />
      )}

      {/* =========================
          HOME
      ========================= */}

      {activeTab === 'Home' && (
        <Home
          products={
            enrichedProducts
          }
          cart={cart}
          updateCart={updateCart}
          search={search}
          setSearch={setSearch}
          activeCategory={
            activeCategory
          }
          setActiveCategory={
            setActiveCategory
          }
          setActiveTab={
            setActiveTab
          }
          user={user}
        />
      )}

      {/* =========================
          CART
      ========================= */}

      {activeTab === 'Cart' && (
        <Cart
          products={
            enrichedProducts
          }
          cart={cart}
          updateCart={updateCart}
          setActiveTab={
            setActiveTab
          }
          onContinueShopping={() =>
            setActiveTab('Home')
          }
          onOrderPlaced={() => {
            setCart({})
            setActiveTab('Home')
          }}
        />
      )}

      {/* =========================
          ORDERS
      ========================= */}

      {activeTab === 'Orders' && (
        <Orders
          setActiveTab={
            setActiveTab
          }
        />
      )}

      {/* =========================
          ACCOUNT
      ========================= */}

      {activeTab === 'Account' && (
        <Account
          setActiveTab={
            setActiveTab
          }
          user={user}
          onLogout={
            handleLogout
          }
        />
      )}

      {/* =========================
          ADMIN DASHBOARD
      ========================= */}

      {activeTab === 'Admin' &&
        user?.role === 'admin' && (
          <AdminDashboard
            setActiveTab={
              setActiveTab
            }
          />
        )}

      {/* =========================
          ADMIN ORDERS
      ========================= */}

      {activeTab === 'AdminOrders' &&
        user?.role === 'admin' && (
          <AdminOrders
            setActiveTab={
              setActiveTab
            }
          />
        )}

      {/* =========================
          ADMIN DELIVERY PIN CODES
      ========================= */}

      {activeTab === 'AdminDeliveryPincodes' &&
        user?.role === 'admin' && (
          <AdminDeliveryPincodes
            setActiveTab={
              setActiveTab
            }
          />
        )}

    </div>
  )
}

export default App
