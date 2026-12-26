# CloakBrowser Patch

> [!NOTE]
> This project is built with the help of LLMs.  
> Just drop this project to your AI Agent, and it will do everything for you.

This is a license patch for CloakBrowser, allowing fully offline usage.

## Requirements

This patch is built for:

- Linux x64
- cloakbrowser-pro `159.0.8154.58.4` (stable) / `159.0.8154.58.6` (preview)
- `cloakbrowser` library 0.8.1

Will be updated frequently as long as I have enough tokens.

## Usage

First, clone this repository.

### Patching the Wrapper

Assuming that you're using `pnpm` for package management.

After initializing the project, create a file named `pnpm-workspace.yaml`, and write:

```yaml
patchedDependencies:
  cloakbrowser@0.8.1: patches/cloakbrowser@0.8.1.patch
```

Then run `pnpm add cloakbrowser@0.8.1 --save-exact`.

### Patching the Binary

1. Download cloakbrowser, where a valid licensing key is required.

   Stable:

   ```bash
   CLOAKBROWSER_LICENSE_KEY=<key> pnpm exec cloakbrowser install 159.0.8154.58.4
   ```

   Preview:

   ```bash
   CLOAKBROWSER_LICENSE_KEY=<key> CLOAKBROWSER_RELEASE_CHANNEL=preview pnpm exec cloakbrowser install 159.0.8154.58.6
   ```

   Passing a version to `install <version>` also updates that channel's marker, so following key-less launches use the installed build.

2. Execute `node patch-cloakbrowser.mjs`. It patches every supported cached build (stable and preview).

All done. This browser is able to run without a key and concurrency/session-lifetime restrictions.

## The Wrapper Patch

- Removed license validity check
- Allowed to pin to/download a specific binary version
- Supported stable and preview builds

## License

[MITNC 1.1 License](/LICENSE.txt)
