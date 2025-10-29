import React from 'react';

function UserSelector({ users, currentUser, onUserChange }) {
  return (
    <div className="user-selector">
      <label htmlFor="user-select" className="form-label me-2">User:</label>
      <select 
        id="user-select"
        className="form-select"
        value={currentUser} 
        onChange={(e) => onUserChange(e.target.value)}
        style={{ width: 'auto' }}
      >
        {users.map(user => (
          <option key={user.id} value={user.id}>
            {user.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export default UserSelector;