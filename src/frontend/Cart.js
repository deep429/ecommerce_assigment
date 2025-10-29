import React from 'react';

function Cart({ cartItems = [], removeFromCart, updateQuantity, handleCheckout }) {
  // Ensure cartItems is always an array and calculate total safely
  const safeCartItems = Array.isArray(cartItems) ? cartItems : [];
  const total = safeCartItems.reduce((sum, item) => sum + (item.total || 0), 0);

  const handleDecrease = (item) => {
    updateQuantity(item.productId, item.qty - 1);
  };

  const handleIncrease = (item) => {
    updateQuantity(item.productId, item.qty + 1);
  };

  const handleRemove = (productId) => {
    removeFromCart(productId);
  };

  return (
    <div className="card">
      <div className="card-body">
        <h3>Shopping Cart</h3>
        {safeCartItems.length === 0 ? (
          <p className="text-muted">Your cart is empty</p>
        ) : (
          <>
            {safeCartItems.map(item => (
              <div key={item.productId} className="card mb-2">
                <div className="card-body p-3">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div className="flex-grow-1">
                      <h6 className="mb-1">{item.name || `Product #${item.productId}`}</h6>
                      <small className="text-muted">${(item.price || 0).toFixed(2)} each</small>
                    </div>
                    <button
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => handleRemove(item.productId)}
                      title="Remove item"
                    >
                      ×
                    </button>
                  </div>
                  
                  <div className="d-flex justify-content-between align-items-center">
                    <div className="d-flex align-items-center">
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => handleDecrease(item)}
                        disabled={item.qty <= 1}
                      >
                        −
                      </button>
                      <span 
                        className="mx-3" 
                        style={{ 
                          minWidth: '30px', 
                          textAlign: 'center', 
                          display: 'inline-block' 
                        }}
                      >
                        {item.qty}
                      </span>
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => handleIncrease(item)}
                      >
                        +
                      </button>
                    </div>
                    <strong className="text-success">
                      ${(item.total || 0).toFixed(2)}
                    </strong>
                  </div>
                </div>
              </div>
            ))}
            
            <hr />
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="mb-0">Total:</h5>
              <h5 className="mb-0 text-success">${total.toFixed(2)}</h5>
            </div>
            <button
              className="btn btn-success w-100"
              onClick={handleCheckout}
              disabled={safeCartItems.length === 0}
            >
              Checkout
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default Cart;