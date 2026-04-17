import React, { useEffect, useMemo, useState } from 'react';

function SearchableUserSelect({
  users,
  value,
  onChange,
  placeholder,
  disabled = false,
  excludeUserId = null
}) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const selectedUser = useMemo(
    () => users.find(user => user.id === value) || null,
    [users, value]
  );

  useEffect(() => {
    if (selectedUser) {
      setQuery(selectedUser.name);
    } else {
      setQuery('');
    }
  }, [selectedUser]);

  const filteredUsers = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return users
      .filter(user => !excludeUserId || user.id !== excludeUserId)
      .filter(user => user.name.toLowerCase().includes(normalized));
  }, [users, query, excludeUserId]);

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <input
        type="text"
        value={query}
        placeholder={placeholder}
        onFocus={() => setIsOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
          if (value) {
            onChange('');
          }
        }}
        onBlur={() => {
          setTimeout(() => setIsOpen(false), 120);
        }}
        disabled={disabled}
        style={{
          background: '#fff',
          color: '#1f2937'
        }}
      />

      {isOpen && !disabled && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            background: '#fff',
            border: '1px solid #ddd',
            borderRadius: '8px',
            maxHeight: '180px',
            overflowY: 'auto',
            zIndex: 20,
            marginTop: '4px'
          }}
        >
          {filteredUsers.length === 0 ? (
            <div style={{ padding: '10px', color: '#666', fontSize: '14px' }}>
              No users found
            </div>
          ) : (
            filteredUsers.map(user => (
              <button
                key={user.id}
                type="button"
                onMouseDown={() => {
                  onChange(user.id);
                  setQuery(user.name);
                  setIsOpen(false);
                }}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  padding: '10px',
                  border: 'none',
                  background: user.id === value ? '#eef5ff' : '#fff',
                  color: '#1f2937',
                  cursor: 'pointer'
                }}
              >
                {user.name}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default SearchableUserSelect;