fn main() {
    // Bez własnych poleceń wtyczki: aplikacja woła ją przez polecenie „native_call” (src/lib.rs aplikacji)
    tauri_plugin::Builder::new(&[]).ios_path("ios").build();
}
