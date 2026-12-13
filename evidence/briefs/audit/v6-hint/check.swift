import AVFoundation

typealias Stereo = SIMD2<Float>

func decode(_ path: String, ffmpeg: Bool) throws -> [Stereo] {
    var bytes = Data()
    if ffmpeg {
        let process = Process()
        let pipe = Pipe()
        process.executableURL = URL(fileURLWithPath: "/usr/bin/env")
        process.arguments = ["ffmpeg", "-v", "error", "-i", path, "-map", "0:a", "-f", "f32le", "-"]
        process.standardOutput = pipe
        try process.run()
        bytes = pipe.fileHandleForReading.readDataToEndOfFile()
        process.waitUntilExit()
        precondition(process.terminationStatus == 0)
    } else {
        let asset = AVURLAsset(url: URL(fileURLWithPath: path))
        let tracks = asset.tracks(withMediaType: .audio)
        precondition(tracks.count == 1)
        let reader = try AVAssetReader(asset: asset)
        let output = AVAssetReaderTrackOutput(track: tracks[0], outputSettings: [
            AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 32,
            AVLinearPCMIsFloatKey: true, AVLinearPCMIsNonInterleaved: false
        ])
        reader.add(output)
        precondition(reader.startReading())
        while let sample = output.copyNextSampleBuffer() {
            let position = Int((sample.presentationTimeStamp.seconds * 48000).rounded())
            precondition(position * 8 == bytes.count)
            let block = sample.dataBuffer!
            precondition(CMBlockBufferGetDataLength(block) == sample.numSamples * 8)
            bytes.append(try block.dataBytes())
        }
        precondition(reader.status == .completed)
    }
    return bytes.withUnsafeBytes { Array($0.bindMemory(to: Stereo.self)) }
}

func matches(_ a: Stereo, _ b: Stereo) -> Bool {
    let d = a - b
    return abs(d.x) < 0.00001 && abs(d.y) < 0.00001
}

func check(_ movie: [Stereo], _ song: [Stereo], _ cue: Int) {
    let shifts = (-4800...4800).filter { shift in
        (0..<32).allSatisfy { matches(movie[$0], song[cue + $0 + shift]) }
    }
    guard shifts.count == 1 else {
        print("No unique opening match")
        return
    }
    let shift = shifts[0]
    let errors = movie.indices.filter { !matches(movie[$0], song[(cue + $0 + shift) % song.count]) }
    print(movie.count, "stereo samples,", shift, "samples into song beyond cue,", errors.count, "unmatched after alignment")
    if let first = errors.first, let last = errors.last {
        print("Unmatched from", first, "through", last, "inclusive")
    }
}

for ffmpeg in [false, true] {
    for (name, cue) in [("Dune", 13.32925), ("Reed", 13.31694), ("Cove", 13.32025)] {
        let song = try decode(name + ".m4a", ffmpeg: ffmpeg)
        let movie = try decode(name + ".mp4", ffmpeg: ffmpeg)
        precondition(song.count == 768000)
        print(ffmpeg ? "FFmpeg" : "Apple", name, terminator: "  ")
        check(movie, song, Int((cue * 48000).rounded()))
    }
}
