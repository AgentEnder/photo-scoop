// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
use std::sync::{Arc, Mutex};
use tauri::{WebviewUrl, WebviewWindowBuilder};

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
async fn open_oauth_window(
    app: tauri::AppHandle,
    url: String,
    redirect_uri: String,
) -> Result<String, String> {
    // Create a shared state to store the redirect URL
    let redirect_url = Arc::new(Mutex::new(None::<String>));
    let redirect_url_clone = redirect_url.clone();

    let (close_tx, close_rx) = std::sync::mpsc::channel::<()>();

    // Create a new webview window for OAuth
    let webview_window = WebviewWindowBuilder::new(
        &app,
        "facebook-oauth",
        WebviewUrl::External(url.parse().map_err(|e| format!("Invalid URL: {}", e))?),
    )
    .title("Facebook Login")
    .inner_size(600.0, 700.0)
    .center()
    .resizable(true)
    .on_navigation(move |url_str| {
        let url_string = url_str.to_string();

        println!("Navigated to: {}", url_string);

        // Check if we've been redirected to the success page
        if url_string.contains(&redirect_uri) || url_string.contains("access_token") {
            // Store the redirect URL
            let mut redirect = redirect_url_clone.lock().unwrap();
            *redirect = Some(url_string.clone());

            // Close the OAuth window
            let _ = close_tx.send(());
            return false; // Prevent navigation
        }

        true // Allow navigation
    })
    .build()
    .map_err(|e| format!("Failed to create window: {}", e))?;

    let window_clone = webview_window.clone();
    std::thread::spawn(move || {
        let _ = close_rx.recv();
        let _ = window_clone.close();
    });

    // Listen for navigation events
    // webview_window.on_navigation(move |url_str| {
    //     let url_string = url_str.to_string();

    //     // Check if we've been redirected to the success page
    //     if url_string.contains(&redirect_uri) || url_string.contains("access_token") {
    //         // Store the redirect URL
    //         let mut redirect = redirect_url_clone.lock().unwrap();
    //         *redirect = Some(url_string.clone());

    //         // Close the OAuth window
    //         let _ = window_clone.close();

    //         return false; // Prevent navigation
    //     }

    //     true // Allow navigation
    // });

    // Wait for the window to close
    let mut interval = 0;
    loop {
        if !webview_window.is_visible().unwrap_or(false) {
            break;
        }

        std::thread::sleep(std::time::Duration::from_millis(100));
        interval += 1;

        // Timeout after 5 minutes
        if interval > 3000 {
            return Err("OAuth timeout - window was open too long".to_string());
        }
    }

    // Return the captured redirect URL
    let result = redirect_url.lock().unwrap();
    match result.as_ref() {
        Some(url) => Ok(url.clone()),
        None => Err("OAuth cancelled or failed - no redirect captured".to_string()),
    }
}

#[tauri::command]
async fn select_directory(app: tauri::AppHandle) -> Result<Option<String>, String> {
    use tauri_plugin_dialog::DialogExt;

    let result = app
        .dialog()
        .file()
        .set_title("Select Save Directory")
        .blocking_pick_folder();

    match result {
        Some(path) => Ok(Some(path.to_string())),
        None => Ok(None),
    }
}

#[tauri::command]
async fn open_folder(app: tauri::AppHandle, path: String) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;

    app.opener()
        .open_path(path, None::<&str>)
        .map_err(|e| format!("Failed to open folder: {}", e))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_upload::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![greet, open_oauth_window, select_directory, open_folder])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
