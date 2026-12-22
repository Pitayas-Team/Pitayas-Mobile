// ═══════ PITAYAS NATIVE ═══════
// Most do Swifta (ios/Sources): isSupported, setButtons (Liquid Glass) i share (arkusz „Udostępnij”).
// Na Androidzie i komputerze wtyczka nic nie robi — tam pasek jest matowy, a pliki obsługuje MainActivity.kt.
use serde_json::Value;
use tauri::{
    plugin::{Builder, TauriPlugin},
    AppHandle, Runtime,
};

#[cfg(target_os = "ios")]
tauri::ios_plugin_binding!(init_plugin_pitayas_native);

#[cfg(target_os = "ios")]
struct Native<R: Runtime>(tauri::plugin::PluginHandle<R>);

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("pitayas-native")
        .setup(|_app, _api| {
            #[cfg(target_os = "ios")]
            {
                use tauri::Manager;
                let handle = _api.register_ios_plugin(init_plugin_pitayas_native)?;
                _app.manage(Native(handle));
            }
            Ok(())
        })
        .build()
}

/// Wywołanie metody ze Swifta (tylko z listy)
pub async fn call<R: Runtime>(app: AppHandle<R>, method: String, args: Value) -> Result<Value, String> {
    if !["isSupported", "setButtons", "share"].contains(&method.as_str()) {
        return Err("Nieznana metoda".into());
    }
    #[cfg(target_os = "ios")]
    {
        use tauri::Manager;
        let handle = app.state::<Native<R>>().0.clone();
        handle.run_mobile_plugin_async::<Value>(&method, args).await.map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "ios"))]
    {
        let _ = (app, args);
        Err("Dostępne tylko na iPhonie".into())
    }
}
