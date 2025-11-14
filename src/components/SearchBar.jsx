import React, { useRef, useEffect } from 'react';
import '../styles/SearchBar.css';

function SearchBar({ value, onChange, onSettingsClick }) {
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className="search-bar">
      <div className="search-icon">🔍</div>
      <input
        ref={inputRef}
        type="text"
        className="search-input"
        placeholder="搜索快捷指令..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoFocus
      />
      <button className="settings-button" onClick={onSettingsClick} title="设置 (⌘,)">
        ⚙️
      </button>
    </div>
  );
}

export default SearchBar;
