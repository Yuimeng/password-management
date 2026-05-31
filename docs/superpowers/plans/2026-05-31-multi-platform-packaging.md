# Multi-Platform Electron Packaging Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Configure the Electron password manager project to be packaged for Windows, macOS, and Linux using electron-builder.

**Architecture:** Install electron-builder as a dev dependency, create a comprehensive builder configuration that handles native modules (better-sqlite3, argon2), and add platform-specific build scripts to package.json.

**Tech Stack:** electron-builder, electron-vite, Node.js native modules

---

## File Structure

- `package.json` - Add build configuration and scripts
- `electron-builder.yml` - Centralized builder configuration (optional, can be in package.json)
- `build/` - Build resources directory (icons, entitlements, etc.)

---

### Task 1: Install electron-builder and configure package.json

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install electron-builder**

```bash
cd C:\Users\ok\Desktop\code\electron\password-manager
pnpm add -D electron-builder
```

- [ ] **Step 2: Add build configuration to package.json**

Add the following `build` section to `package.json`:

```json
{
  "build": {
    "appId": "com.password-manager.app",
    "productName": "Password Manager",
    "directories": {
      "output": "release"
    },
    "files": [
      "out/**/*",
      "node_modules/**/*",
      "!node_modules/**/*/{test,tests,__tests__}/**",
      "!node_modules/**/*.{md,ts,js.map}",
      "!node_modules/.pnpm/**"
    ],
    "extraResources": [
      {
        "from": "src/main/native-host.py",
        "to": "native-host.py"
      }
    ],
    "win": {
      "target": [
        {
          "target": "nsis",
          "arch": ["x64", "arm64"]
        },
        {
          "target": "portable",
          "arch": ["x64"]
        }
      ],
      "icon": "build/icon.ico"
    },
    "mac": {
      "target": [
        {
          "target": "dmg",
          "arch": ["x64", "arm64"]
        },
        {
          "target": "zip",
          "arch": ["x64", "arm64"]
        }
      ],
      "icon": "build/icon.icns",
      "category": "public.app-category.productivity",
      "hardenedRuntime": true,
      "gatekeeperAssess": false,
      "entitlements": "build/entitlements.mac.plist",
      "entitlementsInherit": "build/entitlements.mac.plist"
    },
    "linux": {
      "target": [
        {
          "target": "AppImage",
          "arch": ["x64", "arm64"]
        },
        {
          "target": "deb",
          "arch": ["x64", "arm64"]
        },
        {
          "target": "rpm",
          "arch": ["x64"]
        }
      ],
      "icon": "build/icons",
      "category": "Utility",
      "desktop": {
        "StartupNotify": "true",
        "Terminal": "false",
        "Encoding": "UTF-8"
      }
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "installerIcon": "build/icon.ico",
      "uninstallerIcon": "build/icon.ico",
      "installerHeaderIcon": "build/icon.ico",
      "createDesktopShortcut": true,
      "createStartMenuShortcut": true,
      "shortcutName": "Password Manager"
    },
    "dmg": {
      "contents": [
        { "x": 130, "y": 220 },
        { "x": 410, "y": 220, "type": "link", "path": "/Applications" }
      ]
    }
  }
}
```

- [ ] **Step 3: Add build scripts to package.json**

Add these scripts to the `scripts` section:

```json
{
  "scripts": {
    "build:win": "electron-vite build && electron-builder --win",
    "build:mac": "electron-vite build && electron-builder --mac",
    "build:linux": "electron-vite build && electron-builder --linux",
    "build:all": "electron-vite build && electron-builder --win --mac --linux",
    "build:unpack": "electron-vite build && electron-builder --dir"
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "feat: add electron-builder for multi-platform packaging"
```

---

### Task 2: Create build resources directory

**Files:**
- Create: `build/` directory
- Create: `build/entitlements.mac.plist`
- Create: `build/README.md`

- [ ] **Step 1: Create build directory**

```bash
mkdir -p C:\Users\ok\Desktop\code\electron\password-manager\build
```

- [ ] **Step 2: Create macOS entitlements file**

Create `build/entitlements.mac.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>com.apple.security.cs.allow-jit</key>
    <true/>
    <key>com.apple.security.cs.allow-unsigned-executable-memory</key>
    <true/>
    <key>com.apple.security.cs.allow-dyld-environment-variables</key>
    <true/>
    <key>com.apple.security.network.client</key>
    <true/>
    <key>com.apple.security.network.server</key>
    <true/>
    <key>com.apple.security.files.user-selected.read-write</key>
    <true/>
    <key>com.apple.security.files.downloads.read-write</key>
    <true/>
</dict>
</plist>
```

- [ ] **Step 3: Create build README**

Create `build/README.md` with instructions for adding icons:

```markdown
# Build Resources

Place your application icons in this directory:

## Windows
- `icon.ico` - Windows icon (256x256 recommended)

## macOS
- `icon.icns` - macOS icon (1024x1024 recommended)

## Linux
- `icons/` directory with PNG files:
  - `16x16.png`
  - `32x32.png`
  - `48x48.png`
  - `64x64.png`
  - `128x128.png`
  - `256x256.png`
  - `512x512.png`
  - `1024x1024.png`

You can use tools like:
- [electron-icon-maker](https://github.com/nicedoc/electron-icon-maker)
- [png2icons](https://github.com/nicedoc/png2icons)
- Online converters
```

- [ ] **Step 4: Commit**

```bash
git add build/
git commit -m "feat: add build resources directory with macOS entitlements"
```

---

### Task 3: Handle native modules (better-sqlite3, argon2)

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Add native module rebuild script**

Add to `scripts` section:

```json
{
  "scripts": {
    "postinstall": "electron-builder install-app-deps"
  }
}
```

- [ ] **Step 2: Configure electron-builder to handle native modules**

Add to the `build` section in `package.json`:

```json
{
  "build": {
    "nativeRebuilder": true,
    "nodeGypRebuild": true,
    "npmRebuild": true
  }
}
```

- [ ] **Step 3: Test native module rebuild**

```bash
cd C:\Users\ok\Desktop\code\electron\password-manager
pnpm run postinstall
```

- [ ] **Step 4: Commit**

```bash
git add package.json
git commit -m "feat: configure native module rebuilding for packaging"
```

---

### Task 4: Create platform-specific build icons (placeholder)

**Files:**
- Create: `build/icon.ico` (placeholder)
- Create: `build/icon.icns` (placeholder)
- Create: `build/icons/` directory

- [ ] **Step 1: Create placeholder icon directory**

```bash
mkdir -p C:\Users\ok\Desktop\code\electron\password-manager\build\icons
```

- [ ] **Step 2: Create a simple placeholder icon script**

Create `scripts/create-icons.js`:

```javascript
const fs = require('fs');
const path = require('path');

// Create a simple 1x1 pixel PNG as placeholder
// In production, replace with actual icons
const pngHeader = Buffer.from([
  0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
  0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, // IHDR chunk
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, // 1x1 pixel
  0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, // 8-bit RGB
  0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41, // IDAT chunk
  0x54, 0x08, 0xD7, 0x63, 0xF8, 0xCF, 0xC0, 0x00, // compressed data
  0x00, 0x00, 0x02, 0x00, 0x01, 0xE2, 0x21, 0xBC, // checksum
  0x33, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, // IEND chunk
  0x44, 0xAE, 0x42, 0x60, 0x82
]);

const iconsDir = path.join(__dirname, '..', 'build', 'icons');

// Create placeholder PNGs for Linux
const sizes = [16, 32, 48, 64, 128, 256, 512, 1024];
sizes.forEach(size => {
  const iconPath = path.join(iconsDir, `${size}x${size}.png`);
  if (!fs.existsSync(iconPath)) {
    fs.writeFileSync(iconPath, pngHeader);
    console.log(`Created placeholder: ${iconPath}`);
  }
});

console.log('Placeholder icons created. Replace with actual icons for production.');
```

- [ ] **Step 3: Run icon creation script**

```bash
cd C:\Users\ok\Desktop\code\electron\password-manager
node scripts/create-icons.js
```

- [ ] **Step 4: Commit**

```bash
git add build/icons/ scripts/create-icons.js
git commit -m "feat: add placeholder icons for Linux builds"
```

---

### Task 5: Test packaging

**Files:**
- None (testing only)

- [ ] **Step 1: Build the project**

```bash
cd C:\Users\ok\Desktop\code\electron\password-manager
pnpm run build
```

- [ ] **Step 2: Test unpacked build**

```bash
pnpm run build:unpack
```

- [ ] **Step 3: Verify output directory**

```bash
ls -la release/
```

- [ ] **Step 4: Test platform-specific build (Windows)**

```bash
pnpm run build:win
```

- [ ] **Step 5: Verify installer creation**

```bash
ls -la release/*.exe
```

---

### Task 6: Add CI/CD configuration (optional)

**Files:**
- Create: `.github/workflows/build.yml`

- [ ] **Step 1: Create GitHub Actions workflow**

Create `.github/workflows/build.yml`:

```yaml
name: Build

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  build:
    runs-on: ${{ matrix.os }}
    
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest, macos-latest]
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Setup Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '20'
    
    - name: Setup pnpm
      uses: pnpm/action-setup@v2
      with:
        version: 8
    
    - name: Install dependencies
      run: pnpm install
    
    - name: Build Electron app
      run: pnpm run build
    
    - name: Package Electron app
      run: pnpm run build:${{ matrix.os == 'ubuntu-latest' && 'linux' || matrix.os == 'windows-latest' && 'win' || 'mac' }}
    
    - name: Upload artifacts
      uses: actions/upload-artifact@v4
      with:
        name: release-${{ matrix.os }}
        path: release/
```

- [ ] **Step 2: Commit**

```bash
git add .github/workflows/build.yml
git commit -m "ci: add multi-platform build workflow"
```

---

## Summary

After completing this plan, you will have:

1. ✅ electron-builder installed and configured
2. ✅ Multi-platform build scripts (Windows, macOS, Linux)
3. ✅ Native module handling configured
4. ✅ Build resources directory with macOS entitlements
5. ✅ Placeholder icons for Linux builds
6. ✅ Optional CI/CD configuration

**Next Steps:**
1. Replace placeholder icons with actual application icons
2. Configure code signing certificates for production builds
3. Set up auto-update functionality if needed
4. Test builds on target platforms

**Commands to run:**
```bash
# Install dependencies
pnpm install

# Build for current platform
pnpm run build:win  # Windows
pnpm run build:mac  # macOS
pnpm run build:linux  # Linux

# Build for all platforms
pnpm run build:all
```