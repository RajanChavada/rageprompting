import AVFoundation

func decode(_ path: String) async throws -> [Float] {
    let asset = AVURLAsset(url: URL(fileURLWithPath: path))
    let track = try await asset.loadTracks(withMediaType: .audio).first!
    let reader = try AVAssetReader(asset: asset)
    let settings: [String: Any] = [
        AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 32,
        AVLinearPCMIsFloatKey: true, AVLinearPCMIsNonInterleaved: false,
        AVSampleRateKey: 48000, AVNumberOfChannelsKey: 2
    ]
    let output = AVAssetReaderTrackOutput(track: track, outputSettings: settings)
    let provider = reader.outputProvider(for: output)
    try reader.start()
    var samples = [Float]()
    while let buffer = try await provider.next() {
        buffer.withUnsafeSampleBuffer { sample in
            let start = Int((sample.presentationTimeStamp.seconds * 48000).rounded())
            precondition(start * 2 == samples.count)
            let block = sample.dataBuffer!
            var values = [Float](repeating: 0, count: sample.numSamples * 2)
            let result = values.withUnsafeMutableBytes { bytes in
                CMBlockBufferCopyDataBytes(block, atOffset: 0, dataLength: bytes.count, destination: bytes.baseAddress!)
            }
            precondition(result == 0)
            samples.append(contentsOf: values)
        }
    }
    precondition(reader.status == .completed)
    return samples
}

for (name, cue) in [("Dune", 13.32925), ("Reed", 13.31694), ("Cove", 13.32025)] {
    let clip = try await decode(name + ".mp4")
    let song = try await decode(name + ".m4a")
    precondition(song.count == 2 * 16 * 48000)
    let reference = song + song
    let start = Int((cue * 48000).rounded())
    print(name, clip.count / 2, "samples per channel at 48 kHz")
    for channel in 0...1 {
        func error(_ i: Int, _ offset: Int) -> Float {
            abs(clip[2 * i + channel] - reference[2 * (start + i + offset) + channel])
        }
        let offsets = [0, 96000, 144000, clip.count / 2 - 2400].map { t in
            var best = Float.infinity
            var shift = 0
            for d in -4800...4800 {
                var total: Float = 0
                for i in t..<(t + 2400) {
                    total += error(i, d)
                    if total > best { break }
                }
                if total < best {
                    best = total
                    shift = d
                }
            }
            return shift
        }
        let frames = 0..<(clip.count / 2)
        let peak = frames.map { error($0, 0) }.max()!
        print(channel == 0 ? "Left" : "Right", "song offsets in samples", offsets, "peak error at cue", peak)
        let unmatched = frames.filter { error($0, offsets[0]) > 0.00001 }
        if let first = unmatched.first, let last = unmatched.last {
            print("After accounting for the shift, first and last mismatches in seconds", Double(first) / 48000, Double(last) / 48000)
        }
    }
}
