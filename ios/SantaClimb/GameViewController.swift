import AVFoundation
import UIKit
import WebKit

/// Shows the game (bundled in the app's "Game" folder) full screen.
/// Best scores and settings are saved in UserDefaults through a small bridge,
/// because web storage for local files is not reliable inside apps.
final class GameViewController: UIViewController, WKScriptMessageHandler, WKNavigationDelegate {
    private var webView: WKWebView!
    private let storeKey = "gameStore"
    private let background = UIColor(red: 11 / 255, green: 18 / 255, blue: 36 / 255, alpha: 1)

    override func loadView() {
        // Game sounds mix with music and follow the silent switch.
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default)

        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []

        let content = WKUserContentController()
        content.addUserScript(WKUserScript(source: storeBridgeScript(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        #if DEBUG
        // App Store screenshots: `xcrun simctl launch <device> <bundle id> -demoScene rocket`
        if let scene = UserDefaults.standard.string(forKey: "demoScene"), scene.allSatisfy({ $0.isLetter }) {
            content.addUserScript(WKUserScript(source: "window.DEMO_SCENE = '\(scene)';", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        #endif
        content.add(WeakMessageHandler(self), name: "store")
        config.userContentController = content

        webView = WKWebView(frame: .zero, configuration: config)
        webView.isOpaque = false
        webView.backgroundColor = background
        webView.scrollView.backgroundColor = background
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.allowsLinkPreview = false
        webView.navigationDelegate = self
        view = webView
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        if let index = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Game") {
            webView.loadFileURL(index, allowingReadAccessTo: index.deletingLastPathComponent())
        }
    }

    // MARK: Saved data bridge

    private func savedData() -> [String: String] {
        UserDefaults.standard.dictionary(forKey: storeKey) as? [String: String] ?? [:]
    }

    private func storeBridgeScript() -> String {
        let json = (try? JSONSerialization.data(withJSONObject: savedData()))
            .flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        return """
        window.nativeStore = {
          data: \(json),
          get(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; },
          set(k, v) {
            v = String(v); this.data[k] = v;
            window.webkit.messageHandlers.store.postMessage({ key: String(k), value: v });
          }
        };
        """
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "store",
              let body = message.body as? [String: String],
              let key = body["key"], let value = body["value"] else { return }
        var saved = savedData()
        saved[key] = value
        UserDefaults.standard.set(saved, forKey: storeKey)
    }

    // MARK: Navigation

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        // The game has no links today; if one is ever added, open it in Safari instead of inside the game.
        if let url = navigationAction.request.url, !url.isFileURL, navigationAction.navigationType == .linkActivated {
            UIApplication.shared.open(url)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    // If iOS stops the game in the background to save memory, start it again.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }
}

/// Avoids a retain cycle between the web view's script handler and the controller.
private final class WeakMessageHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(controller, didReceive: message)
    }
}
