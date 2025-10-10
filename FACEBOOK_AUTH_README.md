# Tauri Facebook Authentication App

A desktop application built with Tauri and React that demonstrates Facebook OAuth authentication using the manual login flow.

## Features

-   ✅ Facebook OAuth 2.0 authentication for desktop apps
-   ✅ Manual login flow implementation (no SDK required)
-   ✅ Secure token handling with CSRF protection
-   ✅ User profile display with name, email, and profile picture
-   ✅ Access token management with expiration tracking
-   ✅ Persistent authentication state (survives app restarts)
-   ✅ Clean, modern UI with dark mode support

## Prerequisites

Before you begin, ensure you have the following installed:

-   **Node.js** (v16 or later) - [Download](https://nodejs.org/)
-   **pnpm** package manager - Install via: `npm install -g pnpm`
-   **Rust** (for Tauri) - [Install via rustup](https://rustup.rs/)
-   **Facebook Developer Account** - [Sign up](https://developers.facebook.com/)

## Facebook App Setup

### Step 1: Create a Facebook App

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Click "My Apps" → "Create App"
3. Choose "Consumer" as the app type
4. Fill in your app details:
    - App Name: Choose a name for your app
    - App Contact Email: Your email address
5. Click "Create App"

### Step 2: Add Facebook Login Product

1. In your app dashboard, click "Add Products"
2. Find "Facebook Login" and click "Set Up"
3. Choose "Other" as the platform (since we're building a desktop app)

### Step 3: Configure OAuth Settings

1. Go to "Facebook Login" → "Settings" in the left sidebar
2. Under "Client OAuth Settings", add the following:
    - **Valid OAuth Redirect URIs**: `https://www.facebook.com/connect/login_success.html`
    - Enable "Client OAuth Login"
    - Enable "Web OAuth Login"
3. Click "Save Changes"

### Step 4: Get Your Credentials

1. Go to "Settings" → "Basic" in the left sidebar
2. Copy your **App ID** and **App Secret**
3. Keep these values secure - you'll need them in the next step

## Installation & Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Create a `.env` file in the root directory and add your Facebook credentials:

```env
VITE_FACEBOOK_APP_ID=your_facebook_app_id_here
VITE_REDIRECT_URI=https://www.facebook.com/connect/login_success.html
```

**Important:** Replace `your_facebook_app_id_here` and `your_facebook_app_secret_here` with your actual Facebook App credentials from Step 4 above.

### 3. Run the development server

```bash
pnpm tauri dev
```

This will:

-   Start the Vite development server
-   Compile the Rust backend
-   Launch the desktop application

## Usage

### Login Flow

1. **Click "Login with Facebook"** - This opens a popup window with the Facebook login page
2. **Authenticate** - Enter your Facebook credentials in the popup
3. **Grant Permissions** - Review and accept the permissions requested (public_profile, email)
4. **Automatic Redirect** - The app captures the access token and closes the popup
5. **View Profile** - Your profile information is displayed in the app

### After Login

Once authenticated, you can:

-   View your Facebook profile information (name, email, profile picture)
-   See when your access token expires
-   View your access token (click "View Access Token")
-   Logout to clear your session

### Authentication Persistence

Your authentication state is automatically saved to localStorage and persists across app restarts until:

-   You manually log out
-   Your access token expires

## Project Structure

```
photo-scoop/
├── src/
│   ├── lib/
│   │   └── facebookAuth.ts      # Facebook OAuth implementation
│   ├── hooks/
│   │   └── useFacebookAuth.ts   # React hook for auth state management
│   ├── types/
│   │   └── facebook.ts          # TypeScript type definitions
│   ├── App.tsx                  # Main React component
│   └── App.css                  # Styling
├── src-tauri/
│   ├── src/
│   │   └── lib.rs               # Rust backend with OAuth window handler
│   └── Cargo.toml               # Rust dependencies
├── .env                         # Environment configuration (not in git)
└── README.md                    # This file
```

## How It Works

### OAuth Flow Implementation

This app implements Facebook's [Manual Login Flow](https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow/) for desktop applications:

1. **Authorization Request**: Builds an OAuth URL with required parameters
2. **User Authentication**: Opens a webview window to Facebook's login page
3. **Token Retrieval**: Captures the access token from the redirect URL fragment
4. **Token Validation**: Verifies the token using Facebook's debug_token endpoint
5. **User Profile**: Fetches user information from the Graph API

### Security Features

-   **CSRF Protection**: Uses state parameter to prevent cross-site request forgery
-   **Token Validation**: Verifies tokens on the server side before use
-   **Secure Storage**: App secret is never exposed to the frontend
-   **Token Expiration**: Automatically checks and handles expired tokens

## Available Scripts

-   `pnpm tauri dev` - Run the app in development mode
-   `pnpm tauri build` - Build the app for production
-   `pnpm run dev` - Start only the frontend dev server (without Tauri)

## Building for Production

To create a production build:

```bash
pnpm tauri build
```

This will create platform-specific installers in `src-tauri/target/release/bundle/`.

## Troubleshooting

### "Facebook App ID and App Secret must be configured"

**Solution**: Make sure you've created a `.env` file with valid credentials. Restart the dev server after adding the file.

### "OAuth timeout" or "OAuth cancelled"

**Possible causes**:

-   User closed the login window without completing authentication
-   Network connectivity issues
-   Invalid Facebook App configuration

**Solution**: Verify your Facebook App settings and try again.

### "Access token is not valid"

**Possible causes**:

-   Token has expired
-   Invalid App ID or App Secret
-   Token was generated for a different app

**Solution**: Try logging out and logging in again. Verify your Facebook App credentials.

### "Failed to create window"

**Possible causes**:

-   Tauri webview dependencies not installed
-   Platform-specific issues

**Solution**: Ensure all Tauri prerequisites are installed. See [Tauri Prerequisites](https://tauri.app/start/prerequisites/).

## API Reference

### Facebook Graph API Endpoints Used

-   **OAuth Dialog**: `https://www.facebook.com/v24.0/dialog/oauth`
-   **Token Debug**: `https://graph.facebook.com/v24.0/debug_token`
-   **User Profile**: `https://graph.facebook.com/v24.0/me`
-   **Permissions**: `https://graph.facebook.com/v24.0/me/permissions`

### Requested Permissions

-   `public_profile` - Basic profile information (name, profile picture)
-   `email` - User's email address

## Resources

-   [Facebook Login Manual Flow Documentation](https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow/)
-   [Tauri Documentation](https://tauri.app/)
-   [Facebook Graph API Reference](https://developers.facebook.com/docs/graph-api/)
-   [React Documentation](https://react.dev/)

## Security Note

**Never commit your `.env` file** to version control. The `.gitignore` file is configured to exclude it, but always verify before pushing code.

Keep your App Secret secure:

-   Never expose it in client-side code
-   Don't share it in screenshots or logs
-   Regenerate it immediately if compromised

## License

This project is provided as-is for educational purposes.
