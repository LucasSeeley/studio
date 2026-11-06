import SwiftUI

@main
struct StudioApp: App {
    var body: some Scene {
        WindowGroup { ContentView() }
    }
}

struct ContentView: View {
    @StateObject private var library = Library()
    @StateObject private var player = Player()
    @State private var showPlayer = false

    var body: some View {
        ZStack(alignment: .bottom) {
            Theme.bg.ignoresSafeArea()
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    header
                    content
                }
                .padding(.horizontal, 18)
                .padding(.top, 14)
                .padding(.bottom, player.current == nil ? 28 : 120)
            }
            .refreshable { await library.load() }
            if player.current != nil {
                MiniPlayer(player: player)
                    .onTapGesture { showPlayer = true }
                    .padding(.horizontal, 12)
                    .padding(.bottom, 8)
            }
        }
        .task { await library.load() }
        .sheet(isPresented: $showPlayer) { PlayerView(player: player) }
        .preferredColorScheme(.dark)
        .tint(Theme.hot)
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("STUDIO")
                .font(.system(size: 12, weight: .heavy))
                .tracking(3)
                .foregroundColor(Theme.gold)
            Text(Studio.showName)
                .font(.system(size: 34, weight: .heavy))
                .foregroundColor(.white)
            Text("Two guys, today's gaming news, every morning.")
                .font(.system(size: 15))
                .foregroundColor(Theme.muted)
        }
    }

    @ViewBuilder private var content: some View {
        if library.episodes.isEmpty {
            Group {
                if library.loading {
                    ProgressView().frame(maxWidth: .infinity)
                } else if library.failed {
                    Text("Couldn't reach Studio. Pull down to try again.")
                } else {
                    Text("The first episode is on its way. Pull down to check.")
                }
            }
            .font(.system(size: 15))
            .foregroundColor(Theme.muted)
            .padding(.top, 30)
        } else {
            LatestCard(episode: library.episodes[0], player: player)
            if library.episodes.count > 1 {
                Text("EARLIER")
                    .font(.system(size: 12, weight: .heavy))
                    .tracking(2)
                    .foregroundColor(Theme.muted)
                    .padding(.top, 6)
                VStack(spacing: 10) {
                    ForEach(library.episodes.dropFirst()) { ep in
                        EpisodeRow(episode: ep, player: player)
                    }
                }
            }
        }
    }
}

struct LatestCard: View {
    let episode: Episode
    @ObservedObject var player: Player

    var body: some View {
        let isCurrent = player.current?.id == episode.id
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(episode.day.uppercased())
                    .font(.system(size: 12, weight: .heavy))
                    .tracking(2)
                    .foregroundColor(Theme.hot)
                Spacer()
                Text(episode.minutes)
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundColor(Theme.muted)
            }
            Text(episode.title)
                .font(.system(size: 24, weight: .bold))
                .foregroundColor(.white)
                .fixedSize(horizontal: false, vertical: true)
            if !episode.summary.isEmpty {
                Text(episode.summary)
                    .font(.system(size: 15))
                    .foregroundColor(Theme.muted)
                    .fixedSize(horizontal: false, vertical: true)
            }
            ProgressBar(value: player.progress(of: episode))
            Button { player.play(episode) } label: {
                HStack(spacing: 8) {
                    Image(systemName: isCurrent && player.playing ? "pause.fill" : "play.fill")
                    Text(isCurrent && player.playing ? "Pause" : (player.progress(of: episode) > 0.01 && player.progress(of: episode) < 0.99 ? "Resume" : "Play"))
                }
                .font(.system(size: 17, weight: .bold))
                .foregroundColor(Theme.bg)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 14)
                .background(Theme.gold)
                .cornerRadius(12)
            }
        }
        .padding(18)
        .background(Theme.card)
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(Theme.line, lineWidth: 1))
        .cornerRadius(16)
    }
}

struct EpisodeRow: View {
    let episode: Episode
    @ObservedObject var player: Player

    var body: some View {
        let isCurrent = player.current?.id == episode.id
        Button { player.play(episode) } label: {
            HStack(spacing: 14) {
                Image(systemName: isCurrent && player.playing ? "pause.circle.fill" : "play.circle.fill")
                    .font(.system(size: 34))
                    .foregroundColor(Theme.hot)
                VStack(alignment: .leading, spacing: 4) {
                    Text(episode.title)
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundColor(.white)
                        .lineLimit(2)
                        .multilineTextAlignment(.leading)
                    Text("\(episode.day) · \(episode.minutes)")
                        .font(.system(size: 13))
                        .foregroundColor(Theme.muted)
                    ProgressBar(value: player.progress(of: episode))
                }
                Spacer(minLength: 0)
            }
            .padding(14)
            .background(Theme.card)
            .cornerRadius(14)
        }
        .buttonStyle(.plain)
    }
}

struct ProgressBar: View {
    let value: Double

    var body: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Capsule().fill(Theme.line)
                Capsule().fill(Theme.hot).frame(width: g.size.width * max(0, min(1, value)))
            }
        }
        .frame(height: 4)
        .opacity(value > 0 ? 1 : 0.6)
    }
}

struct MiniPlayer: View {
    @ObservedObject var player: Player

    var body: some View {
        HStack(spacing: 12) {
            Image("Cover").resizable().frame(width: 44, height: 44).cornerRadius(8)
            VStack(alignment: .leading, spacing: 6) {
                Text(player.current?.title ?? "")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundColor(.white)
                    .lineLimit(1)
                ProgressBar(value: player.length > 0 ? player.time / player.length : 0)
            }
            Button { player.toggle() } label: {
                Image(systemName: player.playing ? "pause.fill" : "play.fill")
                    .font(.system(size: 22, weight: .bold))
                    .foregroundColor(Theme.gold)
                    .frame(width: 44, height: 44)
            }
            .accessibilityLabel(player.playing ? "Pause" : "Play")
        }
        .padding(10)
        .background(Theme.card)
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(Theme.line, lineWidth: 1))
        .cornerRadius(16)
        .shadow(color: .black.opacity(0.5), radius: 16, y: 6)
    }
}

struct PlayerView: View {
    @ObservedObject var player: Player
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        ZStack {
            Theme.bg.ignoresSafeArea()
            VStack(spacing: 26) {
                Capsule().fill(Theme.line).frame(width: 40, height: 5).padding(.top, 10)
                Image("Cover")
                    .resizable()
                    .aspectRatio(1, contentMode: .fit)
                    .frame(maxWidth: 300)
                    .cornerRadius(24)
                VStack(spacing: 6) {
                    Text(player.current?.title ?? "")
                        .font(.system(size: 22, weight: .bold))
                        .foregroundColor(.white)
                        .multilineTextAlignment(.center)
                    Text("\(Studio.showName) · \(player.current?.day ?? "")")
                        .font(.system(size: 14))
                        .foregroundColor(Theme.muted)
                }
                VStack(spacing: 6) {
                    Slider(value: $player.time, in: 0...max(1, player.length), onEditingChanged: { editing in
                        player.scrubbing = editing
                        if !editing { player.seek(to: player.time) }
                    })
                    HStack {
                        Text(clock(player.time))
                        Spacer()
                        Text("-" + clock(max(0, player.length - player.time)))
                    }
                    .font(.system(size: 12, weight: .medium).monospacedDigit())
                    .foregroundColor(Theme.muted)
                }
                HStack(spacing: 44) {
                    Button { player.skip(-15) } label: { Image(systemName: "gobackward.15").font(.system(size: 30)) }
                        .accessibilityLabel("Back 15 seconds")
                    Button { player.toggle() } label: {
                        Image(systemName: player.playing ? "pause.circle.fill" : "play.circle.fill")
                            .font(.system(size: 72))
                            .foregroundColor(Theme.gold)
                    }
                    .accessibilityLabel(player.playing ? "Pause" : "Play")
                    Button { player.skip(30) } label: { Image(systemName: "goforward.30").font(.system(size: 30)) }
                        .accessibilityLabel("Forward 30 seconds")
                }
                .foregroundColor(.white)
                Button { player.cycleRate() } label: {
                    Text(rateLabel)
                        .font(.system(size: 15, weight: .bold).monospacedDigit())
                        .foregroundColor(.white)
                        .padding(.horizontal, 16)
                        .padding(.vertical, 8)
                        .overlay(Capsule().stroke(Theme.line, lineWidth: 1))
                }
                .accessibilityLabel("Playback speed")
                Spacer()
            }
            .padding(.horizontal, 24)
        }
        .preferredColorScheme(.dark)
    }

    private var rateLabel: String {
        player.rate == 1 ? "1×" : String(format: "%g×", player.rate)
    }

    private func clock(_ s: Double) -> String {
        let t = Int(s.isFinite ? s : 0)
        return String(format: "%d:%02d", t / 60, t % 60)
    }
}
