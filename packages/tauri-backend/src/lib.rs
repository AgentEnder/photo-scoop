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

#[derive(serde::Deserialize)]
struct ExifData {
    latitude: Option<f64>,
    longitude: Option<f64>,
    #[serde(rename = "locationName")]
    location_name: Option<String>,
    city: Option<String>,
    country: Option<String>,
    #[serde(rename = "dateTime")]
    date_time: Option<String>,
    #[serde(rename = "dateTimeOriginal")]
    date_time_original: Option<String>,
    description: Option<String>,
    artist: Option<String>,
}

#[tauri::command]
async fn write_exif_data(file_path: String, exif_data: ExifData) -> Result<(), String> {
    use exif::{In, Tag, Value};
    use std::fs::File;
    use std::io::{BufReader, BufWriter};
    use std::path::Path;

    let path = Path::new(&file_path);
    
    // Check if file exists and is an image
    if !path.exists() {
        return Err(format!("File does not exist: {}", file_path));
    }

    let file = File::open(path).map_err(|e| format!("Failed to open file: {}", e))?;
    let mut reader = BufReader::new(file);

    // Read existing EXIF data or create new
    let mut exif_reader = exif::Reader::new();
    let exif_result = exif_reader.read_from_container(&mut reader);

    let mut fields = Vec::new();

    // Add GPS coordinates if available
    if let (Some(lat), Some(lon)) = (exif_data.latitude, exif_data.longitude) {
        // Convert decimal degrees to GPS format (degrees, minutes, seconds)
        let lat_ref = if lat >= 0.0 { "N" } else { "S" };
        let lon_ref = if lon >= 0.0 { "E" } else { "W" };

        let lat_abs = lat.abs();
        let lon_abs = lon.abs();

        let lat_deg = lat_abs.floor() as u32;
        let lat_min = ((lat_abs - lat_deg as f64) * 60.0).floor() as u32;
        let lat_sec = ((lat_abs - lat_deg as f64 - lat_min as f64 / 60.0) * 3600.0 * 1000000.0) as u32;

        let lon_deg = lon_abs.floor() as u32;
        let lon_min = ((lon_abs - lon_deg as f64) * 60.0).floor() as u32;
        let lon_sec = ((lon_abs - lon_deg as f64 - lon_min as f64 / 60.0) * 3600.0 * 1000000.0) as u32;

        fields.push(exif::Field {
            tag: Tag::GPSLatitudeRef,
            ifd_num: In::PRIMARY,
            value: Value::Ascii(vec![lat_ref.as_bytes().to_vec()]),
        });

        fields.push(exif::Field {
            tag: Tag::GPSLatitude,
            ifd_num: In::PRIMARY,
            value: Value::Rational(vec![
                exif::Rational { num: lat_deg, denom: 1 },
                exif::Rational { num: lat_min, denom: 1 },
                exif::Rational { num: lat_sec, denom: 1000000 },
            ]),
        });

        fields.push(exif::Field {
            tag: Tag::GPSLongitudeRef,
            ifd_num: In::PRIMARY,
            value: Value::Ascii(vec![lon_ref.as_bytes().to_vec()]),
        });

        fields.push(exif::Field {
            tag: Tag::GPSLongitude,
            ifd_num: In::PRIMARY,
            value: Value::Rational(vec![
                exif::Rational { num: lon_deg, denom: 1 },
                exif::Rational { num: lon_min, denom: 1 },
                exif::Rational { num: lon_sec, denom: 1000000 },
            ]),
        });
    }

    // Add date/time fields
    if let Some(dt) = exif_data.date_time {
        let formatted = format_datetime_for_exif(&dt);
        fields.push(exif::Field {
            tag: Tag::DateTime,
            ifd_num: In::PRIMARY,
            value: Value::Ascii(vec![formatted.as_bytes().to_vec()]),
        });
    }

    if let Some(dt_orig) = exif_data.date_time_original {
        let formatted = format_datetime_for_exif(&dt_orig);
        fields.push(exif::Field {
            tag: Tag::DateTimeOriginal,
            ifd_num: In::PRIMARY,
            value: Value::Ascii(vec![formatted.as_bytes().to_vec()]),
        });
    }

    // Add description
    if let Some(desc) = exif_data.description {
        fields.push(exif::Field {
            tag: Tag::ImageDescription,
            ifd_num: In::PRIMARY,
            value: Value::Ascii(vec![desc.as_bytes().to_vec()]),
        });
    }

    // Add artist
    if let Some(artist) = exif_data.artist {
        fields.push(exif::Field {
            tag: Tag::Artist,
            ifd_num: In::PRIMARY,
            value: Value::Ascii(vec![artist.as_bytes().to_vec()]),
        });
    }

    // Note: Writing EXIF data is complex and the kamadak-exif crate is primarily for reading.
    // For production use, consider using exiftool via CLI or a more robust EXIF writing library.
    // For now, we'll log the data that would be written.
    println!("Would write EXIF data to {}: {:?}", file_path, fields);

    Ok(())
}

fn format_datetime_for_exif(iso_datetime: &str) -> String {
    // Convert ISO 8601 format to EXIF format: "YYYY:MM:DD HH:MM:SS"
    // Input: "2024-03-15T14:30:00+00:00"
    // Output: "2024:03:15 14:30:00"
    
    if let Ok(datetime) = chrono::DateTime::parse_from_rfc3339(iso_datetime) {
        return datetime.format("%Y:%m:%d %H:%M:%S").to_string();
    }
    
    // Fallback: basic string replacement
    iso_datetime
        .split('T')
        .next()
        .unwrap_or(iso_datetime)
        .replace('-', ":")
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_upload::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            open_oauth_window,
            select_directory,
            open_folder,
            write_exif_data
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
