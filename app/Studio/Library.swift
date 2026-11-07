import Foundation
import SwiftUI

struct Episode: Codable, Identifiable, Hashable {
    let id: String
    let title: String
    let summary: String
    let duration: Int
    let date: String
    let url: String

    var minutes: String { "\(max(1, Int((Double(duration) / 60).rounded()))) min" }

    var day: String {
        let iso = ISO8601DateFormatter()
        guard let d = iso.date(from: date) else { return id }
        if Calendar.current.isDateInToday(d) { return "Today" }
        if Calendar.current.isDateInYesterday(d) { return "Yesterday" }
        let f = DateFormatter()
        f.dateFormat = "EEEE, MMM d"
        return f.string(from: d)
    }
}

enum Studio {
    static let base: URL = {
        let s = Bundle.main.object(forInfoDictionaryKey: "StudioBase") as? String ?? ""
        return URL(string: s) ?? URL(string: "https://localhost")!
    }()
    static let showName = "Lucky & Ace"
}

enum Theme {
    static let bg = Color(red: 0.027, green: 0.035, blue: 0.051)
    static let card = Color(red: 0.067, green: 0.086, blue: 0.125)
    static let line = Color(red: 0.118, green: 0.153, blue: 0.2)
    static let hot = Color(red: 1.0, green: 0.29, blue: 0.11)
    static let gold = Color(red: 1.0, green: 0.71, blue: 0.12)
    static let muted = Color(red: 0.52, green: 0.57, blue: 0.64)
}

@MainActor
final class Library: ObservableObject {
    @Published var episodes: [Episode] = []
    @Published var failed = false
    @Published var loading = false

    func load() async {
        loading = true
        defer { loading = false }
        do {
            var req = URLRequest(url: Studio.base.appendingPathComponent("episodes.json"))
            req.cachePolicy = .reloadIgnoringLocalCacheData
            // Unstructured task: SwiftUI cancels the pull-to-refresh task when the list redraws mid-load,
            // which would otherwise abort the request and show a false "couldn't reach" message.
            let (data, resp) = try await Task { try await URLSession.shared.data(for: req) }.value
            if let http = resp as? HTTPURLResponse, http.statusCode == 404 {
                episodes = []
                failed = false
                return
            }
            episodes = try JSONDecoder().decode([Episode].self, from: data)
            failed = false
        } catch is CancellationError {
        } catch let e as URLError where e.code == .cancelled {
        } catch {
            failed = true
        }
    }
}
