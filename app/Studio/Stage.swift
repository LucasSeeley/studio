import AVFoundation
import SwiftUI

/// The hosts on camera: a handful of short looping clips (stored once in Studio), switched in step with
/// whoever is talking in the episode. Each episode only adds a small timeline of which clip shows when.
@MainActor
final class Stage: ObservableObject {
    static let clips = ["idle", "lucky1", "lucky2", "ace1", "ace2", "laugh"]

    @Published private(set) var players: [String: AVQueuePlayer] = [:]
    @Published private(set) var active = "idle"
    @Published private(set) var ready = false

    /// The video view is on screen (no point decoding video nobody sees).
    var visible = false { didSet { sync() } }

    private struct Shot: Decodable { let t: Double; let clip: String }
    private struct Timeline: Decodable { let shots: [Shot] }

    private var shots: [Shot] = []
    private var shotIndex = -1
    private var playing = false
    private var loaded: String?
    private var loopers: [AVPlayerLooper] = []

    func load(_ ep: Episode) {
        guard loaded != ep.id else { return }
        loaded = ep.id
        shots = []
        shotIndex = -1
        ready = false
        let url = Studio.base.appendingPathComponent("ep/\(ep.id).timeline.json")
        Task {
            guard let result = try? await URLSession.shared.data(from: url) else { return }
            let (data, resp) = result
            guard (resp as? HTTPURLResponse)?.statusCode == 200,
                  let timeline = try? JSONDecoder().decode(Timeline.self, from: data),
                  !timeline.shots.isEmpty,
                  self.loaded == ep.id else { return }
            self.makePlayers()
            self.shots = timeline.shots
            self.ready = true
        }
    }

    /// Called as the episode plays: puts whoever is talking at `time` on screen.
    func update(time: Double, playing: Bool) {
        self.playing = playing
        guard ready, !shots.isEmpty else { return }
        var lo = 0, hi = shots.count - 1, index = 0
        while lo <= hi {
            let mid = (lo + hi) / 2
            if shots[mid].t <= time { index = mid; lo = mid + 1 } else { hi = mid - 1 }
        }
        if index != shotIndex {
            shotIndex = index
            let clip = shots[index].clip
            show(Stage.clips.contains(clip) ? clip : "idle")
        }
        sync()
    }

    private func makePlayers() {
        guard players.isEmpty else { return }
        var made: [String: AVQueuePlayer] = [:]
        for name in Stage.clips {
            let player = AVQueuePlayer()
            player.isMuted = true
            player.preventsDisplaySleepDuringVideoPlayback = false
            let item = AVPlayerItem(url: Studio.base.appendingPathComponent("clips/\(name).mp4"))
            loopers.append(AVPlayerLooper(player: player, templateItem: item))
            made[name] = player
        }
        players = made
    }

    /// Every clip starts and ends on the same pose, so starting the new one from the top keeps the cut clean.
    private func show(_ name: String) {
        guard name != active else { return }
        let old = active
        active = name
        players[name]?.seek(to: .zero)
        if playing && visible { players[name]?.play() }
        Task {
            try? await Task.sleep(nanoseconds: 400_000_000)  // let the crossfade finish first
            if self.active != old { self.players[old]?.pause() }
        }
    }

    private func sync() {
        guard let player = players[active] else { return }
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
        if stage.ready {
            ZStack {
                Color.black
                ForEach(Stage.clips, id: \.self) { name in
                    if let player = stage.players[name] {
                        ClipView(player: player).opacity(stage.active == name ? 1 : 0)
                    }
                }
            }
            .aspectRatio(16.0 / 9.0, contentMode: .fit)
            .clipShape(RoundedRectangle(cornerRadius: 18))
            .animation(.easeInOut(duration: 0.25), value: stage.active)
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
