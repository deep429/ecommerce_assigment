import React, { useState, useEffect } from 'react';
import ProductGrid from './frontend/ProductGrid';
import Cart from './frontend/Cart';
import CheckoutForm from './frontend/CheckoutForm';
import UserSelector from './frontend/UserSelector';
import 'bootstrap/dist/css/bootstrap.min.css';

function App() {
  const [products, setProducts] = useState([]);
  const [cartItems, setCartItems] = useState([]);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [currentUser, setCurrentUser] = useState('guest');

  // Mock users
  const mockUsers = [
    { id: 'user1', name: 'John Doe', email: 'john@example.com' },
    { id: 'user2', name: 'Jane Smith', email: 'jane@example.com' },
    { id: 'guest', name: 'Guest', email: '' }
  ];

  useEffect(() => {
    fetch('http://localhost:5000/api/products')
      .then(res => res.json())
      .then(setProducts)
      .catch(err => console.error('Failed to fetch products:', err));
    
    fetchCart();
  }, [currentUser]);

  const fetchCart = () => {
    fetch(`http://localhost:5000/api/cart?userId=${currentUser}`)
      .then(res => res.json())
      .then(data => {
        console.log('Cart API response:', data);
        // Ensure we always set an array, even if the response structure is different
        if (data && Array.isArray(data.items)) {
          setCartItems(data.items);
        } else if (Array.isArray(data)) {
          setCartItems(data);
        } else {
          console.warn('Unexpected cart response format:', data);
          setCartItems([]);
        }
      })
      .catch(err => {
        console.error('Failed to fetch cart:', err);
        setCartItems([]);
      });
  };

  const addToCart = (productId, qty) => {
    console.log('Adding to cart:', productId, qty);
    fetch('http://localhost:5000/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, qty, userId: currentUser })
    })
    .then(res => res.json())
    .then(updatedCart => {
      console.log('Add to cart response:', updatedCart);
      // Handle different response formats
      if (Array.isArray(updatedCart)) {
        setCartItems(updatedCart);
      } else if (updatedCart && Array.isArray(updatedCart.items)) {
        setCartItems(updatedCart.items);
      } else {
        fetchCart(); // Fallback to refetch if format is unexpected
      }
    })
    .catch(err => {
      console.error('Failed to add to cart:', err);
      fetchCart(); // Fallback to refetch on error
    });
  };

  const removeFromCart = (productId) => {
    console.log('Removing from cart:', productId);
    fetch(`http://localhost:5000/api/cart/${productId}?userId=${currentUser}`, { 
      method: 'DELETE' 
    })
    .then(res => res.json())
    .then(updatedCart => {
      console.log('Remove from cart response:', updatedCart);
      // Handle different response formats
      if (Array.isArray(updatedCart)) {
        setCartItems(updatedCart);
      } else if (updatedCart && Array.isArray(updatedCart.items)) {
        setCartItems(updatedCart.items);
      } else {
        fetchCart(); // Fallback to refetch if format is unexpected
      }
    })
    .catch(err => {
      console.error('Failed to remove from cart:', err);
      fetchCart(); // Fallback to refetch on error
    });
  };

  const updateQuantity = (productId, newQty) => {
    console.log('Updating quantity:', productId, newQty);
    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }
    
    fetch('http://localhost:5000/api/cart/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, qty: newQty, userId: currentUser })
    })
    .then(res => res.json())
    .then(updatedCart => {
      console.log('Update quantity response:', updatedCart);
      // Handle different response formats
      if (Array.isArray(updatedCart)) {
        setCartItems(updatedCart);
      } else if (updatedCart && Array.isArray(updatedCart.items)) {
        setCartItems(updatedCart.items);
      } else {
        fetchCart(); // Fallback to refetch if format is unexpected
      }
    })
    .catch(err => {
      console.error('Failed to update quantity:', err);
      fetchCart(); // Fallback to refetch on error
    });
  };

  const handleCheckout = () => {
    setShowCheckout(true);
  };

  const handleOrder = (userData) => {
    const userInfo = mockUsers.find(user => user.id === currentUser) || {};
    const finalUserData = { ...userInfo, ...userData };
    
    fetch('http://localhost:5000/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        cartItems, 
        user: finalUserData,
        userId: currentUser 
      }),
    })
    .then(res => res.json())
    .then(data => {
      console.log('Checkout successful:', data);
      setReceipt(data);
      setShowReceipt(true);
      setShowCheckout(false);
      setCartItems([]);
    })
    .catch(err => {
      console.error('Checkout failed:', err);
      alert('Checkout failed. Please try again.');
    });
  };

  const handleUserChange = (userId) => {
    setCurrentUser(userId);
    setCartItems([]);
    setShowCheckout(false);
    setShowReceipt(false);
  };

  const closeReceipt = () => {
    setShowReceipt(false);
    setReceipt(null);
  };

  return (
    <div className="container my-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>E-Commerce</h1>
        <UserSelector 
          users={mockUsers} 
          currentUser={currentUser} 
          onUserChange={handleUserChange} 
        />
      </div>
      
      <div className="row">
        <div className="col-md-8">
          <ProductGrid products={products} addToCart={addToCart} />
        </div>
        <div className="col-md-4">
          <Cart
            cartItems={cartItems}
            removeFromCart={removeFromCart}
            updateQuantity={updateQuantity}
            handleCheckout={handleCheckout}
          />
          
          {/* Show CheckoutForm below cart when checkout is clicked */}
          {showCheckout && (
            <CheckoutForm 
              onSubmit={handleOrder} 
              currentUser={mockUsers.find(user => user.id === currentUser)}
              onCancel={() => setShowCheckout(false)}
            />
          )}
        </div>
      </div>

      {showReceipt && (
        <div className="modal show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Order Receipt</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={closeReceipt}
                ></button>
              </div>
              <div className="modal-body">
                <p><strong>Customer:</strong> {receipt.user?.name}</p>
                <p><strong>Email:</strong> {receipt.user?.email}</p>
                <p><strong>Total:</strong> ${receipt.total?.toFixed(2)}</p>
                <p><strong>Date:</strong> {new Date(receipt.timestamp).toLocaleString()}</p>
                <p className="text-success">{receipt.message}</p>
                
                <h6>Order Items:</h6>
                <ul className="list-group">
                  {receipt.cartItems?.map(item => (
                    <li key={item.productId} className="list-group-item d-flex justify-content-between">
                      <span>{item.name} x {item.qty}</span>
                      <span>${item.total?.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-primary" 
                  onClick={closeReceipt}
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;