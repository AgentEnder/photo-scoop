/**
 * LoginView Component
 * Initial login screen
 */

import "./LoginView.css";

interface LoginViewProps {
    onLogin: () => Promise<void>;
    isLoading: boolean;
    error: string | null;
}

export function LoginView({ onLogin, isLoading, error }: LoginViewProps) {
    return (
        <div className='login-container'>
            <div className='login-content'>
                <div className='login-header'>
                    <h1>📷 Photo Scoop</h1>
                    <p className='login-subtitle'>
                        Export your Facebook photos and videos
                    </p>
                </div>

                <div className='login-body'>
                    <p>
                        Sign in with your Facebook account to start exporting
                        your photos, videos, and posts.
                    </p>

                    <button
                        onClick={onLogin}
                        disabled={isLoading}
                        className='facebook-login-btn'
                    >
                        {isLoading ? (
                            <>
                                <div className='btn-spinner' />
                                Logging in...
                            </>
                        ) : (
                            <>
                                <svg
                                    className='facebook-icon'
                                    viewBox='0 0 24 24'
                                    fill='currentColor'
                                >
                                    <path d='M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z' />
                                </svg>
                                Continue with Facebook
                            </>
                        )}
                    </button>

                    {error && (
                        <div className='login-error'>
                            <strong>❌ Authentication Failed</strong>
                            <p>{error}</p>
                            <p className='error-hint'>
                                Make sure you've configured your Facebook App ID
                                in the environment settings.
                            </p>
                        </div>
                    )}
                </div>

                <div className='login-footer'>
                    <details className='setup-info'>
                        <summary>Setup Instructions</summary>
                        <ol>
                            <li>
                                Create a Facebook App at{" "}
                                <a
                                    href='https://developers.facebook.com/apps/'
                                    target='_blank'
                                    rel='noopener noreferrer'
                                >
                                    developers.facebook.com
                                </a>
                            </li>
                            <li>Add Facebook Login product to your app</li>
                            <li>
                                Add this redirect URI:{" "}
                                <code>
                                    https://www.facebook.com/connect/login_success.html
                                </code>
                            </li>
                            <li>
                                Configure your App ID in the <code>.env</code>{" "}
                                file
                            </li>
                            <li>Restart the application</li>
                        </ol>
                    </details>
                </div>
            </div>
        </div>
    );
}
