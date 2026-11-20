import AVFoundation
import MediaPlayer
import UIKit

/// Plays episodes in the background with lock-screen controls, and remembers where you left off in each one.
@MainActor
final class Player: ObservableObject {
    @Published private(set) var current: Episode?
    @Published private(set) var playing = false
    @Published var time: Double = 0
    @Published private(set) var length: Double = 0
    @Published private(set) var rate: Float = 1.0
    var scrubbing = false
    /// The hosts' video, kept in step with the episode.
    let stage = Stage()

    private let player = AVPlayer()
    private var timeObserver: Any?
    private var lastSave = Date.distantPast

    init() {
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
        timeObserver = player.addPeriodicTimeObserver(forInterval: CMTime(seconds: 0.2, preferredTimescale: 600), queue: .main) { [weak self] t in
            let seconds = t.seconds
            Task { @MainActor in self?.tick(seconds) }
        }
        NotificationCenter.default.addObserver(forName: .AVPlayerItemDidPlayToEndTime, object: nil, queue: .main) { [weak self] note in
            let item = note.object as? AVPlayerItem
            Task { @MainActor in
                // the hosts' looping video clips end too; only the episode itself finishing counts
                guard let self, let item, item === self.player.currentItem else { return }
                self.finished()
            }
        }
        setupRemote()
    }

    func progress(of ep: Episode) -> Double {
        if current?.id == ep.id, length > 0 { return time / length }
        if UserDefaults.standard.bool(forKey: "done-\(ep.id)") { return 1 }
        let pos = UserDefaults.standard.double(forKey: "pos-\(ep.id)")
        return ep.duration > 0 ? min(1, pos / Double(ep.duration)) : 0
    }

    func play(_ ep: Episode) {
        if current?.id == ep.id { toggle(); return }
        save()
        current = ep
        length = Double(ep.duration)
        time = 0
        player.replaceCurrentItem(with: AVPlayerItem(url: Studio.base.appendingPathComponent(ep.url)))
        stage.load(ep)
        let saved = UserDefaults.standard.double(forKey: "pos-\(ep.id)")
        if saved > 5 && saved < length - 15 { seek(to: saved) }
        resume()
    }

    func toggle() { playing ? pause() : resume() }

    func resume() {
        guard current != nil else { return }
        try? AVAudioSession.sharedInstance().setActive(true)
        player.playImmediately(atRate: rate)
        playing = true
        stage.update(time: time, playing: true)
        updateNowPlaying()
    }

    func pause() {
        player.pause()
        playing = false
        stage.update(time: time, playing: false)
        save()
        updateNowPlaying()
    }

    func seek(to seconds: Double) {
        let s = max(0, min(length > 0 ? length : seconds, seconds))
        time = s
        player.seek(to: CMTime(seconds: s, preferredTimescale: 600))
        updateNowPlaying()
    }

    func skip(_ delta: Double) { seek(to: time + delta) }

    func cycleRate() {
        let rates: [Float] = [1.0, 1.25, 1.5, 2.0]
        rate = rates[((rates.firstIndex(of: rate) ?? 0) + 1) % rates.count]
        if playing { player.rate = rate }
        updateNowPlaying()
    }

    private func tick(_ seconds: Double) {
        if !scrubbing, seconds.isFinite { time = seconds }
        if seconds.isFinite { stage.update(time: seconds, playing: playing) }
        if let d = player.currentItem?.duration.seconds, d.isFinite, d > 0 { length = d }
        if playing, Date().timeIntervalSince(lastSave) > 5 { save() }
    }

    private func finished() {
        guard let ep = current else { return }
        playing = false
        stage.update(time: time, playing: false)
        UserDefaults.standard.set(true, forKey: "done-\(ep.id)")
        UserDefaults.standard.set(0, forKey: "pos-\(ep.id)")
        updateNowPlaying()
    }

    private func save() {
        guard let ep = current else { return }
        lastSave = Date()
        UserDefaults.standard.set(time, forKey: "pos-\(ep.id)")
    }

    private func updateNowPlaying() {
        guard let ep = current else {
            MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
            return
        }
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: ep.title,
            MPMediaItemPropertyArtist: Studio.showName,
            MPMediaItemPropertyPlaybackDuration: length,
            MPNowPlayingInfoPropertyElapsedPlaybackTime: time,
            MPNowPlayingInfoPropertyPlaybackRate: playing ? Double(rate) : 0.0,
        ]
        if let cover = UIImage(named: "Cover") {
            info[MPMediaItemPropertyArtwork] = MPMediaItemArtwork(boundsSize: cover.size) { _ in cover }
        }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
    }

    private func setupRemote() {
        let c = MPRemoteCommandCenter.shared()
        c.playCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.resume() }
            return .success
        }
        c.pauseCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.pause() }
            return .success
        }
        c.togglePlayPauseCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.toggle() }
            return .success
        }
        c.skipForwardCommand.preferredIntervals = [30]
        c.skipForwardCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.skip(30) }
            return .success
        }
        c.skipBackwardCommand.preferredIntervals = [15]
        c.skipBackwardCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.skip(-15) }
            return .success
        }
        c.changePlaybackPositionCommand.addTarget { [weak self] event in
            guard let e = event as? MPChangePlaybackPositionCommandEvent else { return .commandFailed }
            let pos = e.positionTime
            Task { @MainActor in self?.seek(to: pos) }
            return .success
        }
    }
}
