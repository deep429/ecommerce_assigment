const mongoose = require('mongoose');

const CartItemSchema = new mongoose.Schema({
  productId: Number,
  qty: Number,
});

const CartSchema = new mongoose.Schema({
  userId: String,
  items: [CartItemSchema],
  createdAt: { type: Date, default: Date.now }
});

const OrderSchema = new mongoose.Schema({
  user: {
    name: String,
    email: String,
  },
  cartItems: [ {
    productId: Number,
    name: String,
    price: Number,
    qty: Number,
    total: Number
  } ],
  totalAmount: Number,
  timestamp: { type: Date, default: Date.now }
});

const Cart = mongoose.model('Cart', CartSchema);
const Order = mongoose.model('Order', OrderSchema);

module.exports = { Cart, Order };
