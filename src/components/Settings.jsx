import React, { useState } from 'react';
import '../styles/Settings.css';

function Settings({ config, onSave, onClose }) {
  const [editingConfig, setEditingConfig] = useState({ ...config });
  const [editingIndex, setEditingIndex] = useState(null);
  const [newShortcut, setNewShortcut] = useState({
    name: '',
    description: '',
    type: 'terminal',
    value: '',
    group: 'General',
    pythonEnv: '',
    globalShortcut: ''
  });
  const [capturingShortcut, setCapturingShortcut] = useState(false);
  const [capturingMainShortcut, setCapturingMainShortcut] = useState(false);

  const handleAddShortcut = () => {
    if (!newShortcut.name || !newShortcut.value) {
      alert('请填写名称和值');
      return;
    }

    const updated = {
      ...editingConfig,
      shortcuts: [...editingConfig.shortcuts, { ...newShortcut }]
    };
    setEditingConfig(updated);
    setNewShortcut({
      name: '',
      description: '',
      type: 'terminal',
      value: '',
      group: 'General',
      pythonEnv: '',
      globalShortcut: ''
    });
  };

  const handleEditShortcut = (index) => {
    setEditingIndex(index);
    setNewShortcut({ ...editingConfig.shortcuts[index] });
  };

  const handleUpdateShortcut = () => {
    if (!newShortcut.name || !newShortcut.value) {
      alert('请填写名称和值');
      return;
    }

    const updated = {
      ...editingConfig,
      shortcuts: editingConfig.shortcuts.map((s, i) =>
        i === editingIndex ? { ...newShortcut } : s
      )
    };
    setEditingConfig(updated);
    setEditingIndex(null);
    setNewShortcut({
      name: '',
      description: '',
      type: 'terminal',
      value: '',
      group: 'General',
      pythonEnv: '',
      globalShortcut: ''
    });
  };

  const handleDeleteShortcut = (index) => {
    if (confirm('确定要删除这个快捷指令吗?')) {
      const updated = {
        ...editingConfig,
        shortcuts: editingConfig.shortcuts.filter((_, i) => i !== index)
      };
      setEditingConfig(updated);
    }
  };

  const handleSave = () => {
    onSave(editingConfig);
    onClose();
  };

  const handleExport = async () => {
    const result = await window.electronAPI.exportConfig();
    if (result.success) {
      alert('配置已导出成功!');
    }
  };

  const handleImport = async () => {
    const result = await window.electronAPI.importConfig();
    if (result.success) {
      setEditingConfig(result.config);
      alert('配置已导入成功!');
    }
  };

  const handleSelectPath = async (field) => {
    const result = await window.electronAPI.selectPath({
      type: field === 'pythonEnv' ? 'folder' : 'file'
    });
    if (result.success) {
      setNewShortcut({ ...newShortcut, [field]: result.path });
    }
  };

  return (
    <div className="settings">
      <div className="settings-header">
        <h2>设置</h2>
        <button className="close-button" onClick={onClose}>✕</button>
      </div>

      <div className="settings-content">
        <div className="settings-section">
          <h3>{editingIndex !== null ? '编辑快捷指令' : '添加快捷指令'}</h3>
          <div className="form-group">
            <label>名称 *</label>
            <input
              type="text"
              value={newShortcut.name}
              onChange={(e) => setNewShortcut({ ...newShortcut, name: e.target.value })}
              placeholder="快捷指令名称"
            />
          </div>

          <div className="form-group">
            <label>描述</label>
            <input
              type="text"
              value={newShortcut.description}
              onChange={(e) => setNewShortcut({ ...newShortcut, description: e.target.value })}
              placeholder="简短描述"
            />
          </div>

          <div className="form-group">
            <label>类型 *</label>
            <select
              value={newShortcut.type}
              onChange={(e) => setNewShortcut({ ...newShortcut, type: e.target.value })}
            >
              <option value="terminal">终端命令</option>
              <option value="python">Python脚本</option>
              <option value="file">文件</option>
              <option value="url">网址</option>
            </select>
          </div>

          <div className="form-group">
            <label>
              {newShortcut.type === 'terminal' && '命令 *'}
              {newShortcut.type === 'python' && '脚本路径 *'}
              {newShortcut.type === 'file' && '文件路径 *'}
              {newShortcut.type === 'url' && '网址 *'}
            </label>
            <div className="input-with-button">
              <input
                type="text"
                value={newShortcut.value}
                onChange={(e) => setNewShortcut({ ...newShortcut, value: e.target.value })}
                placeholder={
                  newShortcut.type === 'terminal' ? 'cd /path && npm start' :
                  newShortcut.type === 'python' ? '/path/to/script.py' :
                  newShortcut.type === 'file' ? '/path/to/file' :
                  'https://example.com'
                }
              />
              {(newShortcut.type === 'python' || newShortcut.type === 'file') && (
                <button onClick={() => handleSelectPath('value')}>选择</button>
              )}
            </div>
          </div>

          {newShortcut.type === 'python' && (
            <div className="form-group">
              <label>Python虚拟环境路径 (可选)</label>
              <div className="input-with-button">
                <input
                  type="text"
                  value={newShortcut.pythonEnv}
                  onChange={(e) => setNewShortcut({ ...newShortcut, pythonEnv: e.target.value })}
                  placeholder="/path/to/venv"
                />
                <button onClick={() => handleSelectPath('pythonEnv')}>选择</button>
              </div>
            </div>
          )}

          <div className="form-group">
            <label>分组</label>
            <select
              value={newShortcut.group}
              onChange={(e) => setNewShortcut({ ...newShortcut, group: e.target.value })}
            >
              {editingConfig.groups.map(group => (
                <option key={group} value={group}>{group}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>全局快捷键 (可选)</label>
            <div className="input-with-button">
              <input
                type="text"
                value={newShortcut.globalShortcut}
                onChange={(e) => setNewShortcut({ ...newShortcut, globalShortcut: e.target.value })}
                placeholder="例如: CommandOrControl+Shift+K"
                readOnly={capturingShortcut}
                onKeyDown={(e) => {
                  if (capturingShortcut) {
                    e.preventDefault();

                    // Ignore modifier-only keys
                    if (['Control', 'Meta', 'Shift', 'Alt', 'Command'].includes(e.key)) {
                      return;
                    }

                    const parts = [];
                    if (e.metaKey || e.ctrlKey) parts.push('CommandOrControl');
                    if (e.shiftKey) parts.push('Shift');
                    if (e.altKey) parts.push('Alt');

                    // Use e.code for actual key
                    let keyCode = e.code;
                    let actualKey = '';

                    if (keyCode.startsWith('Key')) {
                      actualKey = keyCode.replace('Key', '');
                    } else if (keyCode.startsWith('Digit')) {
                      actualKey = keyCode.replace('Digit', '');
                    } else if (keyCode.match(/^F\d+$/)) {
                      actualKey = keyCode;
                    } else if (['Space', 'Enter', 'Tab', 'Escape'].includes(keyCode)) {
                      actualKey = keyCode;
                    }

                    if (actualKey && parts.length > 0) {
                      parts.push(actualKey);
                      setNewShortcut({ ...newShortcut, globalShortcut: parts.join('+') });
                      setCapturingShortcut(false);
                    }
                  }
                }}
              />
              <button onClick={() => {
                setCapturingShortcut(!capturingShortcut);
                if (!capturingShortcut) {
                  setNewShortcut({ ...newShortcut, globalShortcut: '' });
                }
              }}>
                {capturingShortcut ? '取消' : '录制'}
              </button>
            </div>
            <small style={{ color: 'rgba(255,255,255,0.5)', fontSize: '11px', marginTop: '4px', display: 'block' }}>
              点击"录制"后按下你想要的快捷键组合
            </small>
          </div>

          <div className="form-actions">
            {editingIndex !== null ? (
              <>
                <button className="btn-primary" onClick={handleUpdateShortcut}>更新</button>
                <button className="btn-secondary" onClick={() => {
                  setEditingIndex(null);
                  setNewShortcut({
                    name: '',
                    description: '',
                    type: 'terminal',
                    value: '',
                    group: 'General',
                    pythonEnv: ''
                  });
                }}>取消</button>
              </>
            ) : (
              <button className="btn-primary" onClick={handleAddShortcut}>添加</button>
            )}
          </div>
        </div>

        <div className="settings-section">
          <h3>已有快捷指令</h3>
          <div className="shortcuts-list">
            {editingConfig.shortcuts.map((shortcut, index) => (
              <div key={index} className="shortcut-row">
                <div className="shortcut-info">
                  <strong>{shortcut.name}</strong>
                  <span className="shortcut-type-label">{shortcut.type}</span>
                </div>
                <div className="shortcut-actions">
                  <button onClick={() => handleEditShortcut(index)}>编辑</button>
                  <button onClick={() => handleDeleteShortcut(index)}>删除</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="settings-section">
          <h3>全局设置</h3>
          <div className="form-group">
            <label>主窗口唤起快捷键</label>
            <div className="input-with-button">
              <input
                type="text"
                value={editingConfig.mainWindowShortcut || 'CommandOrControl+Shift+Space'}
                onChange={(e) => setEditingConfig({ ...editingConfig, mainWindowShortcut: e.target.value })}
                placeholder="CommandOrControl+Shift+Space"
                readOnly={capturingMainShortcut}
                onKeyDown={(e) => {
                  if (capturingMainShortcut) {
                    e.preventDefault();

                    // Ignore modifier-only keys
                    if (['Control', 'Meta', 'Shift', 'Alt', 'Command'].includes(e.key)) {
                      return;
                    }

                    const parts = [];
                    if (e.metaKey || e.ctrlKey) parts.push('CommandOrControl');
                    if (e.shiftKey) parts.push('Shift');
                    if (e.altKey) parts.push('Alt');

                    // Use e.code for actual key, not e.key which can be modified by Alt
                    let keyCode = e.code;
                    let actualKey = '';

                    // Handle letter keys (KeyA -> A)
                    if (keyCode.startsWith('Key')) {
                      actualKey = keyCode.replace('Key', '');
                    }
                    // Handle digit keys (Digit1 -> 1)
                    else if (keyCode.startsWith('Digit')) {
                      actualKey = keyCode.replace('Digit', '');
                    }
                    // Handle function keys
                    else if (keyCode.match(/^F\d+$/)) {
                      actualKey = keyCode;
                    }
                    // Handle special keys
                    else if (['Space', 'Enter', 'Tab', 'Escape'].includes(keyCode)) {
                      actualKey = keyCode;
                    }

                    if (actualKey && parts.length > 0) {
                      parts.push(actualKey);
                      setEditingConfig({ ...editingConfig, mainWindowShortcut: parts.join('+') });
                      setCapturingMainShortcut(false);
                    }
                  }
                }}
              />
              <button onClick={() => {
                setCapturingMainShortcut(!capturingMainShortcut);
                if (!capturingMainShortcut) {
                  setEditingConfig({ ...editingConfig, mainWindowShortcut: '' });
                }
              }}>
                {capturingMainShortcut ? '取消' : '录制'}
              </button>
            </div>
            <small style={{ color: 'rgba(255,255,255,0.5)', fontSize: '11px', marginTop: '4px', display: 'block' }}>
              此快捷键用于全局唤起/隐藏主窗口
            </small>
          </div>
        </div>

        <div className="settings-section">
          <h3>配置管理</h3>
          <div className="config-actions">
            <button className="btn-secondary" onClick={handleExport}>导出配置</button>
            <button className="btn-secondary" onClick={handleImport}>导入配置</button>
          </div>
        </div>
      </div>

      <div className="settings-footer">
        <button className="btn-primary" onClick={handleSave}>保存并关闭</button>
        <button className="btn-secondary" onClick={onClose}>取消</button>
      </div>
    </div>
  );
}

export default Settings;
