# UI 风格升级实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将密码管理器 UI 迁移到 shadcn/ui 风格，增加亮/暗模式切换和中英文多语言支持。

**Architecture:** 使用 shadcn/ui CSS 变量体系管理主题，react-i18next 处理国际化，手动复制 10 个核心组件。所有偏好存储在 localStorage，切换入口在 Settings 页面。

**Tech Stack:** React 19, Tailwind CSS 4, shadcn/ui, react-i18next, clsx, tailwind-merge

---

## 文件结构变更

| 操作 | 文件 | 用途 |
|------|------|------|
| 创建 | `src/renderer/lib/utils.ts` | cn() 工具函数 |
| 创建 | `src/renderer/lib/i18n.ts` | react-i18next 初始化 |
| 创建 | `src/renderer/locales/zh-CN.json` | 中文翻译 |
| 创建 | `src/renderer/locales/en-US.json` | 英文翻译 |
| 创建 | `src/renderer/contexts/ThemeContext.tsx` | 主题状态管理 |
| 创建 | `src/renderer/components/ui/button.tsx` | shadcn/ui Button |
| 创建 | `src/renderer/components/ui/input.tsx` | shadcn/ui Input |
| 创建 | `src/renderer/components/ui/dialog.tsx` | shadcn/ui Dialog |
| 创建 | `src/renderer/components/ui/switch.tsx` | shadcn/ui Switch |
| 创建 | `src/renderer/components/ui/select.tsx` | shadcn/ui Select |
| 创建 | `src/renderer/components/ui/card.tsx` | shadcn/ui Card |
| 创建 | `src/renderer/components/ui/badge.tsx` | shadcn/ui Badge |
| 创建 | `src/renderer/components/ui/label.tsx` | shadcn/ui Label |
| 创建 | `src/renderer/components/ui/textarea.tsx` | shadcn/ui Textarea |
| 创建 | `src/renderer/components/ui/separator.tsx` | shadcn/ui Separator |
| 修改 | `src/renderer/index.css` | shadcn/ui CSS 变量 |
| 修改 | `src/renderer/main.tsx` | 导入 i18n |
| 修改 | `src/renderer/App.tsx` | 包裹 ThemeProvider |
| 修改 | `src/renderer/pages/Unlock.tsx` | 迁移到 shadcn/ui + i18n |
| 修改 | `src/renderer/pages/VaultList.tsx` | 迁移到 shadcn/ui + i18n |
| 修改 | `src/renderer/pages/EntryDetail.tsx` | 迁移到 shadcn/ui + i18n |
| 修改 | `src/renderer/pages/Settings.tsx` | 迁移到 shadcn/ui + i18n + 主题/语言切换 |
| 修改 | `src/renderer/pages/QuickPanel.tsx` | i18n + 亮色模式支持 |
| 修改 | `src/renderer/components/EntryCard.tsx` | 迁移到 shadcn/ui + i18n |
| 修改 | `src/renderer/components/SyncButton.tsx` | i18n |
| 修改 | `src/renderer/components/SyncDialog.tsx` | 迁移到 shadcn/ui + i18n |

---

### Task 1: 安装依赖

**Files:**
- Modify: `package.json`

- [ ] **Step 1: 安装 npm 依赖**

```bash
pnpm add react-i18next react-i18next-browser-languagedetector clsx tailwind-merge
```

- [ ] **Step 2: 验证依赖安装成功**

```bash
pnpm ls react-i18next react-i18next-browser-languagedetector clsx tailwind-merge
```

Expected: 四个包都显示版本号

- [ ] **Step 3: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "deps: add i18n, clsx, tailwind-merge"
```

---

### Task 2: 创建工具文件 lib/utils.ts

**Files:**
- Create: `src/renderer/lib/utils.ts`

- [ ] **Step 1: 创建 utils.ts**

```typescript
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/lib/utils.ts
git commit -m "feat: add cn() utility function"
```

---

### Task 3: 创建 i18n 配置和翻译文件

**Files:**
- Create: `src/renderer/lib/i18n.ts`
- Create: `src/renderer/locales/zh-CN.json`
- Create: `src/renderer/locales/en-US.json`

- [ ] **Step 1: 创建中文翻译文件 zh-CN.json**

```json
{
  "app": {
    "title": "密码管理器",
    "loading": "加载中...",
    "error": "错误",
    "connecting": "正在连接密码库..."
  },
  "unlock": {
    "title": "密码管理器",
    "enterPassword": "输入主密码",
    "createPassword": "创建主密码",
    "passwordPlaceholder": "主密码",
    "confirmPlaceholder": "确认主密码",
    "unlock": "解锁",
    "createVault": "创建库",
    "working": "处理中...",
    "passwordMinLength": "主密码至少需要8个字符",
    "passwordMismatch": "两次密码不一致",
    "incorrectPassword": "主密码错误"
  },
  "vault": {
    "title": "密码库",
    "searchPlaceholder": "搜索条目...",
    "noEntries": "还没有条目，添加你的第一个密码！",
    "noResults": "未找到匹配条目",
    "addEntry": "+ 添加条目",
    "settings": "设置",
    "lock": "锁定"
  },
  "entry": {
    "newEntry": "新建条目",
    "editEntry": "编辑条目",
    "title": "标题",
    "username": "用户名",
    "password": "密码",
    "url": "网址",
    "notes": "备注",
    "show": "显示",
    "hide": "隐藏",
    "copy": "复制",
    "save": "保存",
    "saving": "保存中...",
    "delete": "删除",
    "deleteConfirm": "确定要删除这个条目吗？",
    "requiredFields": "标题、用户名和密码为必填项",
    "created": "创建时间",
    "updated": "更新时间",
    "back": "← 返回",
    "placeholders": {
      "title": "例如 GitHub",
      "username": "例如 user@example.com",
      "password": "输入密码",
      "url": "例如 https://github.com",
      "notes": "可选备注"
    }
  },
  "settings": {
    "title": "设置",
    "back": "← 返回",
    "changePassword": "修改主密码",
    "currentPassword": "当前密码",
    "newPassword": "新密码",
    "confirmPassword": "确认新密码",
    "changePasswordBtn": "修改密码",
    "changing": "修改中...",
    "passwordChanged": "主密码修改成功",
    "incorrectCurrentPassword": "当前密码错误",
    "passwordMinLength": "新密码至少需要8个字符",
    "passwordMismatch": "两次密码不一致",
    "cloudSync": "云同步",
    "syncStatus": "状态",
    "configured": "已配置",
    "notConfigured": "未配置",
    "lastSynced": "上次同步",
    "clearSyncConfig": "清除同步配置",
    "appearance": "外观",
    "darkMode": "深色模式",
    "language": "语言",
    "languageLabel": "语言"
  },
  "quickPanel": {
    "searchPlaceholder": "搜索条目...",
    "noResults": "未找到匹配条目",
    "fillUsername": "填充用户名",
    "fillPassword": "填充密码"
  },
  "common": {
    "confirm": "确定",
    "cancel": "取消"
  }
}
```

- [ ] **Step 2: 创建英文翻译文件 en-US.json**

```json
{
  "app": {
    "title": "Password Manager",
    "loading": "Loading...",
    "error": "Error",
    "connecting": "Connecting to vault..."
  },
  "unlock": {
    "title": "Password Manager",
    "enterPassword": "Enter your master password",
    "createPassword": "Create a master password",
    "passwordPlaceholder": "Master password",
    "confirmPlaceholder": "Confirm master password",
    "unlock": "Unlock",
    "createVault": "Create Vault",
    "working": "Working...",
    "passwordMinLength": "Master password must be at least 8 characters",
    "passwordMismatch": "Passwords do not match",
    "incorrectPassword": "Incorrect master password"
  },
  "vault": {
    "title": "Vault",
    "searchPlaceholder": "Search entries...",
    "noEntries": "No entries yet. Add your first password!",
    "noResults": "No entries found",
    "addEntry": "+ Add Entry",
    "settings": "Settings",
    "lock": "Lock"
  },
  "entry": {
    "newEntry": "New Entry",
    "editEntry": "Edit Entry",
    "title": "Title",
    "username": "Username",
    "password": "Password",
    "url": "URL",
    "notes": "Notes",
    "show": "Show",
    "hide": "Hide",
    "copy": "Copy",
    "save": "Save",
    "saving": "Saving...",
    "delete": "Delete",
    "deleteConfirm": "Are you sure you want to delete this entry?",
    "requiredFields": "Title, username, and password are required",
    "created": "Created",
    "updated": "Updated",
    "back": "← Back",
    "placeholders": {
      "title": "e.g., GitHub",
      "username": "e.g., user@example.com",
      "password": "Enter password",
      "url": "e.g., https://github.com",
      "notes": "Optional notes"
    }
  },
  "settings": {
    "title": "Settings",
    "back": "← Back",
    "changePassword": "Change Master Password",
    "currentPassword": "Current Password",
    "newPassword": "New Password",
    "confirmPassword": "Confirm New Password",
    "changePasswordBtn": "Change Password",
    "changing": "Changing...",
    "passwordChanged": "Master password changed successfully",
    "incorrectCurrentPassword": "Incorrect current master password",
    "passwordMinLength": "New password must be at least 8 characters",
    "passwordMismatch": "New passwords do not match",
    "cloudSync": "Cloud Sync",
    "syncStatus": "Status",
    "configured": "Configured",
    "notConfigured": "Not configured",
    "lastSynced": "Last synced",
    "clearSyncConfig": "Clear Sync Configuration",
    "appearance": "Appearance",
    "darkMode": "Dark Mode",
    "language": "Language",
    "languageLabel": "Language"
  },
  "quickPanel": {
    "searchPlaceholder": "Search entries...",
    "noResults": "No matching entries",
    "fillUsername": "Fill username",
    "fillPassword": "Fill password"
  },
  "common": {
    "confirm": "OK",
    "cancel": "Cancel"
  }
}
```

- [ ] **Step 3: 创建 i18n.ts**

```typescript
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'react-i18next-browser-languagedetector'
import zhCN from '../locales/zh-CN.json'
import enUS from '../locales/en-US.json'

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      'zh-CN': { translation: zhCN },
      'en-US': { translation: enUS }
    },
    fallbackLng: 'zh-CN',
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage'],
      lookupLocalStorage: 'language',
      caches: ['localStorage']
    }
  })

// 强制使用存储的语言，忽略浏览器检测
const savedLang = localStorage.getItem('language')
if (savedLang) {
  i18n.changeLanguage(savedLang)
} else {
  i18n.changeLanguage('zh-CN')
}

export default i18n
```

- [ ] **Step 4: Commit**

```bash
git add src/renderer/lib/i18n.ts src/renderer/locales/
git commit -m "feat: add i18n configuration and zh-CN/en-US translations"
```

---

### Task 4: 创建 ThemeContext

**Files:**
- Create: `src/renderer/contexts/ThemeContext.tsx`

- [ ] **Step 1: 创建 ThemeContext.tsx**

```tsx
import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'

type Theme = 'light' | 'dark'

interface ThemeContextType {
  theme: Theme
  toggleTheme: () => void
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem('theme')
    return (saved === 'light' || saved === 'dark') ? saved : 'dark'
  })

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    localStorage.setItem('theme', theme)
  }, [theme])

  // 初始化时设置类
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    }
  }, [])

  const toggleTheme = () => {
    setThemeState(prev => prev === 'dark' ? 'light' : 'dark')
  }

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme)
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/contexts/ThemeContext.tsx
git commit -m "feat: add ThemeContext for light/dark mode"
```

---

### Task 5: 更新 index.css

**Files:**
- Modify: `src/renderer/index.css`

- [ ] **Step 1: 替换 index.css 内容**

```css
@import "tailwindcss";

@theme inline {
  --color-background: hsl(var(--background));
  --color-foreground: hsl(var(--foreground));
  --color-primary: hsl(var(--primary));
  --color-primary-foreground: hsl(var(--primary-foreground));
  --color-muted: hsl(var(--muted));
  --color-muted-foreground: hsl(var(--muted-foreground));
  --color-border: hsl(var(--border));
  --color-input: hsl(var(--input));
  --color-ring: hsl(var(--ring));
  --color-destructive: hsl(var(--destructive));
  --color-accent: hsl(var(--accent));
  --color-accent-foreground: hsl(var(--accent-foreground));
  --color-card: hsl(var(--card));
  --color-card-foreground: hsl(var(--card-foreground));
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
}

:root {
  --background: 0 0% 100%;
  --foreground: 240 10% 3.9%;
  --primary: 240 5.9% 10%;
  --primary-foreground: 0 0% 98%;
  --muted: 240 4.8% 95.9%;
  --muted-foreground: 240 3.8% 46.1%;
  --border: 240 5.9% 90%;
  --input: 240 5.9% 90%;
  --ring: 240 5.9% 10%;
  --destructive: 0 84.2% 60.2%;
  --accent: 240 4.8% 95.9%;
  --accent-foreground: 240 5.9% 10%;
  --card: 0 0% 100%;
  --card-foreground: 240 10% 3.9%;
  --radius: 0.5rem;
}

.dark {
  --background: 240 10% 3.9%;
  --foreground: 0 0% 98%;
  --primary: 0 0% 98%;
  --primary-foreground: 240 5.9% 10%;
  --muted: 240 3.7% 15.9%;
  --muted-foreground: 240 5% 64.9%;
  --border: 240 3.7% 15.9%;
  --input: 240 3.7% 15.9%;
  --ring: 240 4.9% 83.9%;
  --destructive: 0 62.8% 30.6%;
  --accent: 240 3.7% 15.9%;
  --accent-foreground: 0 0% 98%;
  --card: 240 10% 3.9%;
  --card-foreground: 0 0% 98%;
}

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background-color: hsl(var(--background));
  color: hsl(var(--foreground));
}

/* QuickPanel 亮色模式支持 */
.quick-panel {
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid hsl(var(--border));
  background: hsl(var(--background));
  color: hsl(var(--foreground));
}

.dark .quick-panel {
  background: rgb(17, 24, 39);
  border-color: rgba(255, 255, 255, 0.1);
}

.quick-panel-search {
  width: 100%;
  padding: 16px;
  background: transparent;
  border: none;
  border-bottom: 1px solid hsl(var(--border));
  color: hsl(var(--foreground));
  font-size: 16px;
  outline: none;
  box-sizing: border-box;
}

.dark .quick-panel-search {
  border-bottom-color: rgba(255, 255, 255, 0.1);
}

.quick-panel-search::placeholder {
  color: hsl(var(--muted-foreground));
}

.quick-panel-list {
  flex: 1;
  overflow-y: auto;
  padding: 4px 0;
}

.quick-panel-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  cursor: pointer;
  color: hsl(var(--foreground));
  transition: background 0.1s;
}

.quick-panel-item:hover,
.quick-panel-item.selected {
  background: hsl(var(--accent));
}

.dark .quick-panel-item:hover,
.dark .quick-panel-item.selected {
  background: rgba(255, 255, 255, 0.08);
}

.quick-panel-item-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.quick-panel-item-user {
  font-size: 12px;
  color: hsl(var(--muted-foreground));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.quick-panel-item-actions {
  display: flex;
  gap: 4px;
  margin-left: 8px;
}

.quick-panel-item-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
}

.quick-panel-icon-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 4px;
  font-size: 14px;
  opacity: 0.6;
  transition: opacity 0.1s;
}

.quick-panel-icon-btn:hover {
  opacity: 1;
  background: hsl(var(--accent));
}

.dark .quick-panel-icon-btn:hover {
  background: rgba(255, 255, 255, 0.1);
}

.quick-panel-empty {
  padding: 32px 16px;
  text-align: center;
  color: hsl(var(--muted-foreground));
}
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/index.css
git commit -m "feat: add shadcn/ui CSS variables and theme support"
```

---

### Task 6: 创建 shadcn/ui 组件

**Files:**
- Create: `src/renderer/components/ui/button.tsx`
- Create: `src/renderer/components/ui/input.tsx`
- Create: `src/renderer/components/ui/dialog.tsx`
- Create: `src/renderer/components/ui/switch.tsx`
- Create: `src/renderer/components/ui/select.tsx`
- Create: `src/renderer/components/ui/card.tsx`
- Create: `src/renderer/components/ui/badge.tsx`
- Create: `src/renderer/components/ui/label.tsx`
- Create: `src/renderer/components/ui/textarea.tsx`
- Create: `src/renderer/components/ui/separator.tsx`

- [ ] **Step 1: 创建 button.tsx**

```tsx
import * as React from 'react'
import { cn } from '../../lib/utils'

const buttonVariants = {
  variant: {
    default: 'bg-primary text-primary-foreground hover:bg-primary/90',
    destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
    outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
    ghost: 'hover:bg-accent hover:text-accent-foreground',
    link: 'text-primary underline-offset-4 hover:underline',
  },
  size: {
    default: 'h-10 px-4 py-2',
    sm: 'h-9 rounded-md px-3',
    lg: 'h-11 rounded-md px-8',
    icon: 'h-10 w-10',
  },
}

type Variant = keyof typeof buttonVariants.variant
type Size = keyof typeof buttonVariants.size

function getButtonClasses(variant: Variant = 'default', size: Size = 'default') {
  return cn(
    'inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
    buttonVariants.variant[variant],
    buttonVariants.size[size]
  )
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(getButtonClasses(variant, size), className)}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'

export { Button, getButtonClasses }
export type { Variant as ButtonVariant, Size as ButtonSize }
```

- [ ] **Step 2: 创建 input.tsx**

```tsx
import * as React from 'react'
import { cn } from '../../lib/utils'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = 'Input'

export { Input }
```

- [ ] **Step 3: 创建 dialog.tsx**

```tsx
import * as React from 'react'
import { cn } from '../../lib/utils'

interface DialogProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

function Dialog({ open, onOpenChange, children }: DialogProps) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50">
      <div
        className="fixed inset-0 bg-black/80"
        onClick={() => onOpenChange?.(false)}
      />
      {children}
    </div>
  )
}

const DialogContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 sm:rounded-lg',
      className
    )}
    {...props}
  >
    {children}
  </div>
))
DialogContent.displayName = 'DialogContent'

function DialogHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-col space-y-1.5 text-center sm:text-left', className)}
      {...props}
    />
  )
}

function DialogTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn('text-lg font-semibold leading-none tracking-tight', className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2', className)}
      {...props}
    />
  )
}

export { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter }
```

- [ ] **Step 4: 创建 switch.tsx**

```tsx
import * as React from 'react'
import { cn } from '../../lib/utils'

interface SwitchProps {
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
  className?: string
}

function Switch({ checked = false, onCheckedChange, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange?.(!checked)}
      className={cn(
        'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'bg-primary' : 'bg-input',
        className
      )}
    >
      <span
        className={cn(
          'pointer-events-none block h-5 w-5 rounded-full bg-background shadow-lg ring-0 transition-transform',
          checked ? 'translate-x-5' : 'translate-x-0'
        )}
      />
    </button>
  )
}

export { Switch }
```

- [ ] **Step 5: 创建 select.tsx**

```tsx
import * as React from 'react'
import { cn } from '../../lib/utils'

interface SelectOption {
  value: string
  label: string
}

interface SelectProps {
  value?: string
  onValueChange?: (value: string) => void
  options: SelectOption[]
  className?: string
  placeholder?: string
}

function Select({ value, onValueChange, options, className, placeholder }: SelectProps) {
  return (
    <select
      value={value}
      onChange={(e) => onValueChange?.(e.target.value)}
      className={cn(
        'flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

export { Select }
export type { SelectOption }
```

- [ ] **Step 6: 创建 card.tsx**

```tsx
import * as React from 'react'
import { cn } from '../../lib/utils'

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'rounded-lg border bg-card text-card-foreground shadow-sm',
      className
    )}
    {...props}
  />
))
Card.displayName = 'Card'

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex flex-col space-y-1.5 p-6', className)}
    {...props}
  />
))
CardHeader.displayName = 'CardHeader'

const CardTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn('text-2xl font-semibold leading-none tracking-tight', className)}
    {...props}
  />
))
CardTitle.displayName = 'CardTitle'

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
))
CardDescription.displayName = 'CardDescription'

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />
))
CardContent.displayName = 'CardContent'

export { Card, CardHeader, CardTitle, CardDescription, CardContent }
```

- [ ] **Step 7: 创建 badge.tsx**

```tsx
import * as React from 'react'
import { cn } from '../../lib/utils'

const badgeVariants = {
  variant: {
    default: 'border-transparent bg-primary text-primary-foreground hover:bg-primary/80',
    secondary: 'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',
    destructive: 'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80',
    outline: 'text-foreground',
  },
}

type BadgeVariant = keyof typeof badgeVariants.variant

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: BadgeVariant
}

function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
        badgeVariants.variant[variant],
        className
      )}
      {...props}
    />
  )
}

export { Badge }
```

- [ ] **Step 8: 创建 label.tsx**

```tsx
import * as React from 'react'
import { cn } from '../../lib/utils'

const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn(
      'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
      className
    )}
    {...props}
  />
))
Label.displayName = 'Label'

export { Label }
```

- [ ] **Step 9: 创建 textarea.tsx**

```tsx
import * as React from 'react'
import { cn } from '../../lib/utils'

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          'flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = 'Textarea'

export { Textarea }
```

- [ ] **Step 10: 创建 separator.tsx**

```tsx
import * as React from 'react'
import { cn } from '../../lib/utils'

interface SeparatorProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: 'horizontal' | 'vertical'
}

const Separator = React.forwardRef<HTMLDivElement, SeparatorProps>(
  ({ className, orientation = 'horizontal', ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'shrink-0 bg-border',
        orientation === 'horizontal' ? 'h-[1px] w-full' : 'h-full w-[1px]',
        className
      )}
      {...props}
    />
  )
)
Separator.displayName = 'Separator'

export { Separator }
```

- [ ] **Step 11: Commit**

```bash
git add src/renderer/components/ui/
git commit -m "feat: add shadcn/ui components (button, input, dialog, switch, select, card, badge, label, textarea, separator)"
```

---

### Task 7: 迁移 main.tsx

**Files:**
- Modify: `src/renderer/main.tsx`

- [ ] **Step 1: 读取当前 main.tsx**

Read: `src/renderer/main.tsx`

- [ ] **Step 2: 添加 i18n 导入**

在现有导入之前添加：

```typescript
import './lib/i18n'
```

- [ ] **Step 3: Commit**

```bash
git add src/renderer/main.tsx
git commit -m "feat: import i18n in main.tsx"
```

---

### Task 8: 迁移 Unlock.tsx

**Files:**
- Modify: `src/renderer/pages/Unlock.tsx`

- [ ] **Step 1: 读取当前 Unlock.tsx**

Read: `src/renderer/pages/Unlock.tsx`

- [ ] **Step 2: 替换整个文件**

```tsx
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'

interface UnlockProps {
  initialized: boolean
  onUnlock: () => void
}

export default function Unlock({ initialized, onUnlock }: UnlockProps) {
  const { t } = useTranslation()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (!initialized) {
        if (password.length < 8) {
          setError(t('unlock.passwordMinLength'))
          setLoading(false)
          return
        }
        if (password !== confirmPassword) {
          setError(t('unlock.passwordMismatch'))
          setLoading(false)
          return
        }
        await api.vaultCreate(password)
        onUnlock()
      } else {
        const success = await api.vaultUnlock(password)
        if (success) {
          onUnlock()
        } else {
          setError(t('unlock.incorrectPassword'))
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('app.error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center h-screen bg-background">
      <div className="w-full max-w-sm p-8 bg-card rounded-lg shadow-lg border border-border">
        <h1 className="text-2xl font-bold text-card-foreground text-center mb-2">
          {t('unlock.title')}
        </h1>
        <p className="text-muted-foreground text-center mb-6">
          {initialized ? t('unlock.enterPassword') : t('unlock.createPassword')}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Input
              type="password"
              placeholder={t('unlock.passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
          </div>

          {!initialized && (
            <div>
              <Input
                type="password"
                placeholder={t('unlock.confirmPlaceholder')}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          )}

          {error && (
            <p className="text-destructive text-sm">{error}</p>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full"
          >
            {loading ? t('unlock.working') : initialized ? t('unlock.unlock') : t('unlock.createVault')}
          </Button>
        </form>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/renderer/pages/Unlock.tsx
git commit -m "feat: migrate Unlock.tsx to shadcn/ui + i18n"
```

---

### Task 9: 迁移 VaultList.tsx

**Files:**
- Modify: `src/renderer/pages/VaultList.tsx`

- [ ] **Step 1: 读取当前 VaultList.tsx**

Read: `src/renderer/pages/VaultList.tsx`

- [ ] **Step 2: 替换整个文件**

```tsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'
import type { VaultEntry } from '../../../shared/types'
import EntryCard from '../components/EntryCard'
import SyncButton from '../components/SyncButton'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'

export default function VaultList() {
  const { t } = useTranslation()
  const [entries, setEntries] = useState<VaultEntry[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    loadEntries()
  }, [])

  const loadEntries = async () => {
    setLoading(true)
    const data = await api.entryList()
    setEntries(data)
    setLoading(false)
  }

  const handleSearch = async (q: string) => {
    setQuery(q)
    if (q.trim() === '') {
      await loadEntries()
    } else {
      const results = await api.entrySearch(q)
      setEntries(results)
    }
  }

  const handleLock = async () => {
    await api.vaultLock()
    window.location.reload()
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h1 className="text-xl font-bold text-foreground">{t('vault.title')}</h1>
        <div className="flex items-center gap-2">
          <SyncButton onSyncComplete={loadEntries} />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/settings')}
          >
            {t('vault.settings')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLock}
          >
            {t('vault.lock')}
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="p-4">
        <Input
          type="text"
          placeholder={t('vault.searchPlaceholder')}
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
        />
      </div>

      {/* Entry list */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {loading ? (
          <div className="text-muted-foreground text-center mt-8">{t('app.loading')}</div>
        ) : entries.length === 0 ? (
          <div className="text-muted-foreground text-center mt-8">
            {query ? t('vault.noResults') : t('vault.noEntries')}
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => (
              <EntryCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </div>

      {/* Add button */}
      <div className="p-4 border-t border-border">
        <Button
          onClick={() => navigate('/entry/new')}
          className="w-full"
        >
          {t('vault.addEntry')}
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/renderer/pages/VaultList.tsx
git commit -m "feat: migrate VaultList.tsx to shadcn/ui + i18n"
```

---

### Task 10: 迁移 EntryDetail.tsx

**Files:**
- Modify: `src/renderer/pages/EntryDetail.tsx`

- [ ] **Step 1: 读取当前 EntryDetail.tsx**

Read: `src/renderer/pages/EntryDetail.tsx`

- [ ] **Step 2: 替换整个文件**

```tsx
import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'
import type { VaultEntry, VaultEntryInput } from '../../../shared/types'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Textarea } from '../components/ui/textarea'

export default function EntryDetail() {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isNew = !id || id === 'new'

  const [entry, setEntry] = useState<VaultEntry | null>(null)
  const [form, setForm] = useState<VaultEntryInput>({
    title: '',
    username: '',
    password: '',
    url: '',
    notes: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isNew && id) {
      loadEntry(id)
    }
  }, [id, isNew])

  const loadEntry = async (entryId: string) => {
    setLoading(true)
    const data = await api.entryGet(entryId)
    if (data) {
      setEntry(data)
      setForm({
        title: data.title,
        username: data.username,
        password: data.password,
        url: data.url ?? '',
        notes: data.notes ?? ''
      })
    }
    setLoading(false)
  }

  const handleSave = async () => {
    if (!form.title || !form.username || !form.password) {
      setError(t('entry.requiredFields'))
      return
    }

    setSaving(true)
    setError('')

    try {
      if (isNew) {
        await api.entryCreate(form)
      } else if (id) {
        await api.entryUpdate(id, form)
      }
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : t('app.error'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!id) return
    if (!confirm(t('entry.deleteConfirm'))) return

    await api.entryDelete(id)
    navigate('/')
  }

  const handleCopyPassword = async () => {
    await navigator.clipboard.writeText(form.password)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background text-foreground">
        {t('app.loading')}
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
        >
          {t('entry.back')}
        </Button>
        <h1 className="text-xl font-bold text-foreground">
          {isNew ? t('entry.newEntry') : t('entry.editEntry')}
        </h1>
        <div className="flex gap-2">
          {!isNew && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              className="text-destructive hover:text-destructive"
            >
              {t('entry.delete')}
            </Button>
          )}
          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? t('entry.saving') : t('entry.save')}
          </Button>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {error && (
          <p className="text-destructive text-sm">{error}</p>
        )}

        <div className="space-y-2">
          <Label>{t('entry.title')}</Label>
          <Input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder={t('entry.placeholders.title')}
          />
        </div>

        <div className="space-y-2">
          <Label>{t('entry.username')}</Label>
          <Input
            type="text"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            placeholder={t('entry.placeholders.username')}
          />
        </div>

        <div className="space-y-2">
          <Label>{t('entry.password')}</Label>
          <div className="flex gap-2">
            <Input
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={t('entry.placeholders.password')}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? t('entry.hide') : t('entry.show')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyPassword}
            >
              {t('entry.copy')}
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label>{t('entry.url')}</Label>
          <Input
            type="text"
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
            placeholder={t('entry.placeholders.url')}
          />
        </div>

        <div className="space-y-2">
          <Label>{t('entry.notes')}</Label>
          <Textarea
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder={t('entry.placeholders.notes')}
          />
        </div>

        {entry && (
          <div className="text-xs text-muted-foreground pt-4 border-t border-border">
            <p>{t('entry.created')}: {new Date(entry.createdAt).toLocaleString()}</p>
            <p>{t('entry.updated')}: {new Date(entry.updatedAt).toLocaleString()}</p>
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/renderer/pages/EntryDetail.tsx
git commit -m "feat: migrate EntryDetail.tsx to shadcn/ui + i18n"
```

---

### Task 11: 迁移 Settings.tsx（含主题/语言切换）

**Files:**
- Modify: `src/renderer/pages/Settings.tsx`

- [ ] **Step 1: 读取当前 Settings.tsx**

Read: `src/renderer/pages/Settings.tsx`

- [ ] **Step 2: 替换整个文件**

```tsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'
import { useTheme } from '../contexts/ThemeContext'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Switch } from '../components/ui/switch'
import { Select } from '../components/ui/select'
import { Separator } from '../components/ui/separator'

const languageOptions = [
  { value: 'zh-CN', label: '中文' },
  { value: 'en-US', label: 'English' }
]

export default function Settings() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [syncStatus, setSyncStatus] = useState<{ configured: boolean; lastSync?: number }>({ configured: false })

  useEffect(() => {
    loadSyncStatus()
  }, [])

  const loadSyncStatus = async () => {
    const status = await api.syncStatus()
    setSyncStatus(status)
  }

  const handleClearSyncConfig = async () => {
    await api.syncClearConfig()
    setSyncStatus({ configured: false })
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (newPassword.length < 8) {
      setError(t('settings.passwordMinLength'))
      return
    }

    if (newPassword !== confirmPassword) {
      setError(t('settings.passwordMismatch'))
      return
    }

    setLoading(true)

    try {
      const result = await api.settingsChangeMasterPassword(oldPassword, newPassword)
      if (result) {
        setSuccess(t('settings.passwordChanged'))
        setOldPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        setError(t('settings.incorrectCurrentPassword'))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('app.error'))
    } finally {
      setLoading(false)
    }
  }

  const handleLanguageChange = (lang: string) => {
    i18n.changeLanguage(lang)
    localStorage.setItem('language', lang)
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
        >
          {t('settings.back')}
        </Button>
        <h1 className="text-xl font-bold text-foreground">{t('settings.title')}</h1>
        <div className="w-10"></div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-md mx-auto space-y-6">
          {/* Change Password */}
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4">{t('settings.changePassword')}</h2>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-2">
                <Label>{t('settings.currentPassword')}</Label>
                <Input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="space-y-2">
                <Label>{t('settings.newPassword')}</Label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>{t('settings.confirmPassword')}</Label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              {error && (
                <p className="text-destructive text-sm">{error}</p>
              )}

              {success && (
                <p className="text-green-500 text-sm">{success}</p>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full"
              >
                {loading ? t('settings.changing') : t('settings.changePasswordBtn')}
              </Button>
            </form>
          </div>

          <Separator />

          {/* Appearance */}
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4">{t('settings.appearance')}</h2>
            <div className="flex items-center justify-between p-4 bg-card rounded-lg border border-border">
              <Label>{t('settings.darkMode')}</Label>
              <Switch
                checked={theme === 'dark'}
                onCheckedChange={toggleTheme}
              />
            </div>
          </div>

          <Separator />

          {/* Language */}
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4">{t('settings.language')}</h2>
            <div className="p-4 bg-card rounded-lg border border-border">
              <div className="flex items-center justify-between">
                <Label>{t('settings.languageLabel')}</Label>
                <Select
                  value={i18n.language}
                  onValueChange={handleLanguageChange}
                  options={languageOptions}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Cloud Sync */}
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4">{t('settings.cloudSync')}</h2>

            <div className="space-y-4">
              <div className="p-4 bg-card rounded-lg border border-border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-foreground">{t('settings.syncStatus')}</span>
                  <span className={syncStatus.configured ? 'text-green-500' : 'text-muted-foreground'}>
                    {syncStatus.configured ? t('settings.configured') : t('settings.notConfigured')}
                  </span>
                </div>

                {syncStatus.lastSync && (
                  <p className="text-sm text-muted-foreground">
                    {t('settings.lastSynced')}: {new Date(syncStatus.lastSync).toLocaleString()}
                  </p>
                )}
              </div>

              {syncStatus.configured && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearSyncConfig}
                  className="text-destructive hover:text-destructive"
                >
                  {t('settings.clearSyncConfig')}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/renderer/pages/Settings.tsx
git commit -m "feat: migrate Settings.tsx with theme and language toggles"
```

---

### Task 12: 迁移 EntryCard.tsx

**Files:**
- Modify: `src/renderer/components/EntryCard.tsx`

- [ ] **Step 1: 读取当前 EntryCard.tsx**

Read: `src/renderer/components/EntryCard.tsx`

- [ ] **Step 2: 替换整个文件**

```tsx
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { VaultEntry } from '../../../shared/types'
import { Card } from './ui/card'
import { Badge } from './ui/badge'

interface EntryCardProps {
  entry: VaultEntry
}

export default function EntryCard({ entry }: EntryCardProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const domain = entry.url
    ? entry.url.replace(/^https?:\/\//, '').split('/')[0]
    : null

  return (
    <button
      onClick={() => navigate(`/entry/${entry.id}`)}
      className="w-full text-left"
    >
      <Card className="flex items-center gap-4 p-4 hover:bg-accent hover:border-accent-foreground/20 transition-colors cursor-pointer">
        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground font-bold text-sm shrink-0">
          {entry.title.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-card-foreground font-medium truncate">{entry.title}</div>
          <div className="text-muted-foreground text-sm truncate">{entry.username}</div>
        </div>
        {domain && (
          <Badge variant="secondary" className="truncate max-w-[120px]">{domain}</Badge>
        )}
      </Card>
    </button>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/renderer/components/EntryCard.tsx
git commit -m "feat: migrate EntryCard.tsx to shadcn/ui + i18n"
```

---

### Task 13: 迁移 SyncButton.tsx 和 SyncDialog.tsx

**Files:**
- Modify: `src/renderer/components/SyncButton.tsx`
- Modify: `src/renderer/components/SyncDialog.tsx`

- [ ] **Step 1: 读取 SyncButton.tsx 和 SyncDialog.tsx**

Read: `src/renderer/components/SyncButton.tsx`
Read: `src/renderer/components/SyncDialog.tsx`

- [ ] **Step 2: 替换 SyncButton.tsx**

```tsx
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'
import SyncDialog from './SyncDialog'

export default function SyncButton({ onSyncComplete }: { onSyncComplete?: () => void }) {
  const { t } = useTranslation()
  const [showDialog, setShowDialog] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')

  useEffect(() => {
    checkSyncStatus()
  }, [])

  const checkSyncStatus = async () => {
    const syncStatus = await api.syncStatus()
    if (!syncStatus.configured) {
      // Show configuration dialog on first use
    }
  }

  const handleSync = async () => {
    setSyncing(true)
    setStatus('idle')

    try {
      const result = await api.syncUpload()
      if (result.success) {
        setStatus('success')
      } else {
        setStatus('error')
      }
    } catch (error) {
      setStatus('error')
    } finally {
      setSyncing(false)
      setTimeout(() => setStatus('idle'), 3000)
    }
  }

  return (
    <>
      <button
        onClick={() => setShowDialog(true)}
        className={`p-2 rounded-md transition-colors ${
          syncing
            ? 'animate-spin text-primary'
            : status === 'success'
            ? 'text-green-500'
            : status === 'error'
            ? 'text-destructive'
            : 'text-muted-foreground hover:text-foreground'
        }`}
        disabled={syncing}
        title={t('settings.cloudSync')}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path d="M5.5 16a3.5 3.5 0 01-.369-6.98 4 4 0 117.753-1.977A4.5 4.5 0 1113.5 16h-8z" />
        </svg>
      </button>

      {showDialog && (
        <SyncDialog onClose={() => setShowDialog(false)} onSyncComplete={onSyncComplete} />
      )}
    </>
  )
}
```

- [ ] **Step 3: 替换 SyncDialog.tsx**

```tsx
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'

interface SyncDialogProps {
  onClose: () => void
  onSyncComplete?: () => void
}

export default function SyncDialog({ onClose, onSyncComplete }: SyncDialogProps) {
  const { t } = useTranslation()
  const [webdavUrl, setWebdavUrl] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async () => {
    if (!webdavUrl || !username || !password) {
      setError(t('entry.requiredFields'))
      return
    }

    setLoading(true)
    setError('')

    try {
      await api.syncSaveConfig({ url: webdavUrl, username, password })
      await api.syncUpload()
      onSyncComplete?.()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('app.error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('settings.cloudSync')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>WebDAV URL</Label>
            <Input
              type="url"
              value={webdavUrl}
              onChange={(e) => setWebdavUrl(e.target.value)}
              placeholder="https://example.com/webdav"
            />
          </div>

          <div className="space-y-2">
            <Label>{t('entry.username')}</Label>
            <Input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>{t('entry.password')}</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <p className="text-destructive text-sm">{error}</p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? t('settings.changing') : t('common.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/renderer/components/SyncButton.tsx src/renderer/components/SyncDialog.tsx
git commit -m "feat: migrate SyncButton and SyncDialog to shadcn/ui + i18n"
```

---

### Task 14: 迁移 QuickPanel.tsx

**Files:**
- Modify: `src/renderer/pages/QuickPanel.tsx`

- [ ] **Step 1: 读取当前 QuickPanel.tsx**

Read: `src/renderer/pages/QuickPanel.tsx`

- [ ] **Step 2: 添加 i18n 导入和翻译**

在文件顶部添加导入：

```typescript
import { useTranslation } from 'react-i18next'
```

在组件内部添加：

```typescript
const { t } = useTranslation()
```

替换所有硬编码文字：
- `"Search entries..."` → `{t('quickPanel.searchPlaceholder')}`
- `"No matching entries"` → `{t('quickPanel.noResults')}`
- `"Fill username"` → `{t('quickPanel.fillUsername')}`
- `"Fill password"` → `{t('quickPanel.fillPassword')}`

- [ ] **Step 3: Commit**

```bash
git add src/renderer/pages/QuickPanel.tsx
git commit -m "feat: add i18n to QuickPanel.tsx"
```

---

### Task 15: 更新 App.tsx

**Files:**
- Modify: `src/renderer/App.tsx`

- [ ] **Step 1: 读取当前 App.tsx**

Read: `src/renderer/App.tsx`

- [ ] **Step 2: 添加 ThemeProvider 包裹**

在导入中添加：

```typescript
import { ThemeProvider } from './contexts/ThemeContext'
import { useTranslation } from 'react-i18next'
```

在组件中使用 i18n：

```typescript
const { t } = useTranslation()
```

用 `<ThemeProvider>` 包裹整个应用：

```tsx
export default function App() {
  // ... 现有状态逻辑

  return (
    <ThemeProvider>
      {/* 现有内容 */}
    </ThemeProvider>
  )
}
```

替换所有硬编码文字为 `t()` 调用。

- [ ] **Step 3: Commit**

```bash
git add src/renderer/App.tsx
git commit -m "feat: wrap App.tsx with ThemeProvider and add i18n"
```

---

### Task 16: 验证

**Files:**
- None (verification only)

- [ ] **Step 1: 启动开发服务器**

```bash
pnpm dev
```

- [ ] **Step 2: 验证亮色模式**

- 打开 Settings 页面
- 切换主题开关到亮色模式
- 检查所有页面是否正常显示亮色主题
- 刷新页面，确认主题保持亮色

- [ ] **Step 3: 验证暗色模式**

- 切换主题开关到暗色模式
- 检查所有页面是否正常显示暗色主题
- 刷新页面，确认主题保持暗色

- [ ] **Step 4: 验证中文语言**

- 确认当前语言为中文
- 检查所有页面的文字是否为中文
- 刷新页面，确认语言保持中文

- [ ] **Step 5: 验证英文语言**

- 在 Settings 切换语言到 English
- 检查所有页面的文字是否为英文
- 刷新页面，确认语言保持英文

- [ ] **Step 6: 验证 QuickPanel**

- 打开 QuickPanel
- 检查搜索框 placeholder 是否正确
- 检查空状态文字是否正确
- 切换主题，检查 QuickPanel 是否正常显示

- [ ] **Step 7: 验证所有交互功能**

- 搜索功能正常
- 添加条目正常
- 编辑条目正常
- 删除条目正常
- 云同步功能正常
- 修改密码功能正常

- [ ] **Step 8: 最终 Commit**

```bash
git add -A
git commit -m "feat: complete shadcn/ui migration with theme and i18n support"
```
