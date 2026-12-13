import AVFoundation

func decode(_ file: String) async throws -> [Float] {
    let asset = AVURLAsset(url: URL(fileURLWithPath: file))
    let tracks = try await asset.loadTracks(withMediaType: .audio)
    precondition(tracks.count == 1)
    let reader = try AVAssetReader(asset: asset)
    let output = AVAssetReaderTrackOutput(track: tracks[0], outputSettings: [
        AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMIsFloatKey: true,
        AVLinearPCMBitDepthKey: 32, AVLinearPCMIsNonInterleaved: false
    ])
    let provider = reader.outputProvider(for: output)
    try reader.start()
    var data = Data()
    while let buffer = try await provider.next() {
        let format = buffer.formatDescription!.audioStreamBasicDescription!
        precondition(format.mSampleRate == 48000 && format.mChannelsPerFrame == 2)
        precondition(abs(buffer.presentationTimeStamp.seconds * 48000 - Double(data.count / 8)) < 0.5)
        try buffer.withUnsafeSampleBuffer { data.append(contentsOf: try $0.dataBuffer!.dataBytes()) }
    }
    guard reader.status == .completed else { throw reader.error! }
    return data.withUnsafeBytes { Array($0.bindMemory(to: Float.self)) }
}

for (name, time) in [("Dune", 13.32925), ("Reed", 13.31694), ("Cove", 13.32025)] {
    let song = try await decode(name + ".m4a")
    let movie = try await decode(name + ".mp4")
    precondition(song.count == 2 * 16 * 48000)
    let loop = song + song
    let start = Int((time * 48000).rounded())
    print(name, movie.count / 2, "samples per channel, positive means ahead")
    for channel in 0...1 {
        func distance(_ position: Int, _ shift: Int) -> Float {
            let i = 2 * position + channel
            let j = 2 * (start + shift) + i
            var sum: Float = 0
            for k in stride(from: 0, to: 9600, by: 2) {
                let difference = movie[i+k] - loop[j+k]
                sum += difference * difference
            }
            return sum
        }
        let shifts = [0, 4 * 48000].map { position in
            (-4800...4800).min { distance(position, $0) < distance(position, $1) }!
        }
        let errors = stride(from: channel, to: movie.count, by: 2).filter {
            abs(movie[$0] - loop[2 * (start + shifts[0]) + $0]) > 0.000001
        }
        print(channel == 0 ? "Left" : "Right", "offsets at 0 and 4 seconds", shifts,
              "mismatches after alignment", errors.count)
        if let first = errors.first, let last = errors.last {
            print("Mismatch interval in seconds", Double(first/2)/48000, "to", Double(last/2+1)/48000)
        }
    }
}
