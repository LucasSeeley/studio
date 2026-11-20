import AVFoundation
import SwiftUI

/// The hosts on camera: one calm looping clip of the two of them (stored once in Studio), edited like a podcast
/// with camera angles: a close-up on whoever is talking, the wide shot for quick back-and-forth. Each episode only
/// adds a small timeline of which angle shows when.
@MainActor
final class Stage: ObservableObject {
    /// How each angle frames the 16:9 shot: zoom, and the point the zoom holds still.
    static let angles: [String: (scale: CGFloat, anchor: UnitPoint)] = [
        "wide": (1, .center),
        "lucky": (1.9, UnitPoint(x: 0.06, y: 0.33)),
        "ace": (1.9, UnitPoint(x: 1.0, y: 0.33)),
    ]

    @Published private(set) var player: AVQueuePlayer?
    @Published private(set) var angle = "wide"
    @Published private(set) var ready = false

    /// The video view is on screen (no point decoding video nobody sees).
    var visible = false { didSet { sync() } }

    private struct Shot: Decodable { let t: Double; let clip: String }
    private struct Timeline: Decodable { let shots: [Shot] }

    private var shots: [Shot] = []
    private var playing = false
    private var loaded: String?
    private var looper: AVPlayerLooper?

    func load(_ ep: Episode) {
        guard loaded != ep.id else { return }
        loaded = ep.id
        shots = []
        ready = false
        let url = Studio.base.appendingPathComponent("ep/\(ep.id).timeline.json")
        Task {
            guard let result = try? await URLSession.shared.data(from: url) else { return }
            let (data, resp) = result
            guard (resp as? HTTPURLResponse)?.statusCode == 200,
                  let timeline = try? JSONDecoder().decode(Timeline.self, from: data),
                  !timeline.shots.isEmpty,
                  self.loaded == ep.id else { return }
            self.makePlayer()
            self.shots = timeline.shots
            self.ready = true
        }
    }

    /// Called as the episode plays: cuts to the angle the edit has at `time`.
    func update(time: Double, playing: Bool) {
        self.playing = playing
        guard ready, !shots.isEmpty else { return }
        var lo = 0, hi = shots.count - 1, index = 0
        while lo <= hi {
            let mid = (lo + hi) / 2
            if shots[mid].t <= time { index = mid; lo = mid + 1 } else { hi = mid - 1 }
        }
        let next = Stage.angle(for: shots[index].clip)
        if next != angle { angle = next }
        sync()
    }

    /// Older episodes name clips ("lucky1", "ace2", "laugh"); newer ones name angles.
    private static func angle(for clip: String) -> String {
        if clip.hasPrefix("lucky") { return "lucky" }
        if clip.hasPrefix("ace") { return "ace" }
        return "wide"
    }

    private func makePlayer() {
        guard player == nil else { return }
        let queue = AVQueuePlayer()
        queue.isMuted = true
        queue.preventsDisplaySleepDuringVideoPlayback = false
        let item = AVPlayerItem(url: Studio.base.appendingPathComponent("clips/idle-1080.mp4"))
        looper = AVPlayerLooper(player: queue, templateItem: item)
        player = queue
    }

    private func sync() {
        guard let player else { return }
        if playing && visible {
            if player.rate == 0 { player.play() }
        } else {
            player.pause()
        }
    }
}

/// The hosts' video when the episode has one; the show's cover art otherwise.
struct StageView: View {
    @ObservedObject var stage: Stage

    var body: some View {
        if stage.ready, let player = stage.player {
            let framing = Stage.angles[stage.angle] ?? (1, .center)
            ZStack {
                Color.black
                ClipView(player: player)
                    .scaleEffect(framing.scale, anchor: framing.anchor)
            }
            .aspectRatio(16.0 / 9.0, contentMode: .fit)
            .clipped()
            .clipShape(RoundedRectangle(cornerRadius: 18))
            .onAppear { stage.visible = true }
            .onDisappear { stage.visible = false }
        } else {
            Image("Cover")
                .resizable()
                .aspectRatio(1, contentMode: .fit)
                .frame(maxWidth: 300)
                .cornerRadius(24)
        }
    }
}

private struct ClipView: UIViewRepresentable {
    let player: AVPlayer

    func makeUIView(context: Context) -> PlayerLayerView {
        let view = PlayerLayerView()
        view.playerLayer.videoGravity = .resizeAspectFill
        view.playerLayer.player = player
        return view
    }

    func updateUIView(_ view: PlayerLayerView, context: Context) {
        if view.playerLayer.player !== player { view.playerLayer.player = player }
    }
}

private final class PlayerLayerView: UIView {
    override class var layerClass: AnyClass { AVPlayerLayer.self }
    var playerLayer: AVPlayerLayer { layer as! AVPlayerLayer }
}
