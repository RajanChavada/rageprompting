import AVFoundation
import Foundation

// Compare stereo sample pairs at their movie presentation times.
func decode(_ path: String) async throws -> [SIMD2<Float>] {
    let asset = AVURLAsset(url: URL(fileURLWithPath: path))
    let tracks = try await asset.loadTracks(withMediaType: .audio)
    precondition(tracks.count == 1)
    let output = AVAssetReaderTrackOutput(track: tracks[0], outputSettings: [
        AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMIsFloatKey: true,
        AVLinearPCMBitDepthKey: 32, AVLinearPCMIsNonInterleaved: false
    ])
    let reader = try AVAssetReader(asset: asset)
    let provider = reader.outputProvider(for: output)
    try reader.start()
    var pcm = Data()
    while let buffer = try await provider.next() {
        buffer.withUnsafeSampleBuffer { b in
            let time = CMSampleBufferGetPresentationTimeStamp(b).seconds
            precondition(Int((time * 48000).rounded()) == pcm.count / 8)
            let block = CMSampleBufferGetDataBuffer(b)!
            let size = CMBlockBufferGetDataLength(block)
            precondition(size == CMSampleBufferGetNumSamples(b) * 8)
            var part = Data(count: size)
            let status = part.withUnsafeMutableBytes {
                CMBlockBufferCopyDataBytes(block, atOffset: 0, dataLength: size, destination: $0.baseAddress!)
            }
            precondition(status == noErr)
            pcm.append(part)
        }
    }
    precondition(reader.status == .completed)
    return pcm.withUnsafeBytes { Array($0.bindMemory(to: SIMD2<Float>.self)) }
}

for (name, seconds) in [("Dune", 13.32925), ("Reed", 13.31694), ("Cove", 13.32025)] {
    let song = try await decode(name + ".m4a")
    let clip = try await decode(name + ".mp4")
    precondition(song.count == 16 * 48000)
    let start = Int((seconds * 48000).rounded())
    func matches(_ sample: SIMD2<Float>, _ position: Int) -> Bool {
        let diff = sample - song[(start + position) % song.count]
        return abs(diff.x) < 0.00001 && abs(diff.y) < 0.00001
    }
    func findOffset(_ opening: ArraySlice<SIMD2<Float>>) -> Int {
        let offsets = (-4800...4800).filter { offset in
            opening.enumerated().allSatisfy { i, sample in matches(sample, offset + i) }
        }
        precondition(offsets.count == 1, "No unique opening match")
        return offsets[0]
    }
    // A copy shifted just beyond half a frame must fail the timing test.
    precondition(findOffset(song.dropFirst(start + 1001).prefix(512)) == 1001)
    let offset = findOffset(clip.prefix(512))
    let gaps = clip.indices.filter { !matches(clip[$0], offset + $0) }
    print(name, "stereo samples", clip.count, "of 288000, ahead by", offset, "limit 1000")
    if let first = gaps.first, let last = gaps.last {
        print("Different after alignment", gaps.count, "from", first, "through", last)
    }
}
