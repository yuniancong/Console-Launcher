# Raycast Console

一款 Raycast 风格的 Web 命令启动器，支持快速启动本地脚本、应用、文件和 URL。

![Raycast Console](screenshot.png)

## ✨ 特性

- 🎨 **Raycast 风格 UI** - 简洁、现代的用户界面
- ⚡ **快速搜索** - 实时搜索和过滤快捷指令
- ⌨️ **键盘导航** - 全键盘操作，无需鼠标
- 🔧 **多种命令类型**:
  - 💻 终端命令 (支持多行命令)
  - 🐍 Python 脚本 (支持虚拟环境)
  - 📄 文件启动
  - 🌐 URL 打开
- 📁 **分组管理** - 按类别组织快捷指令
- 💾 **配置导入/导出** - JSON 格式配置文件
- 🖥️ **macOS 集成** - 原生 iTerm 集成

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

### 构建应用

```bash
npm run build
npm run package
```

## 📖 使用指南

### 全局快捷键

- `⌘ Shift Space` - 显示/隐藏窗口
- `⌘ ,` - 打开设置面板
- `↑/↓` - 导航快捷指令
- `Enter` - 执行选中的快捷指令
- `Esc` - 清空搜索

### 添加快捷指令

1. 点击右上角 ⚙️ 图标或按 `⌘ ,` 打开设置
2. 填写快捷指令信息:
   - **名称**: 显示的快捷指令名称
   - **描述**: 简短说明 (可选)
   - **类型**: 选择命令类型
   - **值**: 根据类型填写相应内容
   - **分组**: 选择分组
3. 点击"添加"按钮

### 命令类型说明

#### 1. 终端命令 (Terminal)

执行 shell 命令，自动在 iTerm 中运行。

**示例**:
```bash
cd ~/projects/myapp && npm run dev
```

**使用场景**:
- 启动开发服务器
- 执行构建命令
- 运行测试
- Git 操作

#### 2. Python 脚本 (Python)

运行 Python 脚本，支持虚拟环境。

**脚本路径**:
```
/Users/username/scripts/data_processor.py
```

**虚拟环境路径** (可选):
```
/Users/username/projects/myenv
```

**使用场景**:
- 数据处理脚本
- 自动化任务
- 机器学习模型运行

#### 3. 文件 (File)

使用系统默认应用打开文件。

**支持的文件类型**:
- 图片: PNG, JPG, GIF, etc.
- 文档: PDF, Word, Excel, etc.
- 代码: HTML, JSON, etc.

**示例**:
```
/Users/username/Documents/report.pdf
```

#### 4. URL (Web)

在默认浏览器中打开网址。

**示例**:
```
https://github.com
https://localhost:3000
```

### 配置文件

配置文件保存在:
```
~/Library/Application Support/raycast-console/shortcuts.json
```

**配置文件结构**:
```json
{
  "shortcuts": [
    {
      "name": "启动开发服务器",
      "description": "启动 React 应用",
      "type": "terminal",
      "value": "cd ~/projects/myapp && npm run dev",
      "group": "Development"
    },
    {
      "name": "运行数据分析",
      "description": "执行数据分析脚本",
      "type": "python",
      "value": "/path/to/script.py",
      "pythonEnv": "/path/to/venv",
      "group": "Development"
    }
  ],
  "groups": ["General", "Development", "Files", "Web"]
}
```

### 导入/导出配置

**导出配置**:
1. 打开设置面板
2. 滚动到"配置管理"部分
3. 点击"导出配置"
4. 选择保存位置

**导入配置**:
1. 打开设置面板
2. 滚动到"配置管理"部分
3. 点击"导入配置"
4. 选择配置文件

## 🛠️ 技术栈

- **前端**: React 18
- **构建工具**: Vite 5
- **桌面框架**: Electron 28
- **系统集成**: Node.js child_process
- **终端**: iTerm (AppleScript)

## 📁 项目结构

```
Console/
├── electron/
│   ├── main.js          # Electron 主进程
│   └── preload.js       # 预加载脚本
├── src/
│   ├── components/
│   │   ├── SearchBar.jsx
│   │   ├── ShortcutList.jsx
│   │   └── Settings.jsx
│   ├── styles/
│   │   ├── index.css
│   │   ├── App.css
│   │   ├── SearchBar.css
│   │   ├── ShortcutList.css
│   │   └── Settings.css
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── vite.config.js
├── package.json
└── README.md
```

## 🔧 高级配置

### Python 虚拟环境自动检测

当添加 Python 脚本时，如果未指定虚拟环境路径，系统会使用全局 Python。

推荐方式:
1. 创建项目专用虚拟环境
2. 在快捷指令中指定虚拟环境路径
3. 系统会自动激活环境后运行脚本

### iTerm 集成说明

应用使用 AppleScript 与 iTerm 通信:
- 如果 iTerm 未运行，会自动启动
- 命令在当前窗口的新会话中执行
- 支持多行命令和复杂脚本

### 自定义分组

在设置面板中可以编辑 `groups` 数组来自定义分组:

```json
{
  "groups": [
    "General",
    "Development",
    "Files",
    "Web",
    "Custom Group"
  ]
}
```

## 🤝 贡献

欢迎提交 Issue 和 Pull Request!

## 📄 许可

MIT License

## 🙏 致谢

UI 设计灵感来自 [Raycast](https://raycast.com)
