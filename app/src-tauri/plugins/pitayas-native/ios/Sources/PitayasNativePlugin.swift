import SwiftRs
import Tauri
import UIKit
import WebKit

// ═══════ PITAYAS NATIVE (iPhone) ═══════
// Prawdziwy Liquid Glass z iOS 26. Rdzeń (www/core/app.js, syncGlass) wysyła prostokąty elementów, a tutaj nad stroną stają:
//  • kind "bar"   — pasek zakładek: szklana kapsuła (UIGlassEffect) z ikonami, napisami i przesuwanym zaznaczeniem,
//  • bez kind     — szklany przycisk UIButton .clearGlass() z symbolem SF.
// Dotknięcie wraca do strony zdarzeniem „pitayas-glass-tap” { id, index }. Na starszym iOS isSupported = false i zostaje matowy HTML.

struct GlassItem: Decodable {
  let id: String
  var kind: String?
  var symbol: String?
  var title: String?
  var items: [String]?
  var symbols: [String]?
  var selected: Int?
  let x: Double
  let y: Double
  let w: Double
  let h: Double
  var badge: String?
  var tint: String?
}

struct SetButtonsArgs: Decodable { let buttons: [GlassItem] }
struct ShareArgs: Decodable { let paths: [String] }

extension UIColor {
  convenience init?(pitayasHex: String) {
    let s = pitayasHex.hasPrefix("#") ? String(pitayasHex.dropFirst()) : pitayasHex
    guard s.count == 6, let v = UInt32(s, radix: 16) else { return nil }
    self.init(red: CGFloat((v >> 16) & 255) / 255, green: CGFloat((v >> 8) & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: 1)
  }
}

/// Przezroczysta warstwa: dotyk poza elementami idzie dalej do strony
final class GlassPassthroughView: UIView {
  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    let hit = super.hitTest(point, with: event)
    return hit === self ? nil : hit
  }
}

/// Pasek zakładek dokładnie w miejscu paska HTML: szklana kapsuła, trzy przyciski i zaznaczenie.
/// W spoczynku zaznaczenie to płaska plama (mark). Pod palcem i w drodze zamienia się w szklaną kroplę (lens):
/// unosi się ponad pasek, rozciąga z prędkością i sprężyście siada na zakładce. Ikony leżą nad kroplą, więc zawsze są ostre.
final class GlassTabBar: UIView {
  var onSelect: ((Int) -> Void)?
  private let glass = UIVisualEffectView()
  private let mark = UIView()
  private let lens = UIVisualEffectView()
  private let haptic = UISelectionFeedbackGenerator()
  private var tracking = false      // palec leży na pasku
  private var hovered = 0           // zakładka pod kroplą (kolor ikony)
  private var flight = 0            // numer ostatniego ruchu: starsza animacja nie chowa nowszej kropli
  private var lastTouch: (x: CGFloat, time: CFTimeInterval) = (0, 0)
  private var icons: [UIImageView] = []
  private var labels: [UILabel] = []
  private var signature = ""
  private(set) var selected = 0
  private var accent = UIColor.systemPink
  private let inset: CGFloat = 5

  override init(frame: CGRect) {
    super.init(frame: frame)
    #if compiler(>=6.2)
      if #available(iOS 26.0, *) {
        let effect = UIGlassEffect(style: .regular)
        effect.isInteractive = true
        glass.effect = effect
        glass.cornerConfiguration = .capsule()
        lens.cornerConfiguration = .capsule()
      }
    #endif
    addSubview(glass)
    lens.isUserInteractionEnabled = false
    addSubview(lens)
    mark.backgroundColor = UIColor.white.withAlphaComponent(0.14)
    mark.isUserInteractionEnabled = false
    glass.contentView.addSubview(mark)
    // Jeden gest od samego dotknięcia: kropla unosi się od razu, a nie dopiero po puszczeniu palca
    let press = UILongPressGestureRecognizer(target: self, action: #selector(pressed(_:)))
    press.minimumPressDuration = 0
    press.allowableMovement = .greatestFiniteMagnitude
    addGestureRecognizer(press)
  }
  required init?(coder: NSCoder) { nil }

  func update(titles: [String], symbols: [String], selected: Int, accent: UIColor) {
    self.accent = accent
    let sig = titles.joined(separator: "|") + "#" + symbols.joined(separator: "|")
    if sig != signature {
      signature = sig
      (icons as [UIView] + labels).forEach { $0.removeFromSuperview() }
      icons = titles.indices.map { i in
        let v = UIImageView(image: i < symbols.count ? UIImage(systemName: symbols[i], withConfiguration: UIImage.SymbolConfiguration(pointSize: 19, weight: .medium)) : nil)
        v.contentMode = .center
        addSubview(v)
        return v
      }
      labels = titles.enumerated().map { i, t in
        let l = UILabel()
        l.text = t
        l.font = .systemFont(ofSize: 11, weight: .semibold)
        l.textAlignment = .center
        l.isAccessibilityElement = true
        l.accessibilityTraits = .button
        addSubview(l)
        return l
      }
      self.selected = selected
      hovered = selected
      setNeedsLayout()
    } else if selected != self.selected, !tracking {
      select(selected, notify: false)
    }
    paint()
  }

  private var cell: CGFloat { labels.isEmpty ? 0 : (bounds.width - 2 * inset) / CGFloat(labels.count) }

  override func layoutSubviews() {
    super.layoutSubviews()
    glass.frame = bounds
    for i in labels.indices {
      let x = inset + CGFloat(i) * cell
      icons[i].frame = CGRect(x: x, y: bounds.midY - 23, width: cell, height: 26)
      labels[i].frame = CGRect(x: x, y: bounds.midY + 5, width: cell, height: 15)
    }
    if !tracking { place(at: CGFloat(selected)) }
  }
  private func markFrame(at position: CGFloat) -> CGRect {
    CGRect(x: inset + position * cell, y: inset, width: cell, height: bounds.height - 2 * inset)
  }
  /// lift: o ile kropla wystaje poza zaznaczenie, stretch: 0…1 rozciągnięcie w kierunku ruchu
  private func place(at position: CGFloat, lift: CGFloat = 0, stretch: CGFloat = 0) {
    let f = markFrame(at: position)
    mark.frame = f
    mark.layer.cornerRadius = f.height / 2
    lens.frame = f.insetBy(dx: -lift - f.width * 0.16 * stretch, dy: -lift + f.height * 0.10 * stretch)
  }
  private func setLens(_ on: Bool) {
    mark.alpha = on ? 0 : 1
    #if compiler(>=6.2)
      if #available(iOS 26.0, *) {
        if on {
          let effect = UIGlassEffect(style: .clear)
          effect.tintColor = UIColor.white.withAlphaComponent(0.10)
          lens.effect = effect
        } else {
          lens.effect = nil
        }
      }
    #endif
  }
  private var calm: Bool { UIAccessibility.isReduceMotionEnabled }
  private func spring(_ duration: TimeInterval, damping: CGFloat, _ body: @escaping () -> Void, done: ((Bool) -> Void)? = nil) {
    UIView.animate(withDuration: duration, delay: 0, usingSpringWithDamping: calm ? 1 : damping, initialSpringVelocity: 0, options: [.allowUserInteraction, .beginFromCurrentState], animations: body, completion: done)
  }
  private func paint() {
    for i in labels.indices {
      let color = i == hovered ? accent : UIColor.white.withAlphaComponent(0.85)
      icons[i].tintColor = color
      labels[i].textColor = color
    }
  }
  private func select(_ index: Int, notify: Bool) {
    let changed = index != selected
    selected = index
    hovered = index
    paint()
    flight += 1
    let mine = flight
    if !tracking, changed, !calm {
      // Zmiana bez palca (np. ze strony): kropla unosi się, przepływa i siada
      spring(0.16, damping: 1, { self.setLens(true) })
    }
    spring(0.5, damping: 0.68, { self.place(at: CGFloat(index), lift: self.calm ? 0 : 4) })
    DispatchQueue.main.asyncAfter(deadline: .now() + (changed ? 0.26 : 0.10)) { [weak self] in
      guard let self, self.flight == mine, !self.tracking else { return }
      self.spring(0.42, damping: 0.72, {
        self.setLens(false)
        self.place(at: CGFloat(index))
      })
    }
    if notify {
      onSelect?(index)
    }
  }
  private func index(at x: CGFloat) -> CGFloat { min(max((x - inset) / max(cell, 1) - 0.5, 0), CGFloat(max(labels.count - 1, 0))) }
  private func hover(_ position: CGFloat) {
    let i = Int(position.rounded())
    guard i != hovered else { return }
    hovered = i
    haptic.selectionChanged()
    haptic.prepare()
    paint()
  }
  @objc private func pressed(_ g: UILongPressGestureRecognizer) {
    guard !labels.isEmpty else { return }
    let x = g.location(in: self).x
    let p = index(at: x)
    let now = CACurrentMediaTime()
    switch g.state {
    case .began:
      tracking = true
      flight += 1
      lastTouch = (x, now)
      haptic.prepare()
      hover(p)
      spring(0.34, damping: 0.66, {
        self.setLens(true)
        self.place(at: p, lift: self.calm ? 0 : 6)
      })
    case .changed:
      let speed = abs(x - lastTouch.x) / CGFloat(max(now - lastTouch.time, 0.004))
      lastTouch = (x, now)
      hover(p)
      spring(0.22, damping: 0.74, { self.place(at: p, lift: self.calm ? 0 : 6, stretch: self.calm ? 0 : min(speed / 1400, 1)) })
      // Palec stanął: kropla wraca do okrągłego kształtu
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.09) { [weak self] in
        guard let self, self.tracking, self.lastTouch.time == now else { return }
        self.spring(0.4, damping: 0.55, { self.place(at: p, lift: self.calm ? 0 : 6) })
      }
    case .ended:
      let target = Int(p.rounded())
      tracking = false
      select(target, notify: true)
    default:
      tracking = false
      select(selected, notify: false)
    }
  }
}

class PitayasNativePlugin: Plugin {
  private var glassBars: [String: GlassTabBar] = [:]
  private weak var web: WKWebView?
  private var overlay: GlassPassthroughView?
  private var buttons: [String: UIButton] = [:]
  private var symbols: [String: String] = [:]
  private var badges: [String: UILabel] = [:]

  private var glassAvailable: Bool {
    #if compiler(>=6.2)
      if #available(iOS 26.0, *) { return true }
    #endif
    return false
  }

  @objc public override func load(webview: WKWebView) { web = webview }

  @objc public func isSupported(_ invoke: Invoke) {
    let ok = glassAvailable
    invoke.resolve(["supported": ok, "tabs": ok])
  }

  @objc public func setButtons(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(SetButtonsArgs.self)
    DispatchQueue.main.async {
      invoke.resolve(["placed": self.apply(args.buttons)])
    }
  }

  // ───── Warstwa nad stroną ─────
  private func container() -> GlassPassthroughView? {
    guard let host = web else { return nil }
    if let o = overlay, o.superview === host {
      o.frame = host.bounds
      host.bringSubviewToFront(o)
      return o
    }
    let o = GlassPassthroughView(frame: host.bounds)
    o.backgroundColor = .clear
    o.overrideUserInterfaceStyle = .dark
    o.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    host.addSubview(o)
    overlay = o
    return o
  }

  private func apply(_ list: [GlassItem]) -> Int {
    guard glassAvailable, let box = container() else { return 0 }
    var keep = Set<String>()
    for item in list {
      keep.insert(item.id)
      let frame = CGRect(x: item.x, y: item.y, width: item.w, height: item.h)
      switch item.kind {
      case "bar": placeBar(item, frame, in: box)
      default: placeButton(item, frame, in: box)
      }
    }
    for (id, b) in buttons where !keep.contains(id) {
      b.removeFromSuperview()
      buttons[id] = nil
      symbols[id] = nil
      badges[id] = nil
    }
    for (id, b) in glassBars where list.first(where: { $0.id == id })?.kind != "bar" {
      b.removeFromSuperview()
      glassBars[id] = nil
    }
    return keep.count
  }

  // ───── Pasek zakładek ─────
  private func placeBar(_ item: GlassItem, _ frame: CGRect, in box: UIView) {
    let bar = glassBars[item.id] ?? {
      let b = GlassTabBar(frame: frame)
      let id = item.id
      b.onSelect = { [weak self] i in self?.tap(id, index: i) }
      box.addSubview(b)
      glassBars[id] = b
      return b
    }()
    if bar.frame != frame { bar.frame = frame }
    bar.update(titles: item.items ?? [], symbols: item.symbols ?? [], selected: item.selected ?? 0, accent: UIColor(pitayasHex: item.tint ?? "") ?? .systemPink)
  }

  // ───── Przyciski ─────
  private func placeButton(_ item: GlassItem, _ frame: CGRect, in box: UIView) {
    let button = buttons[item.id] ?? makeButton(id: item.id, in: box)
    // Nie „frame”: podczas sprężynowania przycisk ma transform, a frame jest wtedy nieprawdziwe
    let center = CGPoint(x: frame.midX, y: frame.midY)
    if button.bounds.size != frame.size { button.bounds.size = frame.size }
    if button.center != center { button.center = center }
    let symbol = item.symbol ?? ""
    if symbols[item.id] != symbol {
      symbols[item.id] = symbol
      button.configuration?.image = UIImage(systemName: symbol, withConfiguration: UIImage.SymbolConfiguration(pointSize: 17, weight: .semibold))
    }
    setBadge(id: item.id, on: button, text: item.badge ?? "")
  }

  private func makeButton(id: String, in box: UIView) -> UIButton {
    let button = UIButton(type: .system)
    #if compiler(>=6.2)
      if #available(iOS 26.0, *) {
        var cfg = UIButton.Configuration.clearGlass()
        cfg.cornerStyle = .capsule
        cfg.baseForegroundColor = .white
        button.configuration = cfg
      }
    #endif
    button.accessibilityIdentifier = id
    button.addAction(
      UIAction { [weak self] _ in
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        self?.tap(id, index: 0)
      }, for: .touchUpInside)
    box.addSubview(button)
    if !UIAccessibility.isReduceMotionEnabled {
      button.transform = CGAffineTransform(scaleX: 0.86, y: 0.86)
      UIView.animate(withDuration: 0.4, delay: 0, usingSpringWithDamping: 0.62, initialSpringVelocity: 0, options: [.allowUserInteraction]) { button.transform = .identity }
    }
    buttons[id] = button
    return button
  }

  private func setBadge(id: String, on button: UIButton, text: String) {
    if text.isEmpty || text == "0" {
      badges[id]?.removeFromSuperview()
      badges[id] = nil
      return
    }
    let label =
      badges[id]
      ?? {
        let l = UILabel()
        l.font = .systemFont(ofSize: 11, weight: .heavy)
        l.textColor = .white
        l.textAlignment = .center
        l.backgroundColor = UIColor(red: 0.94, green: 0.36, blue: 0.43, alpha: 1)
        l.layer.cornerRadius = 9
        l.layer.masksToBounds = true
        l.isUserInteractionEnabled = false
        button.addSubview(l)
        badges[id] = l
        return l
      }()
    label.text = text
    let w = max(18, label.intrinsicContentSize.width + 10)
    label.frame = CGRect(x: button.bounds.width - w + 4, y: -4, width: w, height: 18)
    button.clipsToBounds = false
  }

  private func tap(_ id: String, index: Int) {
    guard let data = try? JSONSerialization.data(withJSONObject: ["id": id, "index": index]),
      let json = String(data: data, encoding: .utf8)
    else { return }
    web?.evaluateJavaScript("window.dispatchEvent(new CustomEvent('pitayas-glass-tap',{detail:\(json)}))", completionHandler: nil)
  }

  // ───── Udostępnij ─────
  @objc public func share(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(ShareArgs.self)
    let urls = args.paths.map { URL(fileURLWithPath: $0.replacingOccurrences(of: "file://", with: "")) }
      .filter { FileManager.default.fileExists(atPath: $0.path) }
    DispatchQueue.main.async {
      guard !urls.isEmpty else { return invoke.reject("Nie ma takiego pliku") }
      guard let host = self.manager.viewController else { return invoke.reject("Brak okna aplikacji") }
      let sheet = UIActivityViewController(activityItems: urls, applicationActivities: nil)
      sheet.popoverPresentationController?.sourceView = host.view
      sheet.popoverPresentationController?.sourceRect = CGRect(x: host.view.bounds.midX, y: host.view.bounds.maxY - 80, width: 1, height: 1)
      host.present(sheet, animated: true) { invoke.resolve(["ok": true]) }
    }
  }
}

@_cdecl("init_plugin_pitayas_native")
func initPlugin() -> Plugin {
  return PitayasNativePlugin()
}
