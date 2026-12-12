# ColorJS-X

[简体中文](README.md) · [English](README.en.md)

ColorJS-X is a **starter framework for uni-app x**. It provides application configuration, a shared HTTP request layer, session handling, route guards, and source-only release checks. It ships with [ColorUI-X](https://github.com/jianweie/ColorUI-X) components, but the default UI uses the framework's built-in styles.

- [Primary repository on GitHub](https://github.com/jianweie/ColorJS-X) · [Alternate repository on Gitee](https://gitee.com/jianweie/ColorJS-X)
- [npm package v0.1.1](https://registry.npmjs.org/colorjs-x/0.1.1)

## Installation and running

### Install from npm

With Node.js and npm available, run these commands in an empty download directory:

```bash
npm install colorjs-x@0.1.1 --registry=https://registry.npmjs.org/
node -e "const fs = require('node:fs'); const target = '../my-colorjs-app'; if (fs.existsSync(target)) throw new Error('my-colorjs-app already exists'); fs.cpSync('node_modules/colorjs-x', target, { recursive: true })"
```

1. In HBuilderX, open the new `my-colorjs-app/` directory next to the download directory. Its root contains `App.uvue`, `manifest.json`, and `pages.json`. If the destination already exists, the copy command stops. Choose a new project directory name.
2. Select a configuration in `config/app.uts`. For a first run, use `account.uts` or `content.uts` with mock data. The default remote configuration requires a working backend.
3. Run on an Android device or in WeChat DevTools. The optional ColorUI-X components are already included.

### Install from source

Download and extract the [v0.1.1 source ZIP from GitHub](https://github.com/jianweie/ColorJS-X/archive/refs/tags/v0.1.1.zip). In HBuilderX, open the repository root containing `manifest.json` and follow the same configuration and run steps. Use the source distribution if you need development tests or release checks.

## Configuration profiles

`config/app.uts` selects the active profile. Environment flags do not switch profiles automatically.

| Profile | Data | Sign-in | Use case |
| --- | --- | --- | --- |
| `release.uts` | Remote | Configurable username and password | Production; selected by default |
| `account.uts` | Mock | Simulated sign-in | Trying account and session flows |
| `content.uts` | Mock | Anonymous | Public content applications |
| `pro.uts` / `password-pro.uts` | Remote | Pro profile or general username and password | Integration with a demo backend |

## Optional ColorUI-X components

The framework's built-in styles, storage, and navigation do not require ColorUI-X. To use the bundled `cu-` components:

1. Keep `uni_modules/colorui-x/`. You do not need to install `colorui-x` separately.
2. Set `ui.provider` in the active profile to `colorui-x`.
3. In `App.uvue`, load the component library's [global styles](https://github.com/jianweie/ColorUI-X/blob/master/README.en.md#load-global-styles) and import `initTheme` and `initLocale` from the bundled library's `store/theme.uts` and `store/locale.uts`.

If the active profile and `App.uvue` still use the built-in provider, you can remove the optional component directory as long as your own pages do not reference it.

## Project layout

| Directory | Purpose |
| --- | --- |
| `pages/`, `api/` | Application pages and business API calls |
| `config/`, `types/` | Application configuration and shared types |
| `utils/`, `stores/` | Request utilities, session, theme, and locale state |
| `router/`, `services/` | Route guards, configuration rules, and authentication strategies |
| `theme/`, `uni_modules/` | Built-in styles and optional bundled components |
| `tests/`, `scripts/` | Development tests and release checks, available in the source repository |

Pages should call functions in `api/`, rather than call `uni.request` directly. `utils/request.uts` is the shared request entry point for both mock and remote data.

## Source-only checks

From the source repository root:

```bash
npm install
npm run check:config
npm run test:all
npm run release:check
```

HBuilderX does not automatically run `release:check` when publishing a native app. The npm package does not include the test and release-check files.

## Platform verification

The source repository documents Android and WeChat Mini Program sign-in verification and an Android build in vapor mode. iOS has not been tested.
