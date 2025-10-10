import { useFacebookAuth } from "./hooks/useFacebookAuth";
import "./App.css";

function App() {
  const { authState, login, logout, isLoading, error } = useFacebookAuth();

  const handleLogin = async () => {
    // Request basic permissions: public_profile and email
    await login(['public_profile', 'email']);
  };

  return (
    <main className="container">
      <h1>Tauri + Facebook Authentication</h1>

      {!authState.isAuthenticated ? (
        <div className="auth-section">
          <h2>Login with Facebook</h2>
          <p>Click the button below to authenticate with your Facebook account.</p>
          
          <button 
            onClick={handleLogin} 
            disabled={isLoading}
            className="facebook-login-btn"
          >
            {isLoading ? 'Logging in...' : 'Login with Facebook'}
          </button>

          {error && (
            <div className="error-message">
              <p>❌ Error: {error}</p>
              <p style={{ fontSize: '0.9em', marginTop: '0.5rem' }}>
                Make sure you've configured your Facebook App ID in the .env file
              </p>
            </div>
          )}

          <div className="setup-instructions">
            <h3>Setup Instructions:</h3>
            <ol>
              <li>Create a Facebook App at <a href="https://developers.facebook.com/apps/" target="_blank" rel="noopener noreferrer">developers.facebook.com</a></li>
              <li>Add Facebook Login product to your app</li>
              <li>In Facebook Login settings, add this redirect URI: <code>https://www.facebook.com/connect/login_success.html</code></li>
              <li>Copy your App ID and App Secret to the <code>.env</code> file</li>
              <li>Restart the app</li>
            </ol>
          </div>
        </div>
      ) : (
        <div className="user-section">
          <h2>Welcome, {authState.user?.name}!</h2>
          
          <div className="user-info">
            {authState.user?.picture && (
              <img 
                src={authState.user.picture.data.url} 
                alt={authState.user.name}
                className="profile-picture"
              />
            )}
            
            <div className="user-details">
              <p><strong>Name:</strong> {authState.user?.name}</p>
              <p><strong>User ID:</strong> {authState.user?.id}</p>
              {authState.user?.email && (
                <p><strong>Email:</strong> {authState.user.email}</p>
              )}
              <p><strong>Token expires:</strong> {
                authState.expiresAt 
                  ? new Date(authState.expiresAt).toLocaleString()
                  : 'Unknown'
              }</p>
            </div>
          </div>

          <button onClick={logout} className="logout-btn">
            Logout
          </button>

          <div className="api-info">
            <h3>What's Next?</h3>
            <p>You can now make authenticated API calls to Facebook Graph API using the access token.</p>
            <details>
              <summary>View Access Token</summary>
              <code className="access-token">{authState.accessToken}</code>
            </details>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
