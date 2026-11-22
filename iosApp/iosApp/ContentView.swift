import SwiftUI
import UIKit
import ComposeApp

/// Hosts the shared Compose UI (composeApp's MainViewController()).
struct ComposeView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> UIViewController {
        MainViewControllerKt.MainViewController()
    }

    func updateUIViewController(_ uiViewController: UIViewController, context: Context) {}
}

struct ContentView: View {
    var body: some View {
        // Edge to edge: Compose handles the safe-area insets itself (WindowInsets.safeDrawing).
        ComposeView()
            .ignoresSafeArea()
    }
}
