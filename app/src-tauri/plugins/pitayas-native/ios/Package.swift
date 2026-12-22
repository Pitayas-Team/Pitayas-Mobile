// swift-tools-version:5.3
import PackageDescription

let package = Package(
  name: "tauri-plugin-pitayas-native",
  platforms: [.macOS(.v10_13), .iOS(.v14)],
  products: [
    .library(name: "tauri-plugin-pitayas-native", type: .static, targets: ["tauri-plugin-pitayas-native"])
  ],
  dependencies: [.package(name: "Tauri", path: "../.tauri/tauri-api")],
  targets: [
    .target(name: "tauri-plugin-pitayas-native", dependencies: [.byName(name: "Tauri")], path: "Sources")
  ]
)
