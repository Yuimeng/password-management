# UI 风格升级设计文档

## 概述

将密码管理器的 UI 从手写 Tailwind 类迁移到 shadcn/ui 组件风格，增加亮/暗模式切换和中英文多语言支持。

## 需求

- 使用 shadcn/ui 风格的组件体系
- 支持亮色/暗色主题切换
- 支持中文、英文两种语言，默认中文
- 所有用户可见字符串均需国际化
- 主题和语言偏好存储在 localStorage 中
- 切换入口放在 Settings 页面

## 技术选型

| 模块 | 方案 |
|------|------|
| UI 组件库 | shadcn/ui 手动复制 |
| 主题系统 | CSS 变量 + `.dark` 类切换 |
| 国际化 | react-i18next + react-i18next-browser-languagedetector |
| 偏好持久化 | localStorage |
| 工具函数 | clsx + tailwind-merge（cn()） |

## 文件结构

```
src/renderer/
├── components/
│   ├── ui/                    # shadcn/ui 组件
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── dialog.tsx
│   │   ├── switch.tsx
│   │   ├── select.tsx
│   │   ├── card.tsx
│   │   ├── badge.tsx
│   │   ├── label.tsx
│   │   ├── textarea.tsx
│   │   └── separator.tsx
│   ├── EntryCard.tsx
│   ├── SyncButton.tsx
│   └── SyncDialog.tsx
├── lib/
│   ├── api.ts
│   ├── utils.ts               # cn() 工具函数
│   └── i18n.ts                # react-i18next 初始化
├── locales/
│   ├── zh-CN.json
│   └── en-US.json
├── contexts/
│   └── ThemeContext.tsx
├── pages/
│   ├── Unlock.tsx
│   ├── VaultList.tsx
│   ├── EntryDetail.tsx
│   ├── Settings.tsx
│   └── QuickPanel.tsx
├── App.tsx
├── main.tsx
└── index.css
```

新增目录：`components/ui/`、`locales/`、`contexts/`
新增文件：`lib/utils.ts`、`lib/i18n.ts`、`contexts/ThemeContext.tsx`

## 主题系统

### CSS 变量定义

使用 shadcn/ui 标准 HSL 变量体系，定义在 `index.css` 中：

- 亮色模式：`:root` 选择器定义默认变量
- 暗色模式：`.dark` 选择器覆盖变量

变量包括：`--background`、`--foreground`、`--primary`、`--primary-foreground`、`--muted`、`--muted-foreground`、`--border`、`--input`、`--ring`、`--destructive`、`--accent`、`--accent-foreground`、`--card`、`--card-foreground`、`--radius`

### ThemeContext

- 使用 React Context 管理 `theme: 'light' | 'dark'`
- 初始化时从 `localStorage('theme')` 读取，默认 `'dark'`（保持现有体验）
- 切换时在 `<html>` 元素上添加/移除 `.dark` 类
- 提供 `toggleTheme()` 方法
- 提供 `setTheme(theme: 'light' | 'dark')` 方法

### 使用方式

```tsx
const { theme, toggleTheme } = useTheme()
```

## 国际化系统

### 初始化

使用 react-i18next，配置如下：

- 资源：`zh-CN.json` 和 `en-US.json`
- 默认语言：`zh-CN`
- 回退语言：`zh-CN`
- 语言偏好存储在 `localStorage('language')`

### 翻译文件结构

翻译键按功能模块组织：

- `app.*` — 应用级文字（标题、加载、错误）
- `unlock.*` — 解锁页面
- `vault.*` — 密码库列表页面
- `entry.*` — 条目详情页面（含 placeholders 子对象）
- `settings.*` — 设置页面
- `quickPanel.*` — 快捷面板
- `common.*` — 通用文字（确定、取消）

### 使用方式

```tsx
import { useTranslation } from 'react-i18next'

function MyComponent() {
  const { t } = useTranslation()
  return <h1>{t('app.title')}</h1>
}
```

### 语言切换

在 Settings 页面使用 `<Select />` 组件切换语言，切换时调用 `i18n.changeLanguage(lang)` 并存入 `localStorage`。

## shadcn/ui 组件清单

需要手动复制的组件：

| 组件 | 用途 | 使用位置 |
|------|------|----------|
| `button` | 所有按钮 | 全局 |
| `input` | 文本输入框 | Unlock, EntryDetail, Settings, QuickPanel |
| `dialog` | 弹窗 | SyncDialog, 删除确认 |
| `switch` | 开关切换 | Settings（主题切换） |
| `select` | 下拉选择 | Settings（语言切换） |
| `card` | 卡片容器 | EntryCard |
| `badge` | 标签 | EntryCard（域名标签） |
| `label` | 表单标签 | EntryDetail, Settings |
| `textarea` | 多行输入 | EntryDetail（备注） |
| `separator` | 分割线 | Settings |

工具文件：
- `lib/utils.ts`：包含 `cn()` 函数（clsx + tailwind-merge）

## 页面迁移策略

### Unlock.tsx
- 输入框 → `<Input />`
- 按钮 → `<Button />`
- 错误提示 → `text-destructive` CSS 变量
- 所有硬编码文字 → `t('unlock.xxx')`

### VaultList.tsx
- 搜索框 → `<Input />`
- 添加按钮 → `<Button />`
- 锁定/设置按钮 → `<Button variant="ghost" />`
- 标题/文字 → `t('vault.xxx')`

### EntryDetail.tsx
- 表单输入 → `<Input />`
- 多行输入 → `<Textarea />`
- 标签 → `<Label />`
- 保存/删除/返回按钮 → `<Button />`
- Show/Hide/Copy 按钮 → `<Button variant="outline" size="sm" />`
- 所有文字 → `t('entry.xxx')`

### Settings.tsx
- 密码输入 → `<Input type="password" />`
- 按钮 → `<Button />`
- 新增：主题切换 `<Switch />` + 语言切换 `<Select />`
- 所有文字 → `t('settings.xxx')`

### QuickPanel.tsx
- 保留自定义 CSS 类（独立弹窗，风格特殊）
- 自定义 CSS 需补充亮色模式变量（当前硬编码为深色背景）
- 只替换硬编码文字为 i18n 翻译
- 搜索框 placeholder → `t('quickPanel.searchPlaceholder')`

### EntryCard.tsx
- 外层 → `<Card />`
- 域名标签 → `<Badge />`
- 文字 → `t('vault.xxx')`

### SyncButton.tsx / SyncDialog.tsx
- 对话框 → `<Dialog />`
- 按钮 → `<Button />`
- 文字 → i18n 翻译

### App.tsx
- 加载/错误状态 → 基础组件
- 包裹 `<ThemeProvider>` 和 i18n Provider

## Settings 页面布局

Settings 页面新增"外观"和"语言"设置区块：

```
┌─────────────────────────────────────┐
│ ← 返回          设置                │
├─────────────────────────────────────┤
│                                     │
│  修改主密码                          │
│  ┌─────────────────────────────┐    │
│  │ 当前密码    [___________]   │    │
│  │ 新密码      [___________]   │    │
│  │ 确认新密码  [___________]   │    │
│  │         [ 修改密码 ]        │    │
│  └─────────────────────────────┘    │
│                                     │
│  外观                               │
│  ┌─────────────────────────────┐    │
│  │ 深色模式        [开关]      │    │
│  └─────────────────────────────┘    │
│                                     │
│  语言                               │
│  ┌─────────────────────────────┐    │
│  │ 语言          [中文 ▼]     │    │
│  └─────────────────────────────┘    │
│                                     │
│  云同步                              │
│  ┌─────────────────────────────┐    │
│  │ 状态     已配置             │    │
│  │ 上次同步  2025/1/1 12:00   │    │
│  │    [ 清除同步配置 ]         │    │
│  └─────────────────────────────┘    │
│                                     │
└─────────────────────────────────────┘
```

## 实施顺序

1. 安装依赖（react-i18next, react-i18next-browser-languagedetector, clsx, tailwind-merge）
2. 创建工具文件（lib/utils.ts, lib/i18n.ts）
3. 创建翻译文件（locales/zh-CN.json, locales/en-US.json）
4. 创建 ThemeContext
5. 更新 index.css（shadcn/ui CSS 变量）
6. 复制 shadcn/ui 组件到 components/ui/
7. 逐页迁移（Unlock → VaultList → EntryDetail → Settings → QuickPanel）
8. 更新 App.tsx（包裹 Provider）
9. 验证亮暗模式和中英文切换

## 验证标准

- [ ] 亮色模式下所有页面正常显示
- [ ] 暗色模式下所有页面正常显示（默认）
- [ ] 主题切换即时生效，刷新后保持
- [ ] 中文模式下所有字符串正确显示
- [ ] 英文模式下所有字符串正确显示
- [ ] 语言切换即时生效，刷新后保持
- [ ] QuickPanel 在两种主题下均正常
- [ ] 所有交互功能（搜索、添加、编辑、删除、同步）正常工作
