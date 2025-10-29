import React from 'react';

function ProductGrid({ products, addToCart }) {
  return (
    <div>
      <h3>Products</h3>
      <div className="row">
        {products.map(p => (
          <div key={p.id} className="col-md-4 mb-3">
            <div className="card h-100">
              <div className="card-body d-flex flex-column">
                <h5 className="card-title">{p.name}</h5>
                <p className="card-text mb-4">${p.price}</p>
                <button
                  className="btn btn-primary mt-auto"
                  onClick={() => addToCart(p.id, 1)}
                >
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ProductGrid;
