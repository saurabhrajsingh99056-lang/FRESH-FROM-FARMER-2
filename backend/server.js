const express = require('express')
const cors = require('cors')
const path = require('path')
const fs = require('fs')
const multer = require('multer')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { sql, config } = require('./db')
require('dotenv').config()
const crypto = require('crypto')
const nodemailer = require('nodemailer')

const app = express()
const PORT = 5000

app.use(cors())
app.use(express.json())
// ===============================
// GMAIL OTP CONFIGURATION
// ===============================

const emailTransporter =
  process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD
    ? nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_APP_PASSWORD.replace(/\s/g, ''),
        },
      })
    : null
    // ===============================
// OTP HASH FUNCTION
// ===============================

function hashValue(value) {
  return crypto
    .createHash('sha256')
    .update(String(value))
    .digest('hex')
}

// ===============================
// UPLOADS
// ===============================

const uploadsDir = path.join(__dirname, 'uploads')

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

app.use('/uploads', express.static(uploadsDir))

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir)
  },

  filename: function (req, file, cb) {
    const extension = path.extname(file.originalname)

    const filename =
      `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`

    cb(null, filename)
  },
})

const upload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024,
  },

  fileFilter: function (req, file, cb) {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ]

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('Only JPG, PNG and WEBP images are allowed.'))
    }
  },
})

// ===============================
// JWT
// ===============================

const JWT_SECRET =
  process.env.JWT_SECRET || 'fresh-from-farmer-secret-key'

// ===============================
// AUTHENTICATE TOKEN
// ===============================

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization

  const token =
    authHeader &&
    authHeader.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : null

  if (!token) {
    return res.status(401).json({
      message: 'Authentication token required.',
    })
  }

  try {
    const decoded = jwt.verify(
      token,
      JWT_SECRET
    )

    req.user = decoded

    next()
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired token.',
    })
  }
}

// ===============================
// ADMIN AUTHORIZATION
// ===============================

function requireAdmin(req, res, next) {
  if (
    !req.user ||
    req.user.role !== 'admin'
  ) {
    return res.status(403).json({
      message: 'Admin access required.',
    })
  }

  next()
}

// ===============================
// ROOT
// ===============================

app.get('/', (req, res) => {
  res.json({
    message: 'Fresh From Farmer API is running.',
  })
})

// ===============================
// GET PRODUCTS
// PUBLIC
// ===============================

app.get('/api/products', async (req, res) => {
  try {
    const pool = await sql.connect(config)

    const result = await pool.request().query(`
      SELECT
        p.product_id AS id,
        p.product_name AS name,
        p.description,
        p.price,
        p.unit,
        p.stock_quantity AS stockQuantity,
        p.image_url AS imageUrl,
        p.category_id AS categoryId,
        p.is_active AS isActive,
        p.created_at AS createdAt
      FROM Products p
      WHERE p.is_active = 1
      ORDER BY p.product_id DESC
    `)

    res.json(result.recordset)
  } catch (error) {
    console.error('Get products error:', error)

    res.status(500).json({
      message: 'Could not load products.',
    })
  }
})

// ===============================
// ADD PRODUCT
// ADMIN ONLY
// ===============================

app.post(
  '/api/products',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const {
        productName,
        description,
        price,
        unit,
        stockQuantity,
        categoryId,
      } = req.body

      if (
        !productName ||
        price === undefined ||
        price === '' ||
        !unit ||
        stockQuantity === undefined ||
        stockQuantity === '' ||
        !categoryId
      ) {
        return res.status(400).json({
          message: 'Please fill all required fields.',
        })
      }

      if (
        Number(price) < 0 ||
        Number(stockQuantity) < 0
      ) {
        return res.status(400).json({
          message: 'Price and stock cannot be negative.',
        })
      }

      const pool = await sql.connect(config)

      const result = await pool
        .request()
        .input(
          'productName',
          sql.NVarChar(255),
          productName
        )
        .input(
          'description',
          sql.NVarChar(sql.MAX),
          description || ''
        )
        .input(
          'price',
          sql.Decimal(10, 2),
          Number(price)
        )
        .input(
          'unit',
          sql.NVarChar(50),
          unit
        )
        .input(
          'stockQuantity',
          sql.Decimal(10, 2),
          Number(stockQuantity)
        )
        .input(
          'categoryId',
          sql.Int,
          Number(categoryId)
        )
        .query(`
          INSERT INTO Products
          (
            farmer_id,
            category_id,
            product_name,
            description,
            price,
            unit,
            stock_quantity,
            image_url,
            is_active
          )
          OUTPUT
            INSERTED.product_id AS id,
            INSERTED.product_name AS name,
            INSERTED.description,
            INSERTED.price,
            INSERTED.unit,
            INSERTED.stock_quantity AS stockQuantity,
            INSERTED.image_url AS imageUrl,
            INSERTED.category_id AS categoryId,
            INSERTED.is_active AS isActive,
            INSERTED.created_at AS createdAt
          VALUES
          (
            NULL,
            @categoryId,
            @productName,
            @description,
            @price,
            @unit,
            @stockQuantity,
            NULL,
            1
          )
        `)

      res.status(201).json({
        message: 'Product added successfully.',
        product: result.recordset[0],
      })
    } catch (error) {
      console.error('Add product error:', error)

      res.status(500).json({
        message: 'Could not add product.',
      })
    }
  }
)

// ===============================
// UPDATE PRODUCT
// ADMIN ONLY
// ===============================

app.put(
  '/api/products/:id',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const productId = Number(req.params.id)

      const {
        productName,
        description,
        price,
        unit,
        stockQuantity,
        categoryId,
      } = req.body

      if (!productId) {
        return res.status(400).json({
          message: 'Invalid product ID.',
        })
      }

      if (
        !productName ||
        price === undefined ||
        price === '' ||
        !unit ||
        stockQuantity === undefined ||
        stockQuantity === '' ||
        !categoryId
      ) {
        return res.status(400).json({
          message: 'Please fill all required fields.',
        })
      }

      if (
        Number(price) < 0 ||
        Number(stockQuantity) < 0
      ) {
        return res.status(400).json({
          message: 'Price and stock cannot be negative.',
        })
      }

      const pool = await sql.connect(config)

      const result = await pool
        .request()
        .input(
          'productId',
          sql.Int,
          productId
        )
        .input(
          'productName',
          sql.NVarChar(255),
          productName
        )
        .input(
          'description',
          sql.NVarChar(sql.MAX),
          description || ''
        )
        .input(
          'price',
          sql.Decimal(10, 2),
          Number(price)
        )
        .input(
          'unit',
          sql.NVarChar(50),
          unit
        )
        .input(
          'stockQuantity',
          sql.Decimal(10, 2),
          Number(stockQuantity)
        )
        .input(
          'categoryId',
          sql.Int,
          Number(categoryId)
        )
        .query(`
          UPDATE Products
          SET
            product_name = @productName,
            description = @description,
            price = @price,
            unit = @unit,
            stock_quantity = @stockQuantity,
            category_id = @categoryId
          WHERE product_id = @productId
        `)

      if (result.rowsAffected[0] === 0) {
        return res.status(404).json({
          message: 'Product not found.',
        })
      }

      res.json({
        message: 'Product updated successfully.',
      })
    } catch (error) {
      console.error('Update product error:', error)

      res.status(500).json({
        message: 'Could not update product.',
      })
    }
  }
)

// ===============================
// UPLOAD PRODUCT PHOTO
// ADMIN ONLY
// ===============================

app.post(
  '/api/upload',
  authenticateToken,
  requireAdmin,
  upload.single('photo'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: 'No photo selected.',
        })
      }

      const photoUrl =
        `/uploads/${req.file.filename}`

      res.status(201).json({
        message: 'Photo uploaded successfully.',
        photoUrl,
      })
    } catch (error) {
      console.error('Photo upload error:', error)

      res.status(500).json({
        message: 'Photo upload failed.',
      })
    }
  }
)

// ===============================
// SAVE PRODUCT PHOTO
// ADMIN ONLY
// ===============================

app.put(
  '/api/products/:id/image',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const productId = Number(req.params.id)
      const { imageUrl } = req.body

      if (!productId || !imageUrl) {
        return res.status(400).json({
          message:
            'Product ID and image URL are required.',
        })
      }

      const pool = await sql.connect(config)

      const result = await pool
        .request()
        .input(
          'productId',
          sql.Int,
          productId
        )
        .input(
          'imageUrl',
          sql.NVarChar(500),
          imageUrl
        )
        .query(`
          UPDATE Products
          SET image_url = @imageUrl
          WHERE product_id = @productId
        `)

      if (result.rowsAffected[0] === 0) {
        return res.status(404).json({
          message: 'Product not found.',
        })
      }

      res.json({
        message:
          'Product photo saved successfully.',
        imageUrl,
      })
    } catch (error) {
      console.error(
        'Save product image error:',
        error
      )

      res.status(500).json({
        message:
          'Could not save product photo.',
      })
    }
  }
)

// ===============================
// REGISTER
// ===============================

app.post('/api/register', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
    } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({
        message:
          'Name, email and password are required.',
      })
    }

    const pool = await sql.connect(config)

    const existingUser = await pool
      .request()
      .input(
        'email',
        sql.NVarChar(255),
        email
      )
      .query(`
        SELECT user_id
        FROM Users
        WHERE email = @email
      `)

    if (existingUser.recordset.length > 0) {
      return res.status(409).json({
        message:
          'An account with this email already exists.',
      })
    }

    const passwordHash =
      await bcrypt.hash(password, 10)

    const result = await pool
      .request()
      .input(
        'fullName',
        sql.NVarChar(255),
        name
      )
      .input(
        'email',
        sql.NVarChar(255),
        email
      )
      .input(
        'passwordHash',
        sql.NVarChar(255),
        passwordHash
      )
      .input(
        'phone',
        sql.NVarChar(20),
        phone || null
      )
      .query(`
        INSERT INTO Users
        (
          full_name,
          email,
          password_hash,
          phone,
          role
        )
        OUTPUT
          INSERTED.user_id AS userId,
          INSERTED.full_name AS name,
          INSERTED.email,
          INSERTED.phone,
          INSERTED.role
        VALUES
        (
          @fullName,
          @email,
          @passwordHash,
          @phone,
          'customer'
        )
      `)

    const user = result.recordset[0]

    const token = jwt.sign(
      {
        userId: user.userId,
        email: user.email,
        role: user.role,
      },
      JWT_SECRET,
      {
        expiresIn: '7d',
      }
    )

    res.status(201).json({
      message: 'Registration successful.',
      token,
      user,
    })
  } catch (error) {
    console.error('Register error:', error)

    res.status(500).json({
      message: 'Registration failed.',
    })
  }
})

// ===============================
// LOGIN
// ===============================

app.post('/api/login', async (req, res) => {
  try {
    const {
      email,
      password,
    } = req.body

    if (!email || !password) {
      return res.status(400).json({
        message:
          'Email and password are required.',
      })
    }

    const pool = await sql.connect(config)

    const result = await pool
      .request()
      .input(
        'email',
        sql.NVarChar(255),
        email
      )
      .query(`
        SELECT
          user_id AS userId,
          full_name AS name,
          email,
          password_hash AS passwordHash,
          phone,
          role
        FROM Users
        WHERE email = @email
      `)

    if (result.recordset.length === 0) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      })
    }

    const user = result.recordset[0]

    const passwordMatch =
      await bcrypt.compare(
        password,
        user.passwordHash
      )

    if (!passwordMatch) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      })
    }

    delete user.passwordHash

    const token = jwt.sign(
      {
        userId: user.userId,
        email: user.email,
        role: user.role,
      },
      JWT_SECRET,
      {
        expiresIn: '7d',
      }
    )

    res.json({
      message: 'Login successful.',
      token,
      user,
    })
  } catch (error) {
    console.error('Login error:', error)

    res.status(500).json({
      message: 'Login failed.',
    })
  }
})

// ===============================
// GET USER ADDRESS
// LOGIN REQUIRED
// ===============================

app.get(
  '/api/user/address',
  authenticateToken,
  async (req, res) => {
    try {
      const pool = await sql.connect(config)

      const result = await pool
        .request()
        .input(
          'userId',
          sql.Int,
          req.user.userId
        )
        .query(`
          SELECT
            address,
            city,
            state,
            pincode
          FROM Users
          WHERE user_id = @userId
        `)

      if (result.recordset.length === 0) {
        return res.status(404).json({
          message: 'User not found.',
        })
      }

      res.json({
        address: result.recordset[0],
      })
    } catch (error) {
      console.error(
        'Get address error:',
        error
      )

      res.status(500).json({
        message:
          'Could not load address.',
      })
    }
  }
)

// ===============================
// UPDATE USER ADDRESS
// LOGIN REQUIRED
// ===============================

app.put(
  '/api/user/address',
  authenticateToken,
  async (req, res) => {
    try {
      const {
        address,
        city,
        state,
        pincode,
      } = req.body

      if (
        !address ||
        !city ||
        !state ||
        !pincode
      ) {
        return res.status(400).json({
          message:
            'Address, city, state and pincode are required.',
        })
      }

      if (
        !/^\d{6}$/.test(
          String(pincode)
        )
      ) {
        return res.status(400).json({
          message:
            'Pincode must be exactly 6 digits.',
        })
      }

      const pool = await sql.connect(config)

      await pool
        .request()
        .input(
          'userId',
          sql.Int,
          req.user.userId
        )
        .input(
          'address',
          sql.NVarChar(1000),
          address
        )
        .input(
          'city',
          sql.NVarChar(100),
          city
        )
        .input(
          'state',
          sql.NVarChar(100),
          state
        )
        .input(
          'pincode',
          sql.NVarChar(10),
          pincode
        )
        .query(`
          UPDATE Users
          SET
            address = @address,
            city = @city,
            state = @state,
            pincode = @pincode
          WHERE user_id = @userId
        `)

      res.json({
        message:
          'Address saved successfully.',
      })
    } catch (error) {
      console.error(
        'Update address error:',
        error
      )

      res.status(500).json({
        message:
          'Could not save address.',
      })
    }
  }
)

// ===============================
// CREATE ORDER
// LOGIN REQUIRED
// ===============================

app.post(
  '/api/orders',
  authenticateToken,
  async (req, res) => {
    const pool = await sql.connect(config)

    const transaction =
      new sql.Transaction(pool)

    try {
      const {
        items,
        shippingAddress,
        paymentMethod,
      } = req.body

      // ===============================
      // BASIC VALIDATION
      // ===============================

      if (
        !Array.isArray(items) ||
        items.length === 0
      ) {
        return res.status(400).json({
          message:
            'Order must contain at least one item.',
        })
      }

      if (!shippingAddress) {
        return res.status(400).json({
          message:
            'Shipping address is required.',
        })
      }

      if (!paymentMethod) {
        return res.status(400).json({
          message:
            'Payment method is required.',
        })
      }

      // ===============================
      // DELIVERY PIN VALIDATION
      // ===============================

      let shippingAddressObject

      try {
        shippingAddressObject =
          typeof shippingAddress === 'string'
            ? JSON.parse(shippingAddress)
            : shippingAddress
      } catch (error) {
        return res.status(400).json({
          message:
            'Invalid shipping address format.',
        })
      }

      const deliveryPincode =
        String(
          shippingAddressObject.pincode || ''
        ).trim()

      if (
        !/^\d{6}$/.test(
          deliveryPincode
        )
      ) {
        return res.status(400).json({
          message:
            'Please enter a valid 6-digit delivery PIN code.',
        })
      }

      // ===============================
      // CHECK ACTIVE DELIVERY PIN
      // ===============================

      const pinResult =
        await pool
          .request()
          .input(
            'pincode',
            sql.NVarChar(10),
            deliveryPincode
          )
          .query(`
            SELECT
              pincode_id
            FROM DeliveryPincodes
            WHERE
              pincode = @pincode
              AND is_active = 1
          `)

      if (
        pinResult.recordset.length === 0
      ) {
        return res.status(400).json({
          message:
            'Sorry, delivery is not available at this PIN code.',
        })
      }

      // ===============================
      // START TRANSACTION
      // ===============================

      await transaction.begin()

      let totalAmount = 0

      const orderItems = []

      // ===============================
      // CHECK PRODUCTS AND STOCK
      // ===============================

      for (const item of items) {
        const productId =
          Number(item.productId)

        const quantity =
          Number(item.quantity)

        if (
          !productId ||
          !quantity ||
          quantity <= 0
        ) {
          throw new Error(
            'Invalid product or quantity.'
          )
        }

        const productResult =
          await transaction
            .request()
            .input(
              'productId',
              sql.Int,
              productId
            )
            .query(`
              SELECT
                product_id,
                product_name,
                price,
                stock_quantity
              FROM Products
              WHERE
                product_id = @productId
                AND is_active = 1
            `)

        if (
          productResult.recordset.length === 0
        ) {
          throw new Error(
            `Product ${productId} not found.`
          )
        }

        const product =
          productResult.recordset[0]

        if (
          Number(
            product.stock_quantity
          ) < quantity
        ) {
          throw new Error(
            `${product.product_name} does not have enough stock.`
          )
        }

        const itemTotal =
          Number(product.price) *
          quantity

        totalAmount += itemTotal

        orderItems.push({
          productId:
            product.product_id,

          quantity,

          priceAtPurchase:
            Number(product.price),
        })
      }

      // ===============================
      // CREATE ORDER
      // ===============================

      const orderResult =
        await transaction
          .request()
          .input(
            'userId',
            sql.Int,
            req.user.userId
          )
          .input(
            'totalAmount',
            sql.Decimal(12, 2),
            totalAmount
          )
          .input(
            'orderStatus',
            sql.NVarChar(60),
            'Placed'
          )
          .input(
            'paymentMethod',
            sql.NVarChar(60),
            paymentMethod
          )
          .input(
            'paymentStatus',
            sql.NVarChar(60),
            'Pending'
          )
          .input(
            'shippingAddress',
            sql.NVarChar(1000),
            shippingAddress
          )
          .query(`
            INSERT INTO Orders
            (
              user_id,
              total_amount,
              order_status,
              payment_method,
              payment_status,
              shipping_address,
              order_date
            )
            OUTPUT
              INSERTED.order_id AS orderId
            VALUES
            (
              @userId,
              @totalAmount,
              @orderStatus,
              @paymentMethod,
              @paymentStatus,
              @shippingAddress,
              SYSUTCDATETIME()
            )
          `)

      const orderId =
        orderResult.recordset[0].orderId

      // ===============================
      // INSERT ORDER ITEMS
      // AND UPDATE STOCK
      // ===============================

      for (const item of orderItems) {
        await transaction
          .request()
          .input(
            'orderId',
            sql.Int,
            orderId
          )
          .input(
            'productId',
            sql.Int,
            item.productId
          )
          .input(
            'quantity',
            sql.Decimal(10, 2),
            item.quantity
          )
          .input(
            'priceAtPurchase',
            sql.Decimal(10, 2),
            item.priceAtPurchase
          )
          .query(`
            INSERT INTO OrderItems
            (
              order_id,
              product_id,
              quantity,
              price_at_purchase
            )
            VALUES
            (
              @orderId,
              @productId,
              @quantity,
              @priceAtPurchase
            )
          `)

        await transaction
          .request()
          .input(
            'productId',
            sql.Int,
            item.productId
          )
          .input(
            'quantity',
            sql.Decimal(10, 2),
            item.quantity
          )
          .query(`
            UPDATE Products
            SET
              stock_quantity =
                stock_quantity - @quantity
            WHERE product_id = @productId
          `)
      }

      // ===============================
      // COMMIT
      // ===============================

      await transaction.commit()

      res.status(201).json({
        message:
          'Order placed successfully.',
        orderId,
        totalAmount,
      })
    } catch (error) {
      try {
        await transaction.rollback()
      } catch (rollbackError) {
        console.error(
          'Rollback error:',
          rollbackError
        )
      }

      console.error(
        'Create order error:',
        error
      )

      res.status(500).json({
        message:
          error.message ||
          'Could not place order.',
      })
    }
  }
)

// ===============================
// GET ORDERS
// LOGIN REQUIRED
// ===============================

app.get(
  '/api/orders',
  authenticateToken,
  async (req, res) => {
    try {
      const pool = await sql.connect(config)

      const ordersResult =
        await pool
          .request()
          .input(
            'userId',
            sql.Int,
            req.user.userId
          )
          .query(`
            SELECT
              order_id AS orderId,
              total_amount AS totalAmount,
              order_status AS orderStatus,
              payment_method AS paymentMethod,
              payment_status AS paymentStatus,
              shipping_address AS shippingAddress,
              order_date AT TIME ZONE 'UTC' AS orderDate
            FROM Orders
            WHERE user_id = @userId
            ORDER BY order_date DESC
          `)

      const orders =
        ordersResult.recordset

      for (const order of orders) {
        const itemsResult =
          await pool
            .request()
            .input(
              'orderId',
              sql.Int,
              order.orderId
            )
            .query(`
              SELECT
                oi.order_item_id AS orderItemId,
                oi.product_id AS productId,
                oi.quantity,
                oi.price_at_purchase AS priceAtPurchase,
                p.product_name AS productName,
                p.unit,
                p.image_url AS imageUrl
              FROM OrderItems oi
              INNER JOIN Products p
                ON p.product_id = oi.product_id
              WHERE oi.order_id = @orderId
            `)

        order.items =
          itemsResult.recordset
      }

      res.json({
        orders,
      })
    } catch (error) {
      console.error(
        'Get orders error:',
        error
      )

      res.status(500).json({
        message:
          'Could not load orders.',
      })
    }
  }
)

// ===============================
// GET ALL CUSTOMER ORDERS
// ADMIN ONLY
// ===============================

app.get(
  '/api/admin/orders',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const pool = await sql.connect(config)

      const ordersResult =
        await pool
          .request()
          .query(`
            SELECT
              o.order_id AS orderId,
              o.user_id AS userId,
              u.full_name AS customerName,
              u.email AS customerEmail,
              u.phone AS customerPhone,
              o.total_amount AS totalAmount,
              o.order_status AS orderStatus,
              o.payment_method AS paymentMethod,
              o.payment_status AS paymentStatus,
              o.shipping_address AS shippingAddress,
              o.order_date AT TIME ZONE 'UTC' AS orderDate
            FROM Orders o
            INNER JOIN Users u
              ON u.user_id = o.user_id
            ORDER BY o.order_date DESC
          `)

      const orders =
        ordersResult.recordset

      for (const order of orders) {
        const itemsResult =
          await pool
            .request()
            .input(
              'orderId',
              sql.Int,
              order.orderId
            )
            .query(`
              SELECT
                oi.order_item_id AS orderItemId,
                oi.product_id AS productId,
                oi.quantity,
                oi.price_at_purchase AS priceAtPurchase,
                p.product_name AS productName,
                p.unit,
                p.image_url AS imageUrl
              FROM OrderItems oi
              INNER JOIN Products p
                ON p.product_id = oi.product_id
              WHERE oi.order_id = @orderId
            `)

        order.items =
          itemsResult.recordset
      }

      res.json({
        orders,
      })
    } catch (error) {
      console.error(
        'Get admin orders error:',
        error
      )

      res.status(500).json({
        message:
          'Could not load customer orders.',
      })
    }
  }
)

// ===============================
// ADMIN SALES & ORDER STATS
// ADMIN ONLY
// ===============================

app.get(
  '/api/admin/stats',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const pool = await sql.connect(config)

      const orderStatsResult =
        await pool.request().query(`
          SELECT
            COUNT(*) AS totalOrders,

            ISNULL(
              SUM(
                CASE
                  WHEN order_status NOT IN ('Cancelled')
                  THEN total_amount
                  ELSE 0
                END
              ),
              0
            ) AS totalSales,

            SUM(
              CASE
                WHEN order_status IN ('Placed', 'Pending')
                THEN 1
                ELSE 0
              END
            ) AS pendingOrders,

            SUM(
              CASE
                WHEN order_status = 'Confirmed'
                THEN 1
                ELSE 0
              END
            ) AS confirmedOrders,

            SUM(
              CASE
                WHEN order_status = 'Packed'
                THEN 1
                ELSE 0
              END
            ) AS packedOrders,

            SUM(
              CASE
                WHEN order_status = 'Shipped'
                THEN 1
                ELSE 0
              END
            ) AS shippedOrders,

            SUM(
              CASE
                WHEN order_status = 'Delivered'
                THEN 1
                ELSE 0
              END
            ) AS deliveredOrders,

            SUM(
              CASE
                WHEN order_status = 'Cancelled'
                THEN 1
                ELSE 0
              END
            ) AS cancelledOrders

          FROM Orders
        `)

      const recentOrdersResult =
        await pool.request().query(`
          SELECT TOP 5
            o.order_id AS orderId,
            u.full_name AS customerName,
            o.total_amount AS totalAmount,
            o.order_status AS orderStatus,
            o.payment_method AS paymentMethod,
            o.payment_status AS paymentStatus,
            o.order_date AT TIME ZONE 'UTC' AS orderDate
          FROM Orders o
          INNER JOIN Users u
            ON u.user_id = o.user_id
          ORDER BY o.order_date DESC
        `)

      const stats =
        orderStatsResult.recordset[0]

      res.json({
        stats: {
          totalOrders:
            Number(stats.totalOrders || 0),

          totalSales:
            Number(stats.totalSales || 0),

          pendingOrders:
            Number(stats.pendingOrders || 0),

          confirmedOrders:
            Number(stats.confirmedOrders || 0),

          packedOrders:
            Number(stats.packedOrders || 0),

          shippedOrders:
            Number(stats.shippedOrders || 0),

          deliveredOrders:
            Number(stats.deliveredOrders || 0),

          cancelledOrders:
            Number(stats.cancelledOrders || 0),
        },

        recentOrders:
          recentOrdersResult.recordset,
      })
    } catch (error) {
      console.error(
        'Get admin stats error:',
        error
      )

      res.status(500).json({
        message:
          'Could not load admin statistics.',
      })
    }
  }
)

// ===============================
// UPDATE ORDER STATUS
// ADMIN ONLY
// ===============================

app.put(
  '/api/admin/orders/:orderId/status',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const orderId =
        Number(req.params.orderId)

      const { orderStatus } = req.body

      const allowedStatuses = [
        'Pending',
        'Confirmed',
        'Packed',
        'Shipped',
        'Delivered',
        'Cancelled',
      ]

      if (
        !orderId ||
        !orderStatus
      ) {
        return res.status(400).json({
          message:
            'Order ID and order status are required.',
        })
      }

      if (
        !allowedStatuses.includes(
          orderStatus
        )
      ) {
        return res.status(400).json({
          message:
            'Invalid order status.',
        })
      }

      const pool =
        await sql.connect(config)

      const result =
        await pool
          .request()
          .input(
            'orderId',
            sql.Int,
            orderId
          )
          .input(
            'orderStatus',
            sql.NVarChar(60),
            orderStatus
          )
          .query(`
            UPDATE Orders
            SET
              order_status = @orderStatus
            WHERE order_id = @orderId
          `)

      if (
        result.rowsAffected[0] === 0
      ) {
        return res.status(404).json({
          message:
            'Order not found.',
        })
      }

      res.json({
        message:
          'Order status updated successfully.',
        orderId,
        orderStatus,
      })
    } catch (error) {
      console.error(
        'Update order status error:',
        error
      )

      res.status(500).json({
        message:
          'Could not update order status.',
      })
    }
  }
)

// ===============================
// GET DELIVERY PIN CODES
// ADMIN ONLY
// ===============================

app.get(
  '/api/admin/delivery-pincodes',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const pool =
        await sql.connect(config)

      const result =
        await pool
          .request()
          .query(`
            SELECT
              pincode_id AS pincodeId,
              pincode,
              is_active AS isActive,
              created_at AS createdAt
            FROM DeliveryPincodes
            ORDER BY pincode_id DESC
          `)

      res.json({
        pincodes:
          result.recordset,
      })
    } catch (error) {
      console.error(
        'Get delivery pincodes error:',
        error
      )

      res.status(500).json({
        message:
          'Could not load delivery PIN codes.',
      })
    }
  }
)

// ===============================
// ADD DELIVERY PIN CODE
// ADMIN ONLY
// ===============================

app.post(
  '/api/admin/delivery-pincodes',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { pincode } =
        req.body

      if (!pincode) {
        return res.status(400).json({
          message:
            'PIN code is required.',
        })
      }

      const cleanPincode =
        String(pincode).trim()

      if (
        !/^\d{6}$/.test(
          cleanPincode
        )
      ) {
        return res.status(400).json({
          message:
            'PIN code must be exactly 6 digits.',
        })
      }

      const pool =
        await sql.connect(config)

      const existing =
        await pool
          .request()
          .input(
            'pincode',
            sql.NVarChar(10),
            cleanPincode
          )
          .query(`
            SELECT
              pincode_id,
              is_active
            FROM DeliveryPincodes
            WHERE pincode = @pincode
          `)

      if (
        existing.recordset.length > 0
      ) {
        return res.status(409).json({
          message:
            'This PIN code already exists.',
        })
      }

      const result =
        await pool
          .request()
          .input(
            'pincode',
            sql.NVarChar(10),
            cleanPincode
          )
          .query(`
            INSERT INTO DeliveryPincodes
            (
              pincode,
              is_active
            )
            OUTPUT
              INSERTED.pincode_id AS pincodeId,
              INSERTED.pincode,
              INSERTED.is_active AS isActive,
              INSERTED.created_at AS createdAt
            VALUES
            (
              @pincode,
              1
            )
          `)

      res.status(201).json({
        message:
          'Delivery PIN code added successfully.',
        pincode:
          result.recordset[0],
      })
    } catch (error) {
      console.error(
        'Add delivery pincode error:',
        error
      )

      res.status(500).json({
        message:
          'Could not add delivery PIN code.',
      })
    }
  }
)

// ===============================
// UPDATE DELIVERY PIN CODE
// ADMIN ONLY
// ===============================

app.put(
  '/api/admin/delivery-pincodes/:id',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const pincodeId =
        Number(req.params.id)

      const {
        pincode,
        isActive,
      } = req.body

      if (!pincodeId) {
        return res.status(400).json({
          message:
            'Invalid PIN code ID.',
        })
      }

      const cleanPincode =
        String(pincode || '').trim()

      if (
        !/^\d{6}$/.test(
          cleanPincode
        )
      ) {
        return res.status(400).json({
          message:
            'PIN code must be exactly 6 digits.',
        })
      }

      if (
        typeof isActive !== 'boolean'
      ) {
        return res.status(400).json({
          message:
            'isActive must be true or false.',
        })
      }

      const pool =
        await sql.connect(config)

      const existing =
        await pool
          .request()
          .input(
            'pincode',
            sql.NVarChar(10),
            cleanPincode
          )
          .input(
            'pincodeId',
            sql.Int,
            pincodeId
          )
          .query(`
            SELECT
              pincode_id
            FROM DeliveryPincodes
            WHERE
              pincode = @pincode
              AND pincode_id <> @pincodeId
          `)

      if (
        existing.recordset.length > 0
      ) {
        return res.status(409).json({
          message:
            'Another PIN code with this number already exists.',
        })
      }

      const result =
        await pool
          .request()
          .input(
            'pincodeId',
            sql.Int,
            pincodeId
          )
          .input(
            'pincode',
            sql.NVarChar(10),
            cleanPincode
          )
          .input(
            'isActive',
            sql.Bit,
            isActive
          )
          .query(`
            UPDATE DeliveryPincodes
            SET
              pincode = @pincode,
              is_active = @isActive
            WHERE
              pincode_id = @pincodeId
          `)

      if (
        result.rowsAffected[0] === 0
      ) {
        return res.status(404).json({
          message:
            'Delivery PIN code not found.',
        })
      }

      res.json({
        message:
          'Delivery PIN code updated successfully.',
      })
    } catch (error) {
      console.error(
        'Update delivery pincode error:',
        error
      )

      res.status(500).json({
        message:
          'Could not update delivery PIN code.',
      })
    }
  }
)

// ===============================
// DELETE DELIVERY PIN CODE
// ADMIN ONLY
// ===============================

app.delete(
  '/api/admin/delivery-pincodes/:id',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const pincodeId =
        Number(req.params.id)

      if (!pincodeId) {
        return res.status(400).json({
          message:
            'Invalid PIN code ID.',
        })
      }

      const pool =
        await sql.connect(config)

      const result =
        await pool
          .request()
          .input(
            'pincodeId',
            sql.Int,
            pincodeId
          )
          .query(`
            DELETE FROM DeliveryPincodes
            WHERE pincode_id = @pincodeId
          `)

      if (
        result.rowsAffected[0] === 0
      ) {
        return res.status(404).json({
          message:
            'Delivery PIN code not found.',
        })
      }

      res.json({
        message:
          'Delivery PIN code deleted successfully.',
      })
    } catch (error) {
      console.error(
        'Delete delivery pincode error:',
        error
      )

      res.status(500).json({
        message:
          'Could not delete delivery PIN code.',
      })
    }
  }
)

// ===============================
// GLOBAL ERROR HANDLER
// ===============================

app.use(
  (error, req, res, next) => {
    console.error(
      'Server error:',
      error
    )

    if (
      error instanceof
      multer.MulterError
    ) {
      return res.status(400).json({
        message:
          error.message ||
          'File upload error.',
      })
    }

    res.status(500).json({
      message:
        error.message ||
        'Something went wrong.',
    })
  }
)

// ===============================
// START SERVER
// ===============================
// ==========================================
// FORGOT PASSWORD - SEND OTP
// ==========================================

app.post('/api/forgot-password', async (req, res) => {
  try {
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase()

    if (!email) {
      return res.status(400).json({
        message: 'Email is required.'
      })
    }

    if (!emailTransporter) {
      return res.status(500).json({
        message: 'Email service is not configured.'
      })
    }

    const pool = await sql.connect(config)

    const userResult = await pool.request()
      .input('email', sql.NVarChar(255), email)
      .query(`
        SELECT TOP 1 email
        FROM Users
        WHERE LOWER(email) = @email
      `)

    // Do not reveal whether an account exists.
    if (userResult.recordset.length === 0) {
      return res.json({
        message: 'If this email is registered, an OTP has been sent.'
      })
    }

    const otp = crypto.randomInt(100000, 1000000).toString()
    const otpHash = hashValue(otp)

    await pool.request()
      .input('email', sql.NVarChar(255), email)
      .input('otpHash', sql.Char(64), otpHash)
      .query(`
        INSERT INTO PasswordResetOTPs
        (email, otp_hash, expires_at, is_used)
        VALUES
        (
          @email,
          @otpHash,
          DATEADD(MINUTE, 5, SYSUTCDATETIME()),
          0
        )
      `)

    await emailTransporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Fresh From Farmer - Password Reset OTP',
      text: `Your password reset OTP is ${otp}. It is valid for 5 minutes. Do not share this OTP with anyone.`
    })

    res.json({
      message: 'If this email is registered, an OTP has been sent.'
    })

  } catch (error) {
    console.error('Forgot password error:', error)

    res.status(500).json({
      message: 'Unable to send OTP. Please try again.'
    })
  }
})
// ==========================================
// VERIFY PASSWORD RESET OTP
// ==========================================

app.post('/api/verify-reset-otp', async (req, res) => {
  try {
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase()

    const otp = String(req.body.otp || '').trim()

    if (!email || !otp) {
      return res.status(400).json({
        message: 'Email and OTP are required.'
      })
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        message: 'Invalid OTP.'
      })
    }

    const pool = await sql.connect(config)

    const result = await pool.request()
      .input('email', sql.NVarChar(255), email)
      .input('otpHash', sql.Char(64), hashValue(otp))
      .query(`
        SELECT TOP 1 reset_id
        FROM PasswordResetOTPs
        WHERE email = @email
          AND otp_hash = @otpHash
          AND is_used = 0
          AND expires_at > SYSUTCDATETIME()
        ORDER BY created_at DESC
      `)

    if (result.recordset.length === 0) {
      return res.status(400).json({
        message: 'Invalid or expired OTP.'
      })
    }

    const resetId = result.recordset[0].reset_id

    await pool.request()
      .input('resetId', sql.Int, resetId)
      .query(`
        UPDATE PasswordResetOTPs
        SET is_used = 1
        WHERE reset_id = @resetId
      `)

    const resetToken = jwt.sign(
      {
        email,
        purpose: 'password-reset'
      },
      JWT_SECRET,
      {
        expiresIn: '10m'
      }
    )

    res.json({
      message: 'OTP verified successfully.',
      resetToken
    })

  } catch (error) {
    console.error('OTP verification error:', error)

    res.status(500).json({
      message: 'OTP verification failed.'
    })
  }
})
// ==========================================
// RESET PASSWORD
// ==========================================

app.post('/api/reset-password', async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body

    if (!resetToken || !newPassword) {
      return res.status(400).json({
        message: 'Reset token and new password are required.'
      })
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters long.'
      })
    }

    let decoded

    try {
      decoded = jwt.verify(resetToken, JWT_SECRET)
    } catch (error) {
      return res.status(400).json({
        message: 'Invalid or expired reset token.'
      })
    }

    if (decoded.purpose !== 'password-reset') {
      return res.status(400).json({
        message: 'Invalid reset token.'
      })
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10)

    const pool = await sql.connect(config)

    const result = await pool.request()
      .input('email', sql.NVarChar(255), decoded.email)
      .input('password', sql.NVarChar(255), hashedPassword)
      .query(`
        UPDATE Users
        SET password_hash = @password
        WHERE LOWER(email) = LOWER(@email)
      `)

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({
        message: 'User not found.'
      })
    }

    res.json({
      message: 'Password reset successfully. Please login with your new password.'
    })

  } catch (error) {
    console.error('Reset password error:', error)

    res.status(500).json({
      message: 'Unable to reset password.'
    })
  }
})
app.listen(PORT, () => {
  console.log(
    `Fresh From Farmer backend running on http://localhost:${PORT}`
  )
})