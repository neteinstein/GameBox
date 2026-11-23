import SwiftUI
import ComposeApp

@main
struct iOSApp: App {
    init() {
        // Koin must be running before the first ViewModel is created. Kotlin/Native exports the
        // shared module's initKoin() as doInitKoin() (names starting with "init" are reserved in Obj-C).
        InitKoinKt.doInitKoin()
    }

    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}
