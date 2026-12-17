import SwiftUI

@main
struct SantaClimbApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .background(Color(red: 11 / 255, green: 18 / 255, blue: 36 / 255))
                .statusBarHidden(true)
                .persistentSystemOverlays(.hidden)   // fades the home bar while playing
                .defersSystemGestures(on: .all)      // swipes go to the game first, not to iOS
        }
    }
}

struct GameView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> GameViewController { GameViewController() }
    func updateUIViewController(_ controller: GameViewController, context: Context) {}
}
