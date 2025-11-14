import React, { useEffect, useRef } from 'react';
import '../styles/ShortcutList.css';

function ShortcutList({ shortcuts, selectedIndex, onExecute, onSelect }) {
  const listRef = useRef(null);
  const selectedRef = useRef(null);

  useEffect(() => {
    if (selectedRef.current) {
      selectedRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }
  }, [selectedIndex]);

  if (shortcuts.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🔍</div>
        <p>未找到匹配的快捷指令</p>
      </div>
    );
  }

  const groupedShortcuts = shortcuts.reduce((acc, shortcut, index) => {
    const group = shortcut.group || '未分组';
    if (!acc[group]) {
      acc[group] = [];
    }
    acc[group].push({ ...shortcut, originalIndex: index });
    return acc;
  }, {});

  const getTypeIcon = (type) => {
    switch (type) {
      case 'terminal': return '💻';
      case 'python': return '🐍';
      case 'file': return '📄';
      case 'url': return '🌐';
      default: return '⚡';
    }
  };

  const getTypeLabel = (type) => {
    switch (type) {
      case 'terminal': return '终端命令';
      case 'python': return 'Python脚本';
      case 'file': return '文件';
      case 'url': return '网址';
      default: return '未知';
    }
  };

  return (
    <div className="shortcut-list" ref={listRef}>
      {Object.entries(groupedShortcuts).map(([group, items]) => (
        <div key={group} className="shortcut-group">
          <div className="group-header">{group}</div>
          {items.map((shortcut) => (
            <div
              key={shortcut.originalIndex}
              ref={shortcut.originalIndex === selectedIndex ? selectedRef : null}
              className={`shortcut-item ${
                shortcut.originalIndex === selectedIndex ? 'selected' : ''
              }`}
              onClick={() => onExecute(shortcut)}
              onMouseEnter={() => onSelect(shortcut.originalIndex)}
            >
              <div className="shortcut-icon">{getTypeIcon(shortcut.type)}</div>
              <div className="shortcut-content">
                <div className="shortcut-name">{shortcut.name}</div>
                {shortcut.description && (
                  <div className="shortcut-description">{shortcut.description}</div>
                )}
                <div className="shortcut-meta">
                  <span className="shortcut-type">{getTypeLabel(shortcut.type)}</span>
                  {shortcut.value && (
                    <span className="shortcut-value">{shortcut.value}</span>
                  )}
                </div>
              </div>
              {shortcut.originalIndex === selectedIndex && (
                <div className="shortcut-action">↵</div>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default ShortcutList;
