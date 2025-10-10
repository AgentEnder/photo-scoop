# Documentation Site

This package contains the landing page and documentation for the PhotoScoop.

## Overview

A static HTML site that explains:

-   What the tool does
-   How to use it
-   Privacy policy (emphasizing local-only storage)
-   Data deletion instructions (explaining we don't store any data)

## Structure

```
packages/docs-site/
├── index.html          # Main landing page
├── styles.css          # Styling
├── images/            # SVG placeholders and graphics
│   ├── logo.svg
│   ├── app-screenshot.svg
│   ├── step-1-login.svg
│   ├── step-2-settings.svg
│   ├── step-3-export.svg
│   ├── step-4-results.svg
│   ├── tech-tauri.svg
│   ├── tech-react.svg
│   ├── tech-typescript.svg
│   └── tech-rust.svg
└── project.json       # Nx configuration
```

## Key Sections

### 🏠 Hero Section

-   Eye-catching introduction
-   Download CTA buttons
-   App screenshot

### ✨ Features Section

-   Complete export capabilities
-   Smart organization with templates
-   Pause/resume functionality
-   Privacy-first approach
-   Flexible naming templates
-   Progress tracking

### 📖 How It Works

-   Step-by-step guide with visual placeholders
-   Authentication flow
-   Settings configuration
-   Export process
-   Results

### 🔐 Privacy Policy

**Key Message:** We don't handle your data because we're a desktop app.

Explains:

-   No cloud storage
-   No data collection
-   No tracking
-   Local authentication only
-   Open source and auditable

### 🗑️ Data Deletion

**Key Message:** All data is on your machine, not ours.

Instructions for:

-   Revoking Facebook app permissions
-   Deleting downloaded photos
-   Removing app data from your computer

## Development

### Preview Locally

```bash
# Using nx
nx serve docs-site

# Or directly with any static file server
npx serve packages/docs-site -p 3000
```

Then open http://localhost:3000 in your browser.

### Deploy to GitHub Pages

```bash
# Deploy the site
nx deploy docs-site
```

This will:

1. Build the site (no-op for static HTML)
2. Deploy to the `gh-pages` branch
3. Make it available at your GitHub Pages URL

## Configuration

The deployment is configured in `project.json` using `@jscutlery/nx-github-pages`:

-   **Output Path:** `packages/docs-site`
-   **Branch:** `gh-pages`
-   **Message:** "Deploy documentation site [skip ci]"

## Customization

### Update Links

Replace placeholder GitHub links in `index.html`:

-   Repository URL: `https://github.com/yourusername/photo-scoop`
-   Download links
-   Issue tracker
-   Documentation wiki

### Replace Placeholder Images

The site currently uses SVG placeholders. You can replace these with:

-   Real app screenshots
-   Actual logo
-   High-quality tech stack logos

### Update Contact Information

Update the privacy email in the footer and data deletion sections.

## Privacy & Data Deletion Policy

The site emphasizes that:

1. **We never receive your data** - The app runs locally on the user's machine
2. **No servers, no storage** - We don't have infrastructure to store data
3. **To delete data:** Users simply uninstall the app and delete their local files
4. **Facebook permissions:** Can be revoked through Facebook's settings

This is a key selling point and required for Facebook App Review approval.

## Requirements for Facebook App Review

Facebook requires all apps to have:

-   ✅ Privacy Policy URL
-   ✅ Data Deletion Instructions URL
-   ✅ Terms of Service (optional but recommended)

This documentation site fulfills these requirements by clearly explaining:

-   How user data is handled (it isn't - stays local)
-   How to delete data (delete local files, revoke FB permissions)
-   The open-source nature of the project

## License

MIT License - Same as the parent project
