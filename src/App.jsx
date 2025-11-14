import React, { useState, useEffect } from 'react';
import SearchBar from './components/SearchBar';
import ShortcutList from './components/ShortcutList';
import Settings from './components/Settings';
import './styles/App.css';

function App() {
  const [config, setConfig] = useState({ shortcuts: [], groups: [] });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const data = await window.electronAPI.loadConfig();
      setConfig(data);
    } catch (error) {
      console.error('Failed to load config:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async (newConfig) => {
    try {
      await window.electronAPI.saveConfig(newConfig);
      setConfig(newConfig);
    } catch (error) {
      console.error('Failed to save config:', error);
    }
  };

  const filteredShortcuts = config.shortcuts.filter(shortcut => {
    const query = searchQuery.toLowerCase();
    return (
      shortcut.name.toLowerCase().includes(query) ||
      shortcut.description?.toLowerCase().includes(query) ||
      shortcut.group?.toLowerCase().includes(query)
    );
  });

  const executeShortcut = async (shortcut) => {
    try {
      const result = await window.electronAPI.executeCommand(shortcut);
      if (!result.success) {
        alert(`执行失败: ${result.error}`);
      }
    } catch (error) {
      console.error('Failed to execute:', error);
      alert(`执行失败: ${error.message}`);
    }
  };

  const handleKeyDown = (e) => {
    if (showSettings) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev =>
          Math.min(prev + 1, filteredShortcuts.length - 1)
        );
        break;

      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, 0));
        break;

      case 'Enter':
        e.preventDefault();
        if (filteredShortcuts[selectedIndex]) {
          executeShortcut(filteredShortcuts[selectedIndex]);
        }
        break;

      case 'Escape':
        e.preventDefault();
        setSearchQuery('');
        setSelectedIndex(0);
        break;

      case ',':
        if (e.metaKey || e.ctrlKey) {
          e.preventDefault();
          setShowSettings(true);
        }
        break;
    }
  };

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  if (loading) {
    return <div className="loading">加载中...</div>;
  }

  return (
    <div className="app" onKeyDown={handleKeyDown} tabIndex={0}>
      {showSettings ? (
        <Settings
          config={config}
          onSave={saveConfig}
          onClose={() => setShowSettings(false)}
        />
      ) : (
        <>
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onSettingsClick={() => setShowSettings(true)}
          />
          <ShortcutList
            shortcuts={filteredShortcuts}
            selectedIndex={selectedIndex}
            onExecute={executeShortcut}
            onSelect={setSelectedIndex}
          />
        </>
      )}
    </div>
  );
}

export default App;
