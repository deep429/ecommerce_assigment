const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

// Models
const { Cart, Order } = require('./models');

const app = express();
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/ecom', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});
mongoose.connection.on('connected', () => {
  console.log('MongoDB connected');
});

// Load products from Fake Store API once at startup
let products = [];
const fetchProducts = async () => {
  try {
    // Use global fetch if available (Node 18+); otherwise dynamically import node-fetch
    const fetchFn = (typeof fetch === 'function') ? fetch : (await import('node-fetch')).default;
    const response = await fetchFn('https://fakestoreapi.com/products?limit=10');
    const data = await response.json();
    products = data.map(item => ({
      id: item.id,
      name: item.title,
      price: item.price,
    }));
    console.log('Products loaded successfully');
  } catch (err) {
    console.error('Failed to fetch products from Fake Store API:', err);
  }
};
fetchProducts();

// Helper to save cart to MongoDB
async function saveCartToDB(userId, cart) {
  try {
    let existing = await Cart.findOne({ userId });
    if (existing) {
      existing.items = cart; // overwrite
      await existing.save();
    } else {
      const newCart = new Cart({ userId, items: cart });
      await newCart.save();
    }
    console.log(`Cart saved for user: ${userId}`);
  } catch (err) {
    console.error('Error saving cart to DB:', err);
    throw err;
  }
}

// Helper to convert cart item subdocuments into plain enriched objects
function enrichCartItems(items) {
  if (!Array.isArray(items)) return [];
  return items.map(item => {
    const plain = (item && typeof item.toObject === 'function') ? item.toObject() : { ...item };
    const product = products.find(p => p.id === plain.productId) || { name: 'Unknown Product', price: 0 };
    const qty = Number(plain.qty) || 0;
    const price = Number(product.price) || 0;
    const total = parseFloat((price * qty).toFixed(2));
    return {
      productId: plain.productId,
      qty,
      name: product.name,
      price: parseFloat(price.toFixed(2)),
      total
    };
  });
}

// API: Get products
app.get('/api/products', (req, res) => {
  res.json(products);
});

// API: Add/update cart item
app.post('/api/cart', async (req, res) => {
  try {
    const { productId, qty, userId = 'guest' } = req.body;
    console.log(`Adding to cart - User: ${userId}, Product: ${productId}, Qty: ${qty}`);
    
    let cartDoc = await Cart.findOne({ userId });
    if (!cartDoc) {
      cartDoc = new Cart({ userId, items: [] });
    }
    
    const itemIndex = cartDoc.items.findIndex(i => i.productId === productId);
    if (itemIndex !== -1) {
      cartDoc.items[itemIndex].qty += qty;
    } else {
      cartDoc.items.push({ productId, qty });
    }
    
    await saveCartToDB(userId, cartDoc.items);
    
    const enriched = enrichCartItems(cartDoc.items);
    const total = enriched.reduce((sum, it) => sum + it.total, 0);
    res.json({ items: enriched, total: parseFloat(total.toFixed(2)) });
  } catch (err) {
    console.error('Add to cart error:', err);
    res.status(500).json({ error: 'Failed to add item to cart' });
  }
});

// API: Update cart item quantity
app.put('/api/cart/update', async (req, res) => {
  try {
    const { productId, qty, userId = 'guest' } = req.body;
    console.log(`Updating quantity - User: ${userId}, Product: ${productId}, New Qty: ${qty}`);
    
    let cartDoc = await Cart.findOne({ userId });
    
    if (!cartDoc) {
      return res.status(404).json({ error: 'Cart not found' });
    }
    
    const itemIndex = cartDoc.items.findIndex(i => i.productId === productId);
    if (itemIndex !== -1) {
      if (qty <= 0) {
        // Remove item if quantity is 0 or less
        cartDoc.items.splice(itemIndex, 1);
        console.log(`Item removed from cart: ${productId}`);
      } else {
        // Update quantity
        cartDoc.items[itemIndex].qty = qty;
        console.log(`Quantity updated: ${productId} to ${qty}`);
      }
      
      await saveCartToDB(userId, cartDoc.items);
      
      const enriched = enrichCartItems(cartDoc.items);
      const total = enriched.reduce((sum, it) => sum + it.total, 0);
      res.json({ items: enriched, total: parseFloat(total.toFixed(2)) });
    } else {
      res.status(404).json({ error: 'Item not found in cart' });
    }
  } catch (err) {
    console.error('Update cart error:', err);
    res.status(500).json({ error: 'Failed to update cart' });
  }
});

// API: Remove item
app.delete('/api/cart/:productId', async (req, res) => {
  try {
    const productId = parseInt(req.params.productId);
    const userId = req.query.userId || 'guest';
    
    console.log(`Removing from cart - User: ${userId}, Product: ${productId}`);
    
    let cartDoc = await Cart.findOne({ userId });
    if (cartDoc) {
      const initialLength = cartDoc.items.length;
      cartDoc.items = cartDoc.items.filter(i => i.productId !== productId);
      
      if (cartDoc.items.length < initialLength) {
        await saveCartToDB(userId, cartDoc.items);
        console.log(`Item removed successfully: ${productId}`);
      }
      
      // Return the items array directly for consistent frontend handling
      res.json(cartDoc.items);
    } else {
      res.json([]);
    }
  } catch (err) {
    console.error('Remove item error:', err);
    res.status(500).json({ error: 'Failed to remove item from cart' });
  }
});

// API: Clear cart after checkout
app.delete('/api/cart/clear', async (req, res) => {
  try {
    const userId = req.query.userId || 'guest';
    console.log(`Clearing cart for user: ${userId}`);
    
    let cartDoc = await Cart.findOne({ userId });
    
    if (cartDoc) {
      cartDoc.items = [];
      await cartDoc.save();
      console.log(`Cart cleared for user: ${userId}`);
    }
    
    res.json({ message: 'Cart cleared successfully' });
  } catch (err) {
    console.error('Clear cart error:', err);
    res.status(500).json({ error: 'Failed to clear cart' });
  }
});

// API: Get cart + total
app.get('/api/cart', async (req, res) => {
  try {
    const userId = req.query.userId || 'guest';
    console.log(`Fetching cart for user: ${userId}`);
    
    const cartDoc = await Cart.findOne({ userId });
    const items = cartDoc ? cartDoc.items : [];
    
    console.log(`Found ${items.length} items in cart for user: ${userId}`);
    
    const detailedItems = await Promise.all(items.map(async (item) => {
      // Convert Mongoose subdocument to plain object if necessary
      const plain = (item && typeof item.toObject === 'function') ? item.toObject() : (Array.isArray(item) ? item[0] : { ...item });
      const product = products.find(p => p.id === plain.productId);
      const qty = Number(plain.qty) || 0;
      const price = product ? Number(product.price) || 0 : 0;
      const itemTotal = price * qty;

      // Return a minimal plain object to avoid leaking Mongoose internals
      return {
        productId: plain.productId,
        qty: qty,
        name: product?.name || 'Unknown Product',
        price: parseFloat(price.toFixed(2)),
        total: parseFloat(itemTotal.toFixed(2))
      };
    }));
    
    const total = detailedItems.reduce((sum, i) => sum + i.total, 0);
    
    res.json({ 
      items: detailedItems, 
      total: parseFloat(total.toFixed(2))
    });
  } catch (err) {
    console.error('Get cart error:', err);
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

// API: Checkout - save order in MongoDB
app.post('/api/checkout', async (req, res) => {
  try {
    const { cartItems = [], user, userId = 'guest' } = req.body;
    
    console.log(`Checkout initiated - User: ${userId}, Customer: ${user?.name}`);
    
    if (!user || !user.name) {
      return res.status(400).json({ error: 'User information required for checkout' });
    }
    
    if (!cartItems || cartItems.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }
    
    const totalAmount = cartItems.reduce((sum, item) => sum + (item.total || 0), 0);
    
    console.log(`Creating order with ${cartItems.length} items, Total: $${totalAmount}`);
    
    const order = new Order({
      user,
      cartItems,
      totalAmount: parseFloat(totalAmount.toFixed(2)),
      timestamp: new Date(),
    });
    
    await order.save();
    console.log(`Order saved successfully for ${user.name}`);
    
    // Clear the cart after successful checkout
    let cartDoc = await Cart.findOne({ userId });
    if (cartDoc) {
      cartDoc.items = [];
      await cartDoc.save();
      console.log(`Cart cleared after checkout for user: ${userId}`);
    }
    
    res.json({ 
      message: `Order placed successfully by ${user.name}`, 
      total: totalAmount, 
      timestamp: order.timestamp,
      user: user,
      cartItems: cartItems
    });
    
  } catch (err) {
    console.error('Checkout error:', err);
    res.status(500).json({ error: 'Failed to process checkout' });
  }
});

// API: Get all orders (for testing/admin purposes)
app.get('/api/orders', async (req, res) => {
  try {
    const orders = await Order.find().sort({ timestamp: -1 });
    res.json(orders);
  } catch (err) {
    console.error('Get orders error:', err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// API: Get user's orders
app.get('/api/orders/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    // Since we don't store userId in orders, we'll filter by user email
    const orders = await Order.find({ 'user.email': { $exists: true } }).sort({ timestamp: -1 });
    const userOrders = orders.filter(order => 
      order.user.email && order.user.email.includes('@')
    );
    res.json(userOrders);
  } catch (err) {
    console.error('Get user orders error:', err);
    res.status(500).json({ error: 'Failed to fetch user orders' });
  }
});


// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler - use a catch-all middleware without a path to avoid path-to-regexp errors
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);

});