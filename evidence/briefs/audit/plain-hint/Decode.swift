import AVFoundation
import MediaToolbox

for file in CommandLine.arguments.dropFirst() {
    let asset = AVURLAsset(url: URL(fileURLWithPath: file))
    let track = try await asset.loadTracks(withMediaType: .audio)[0]
    let reader = try AVAssetReader(asset: asset)
    let output = AVAssetReaderTrackOutput(track: track, outputSettings: [
        AVFormatIDKey: kAudioFormatLinearPCM,
        AVLinearPCMIsFloatKey: true, AVLinearPCMBitDepthKey: 32,
        AVLinearPCMIsNonInterleaved: false
    ])
    reader.add(output)
    precondition(reader.startReading())
    var samples = Data()
    while let sample = output.copyNextSampleBuffer() {
        let offset = Int((sample.presentationTimeStamp.seconds * 48000).rounded())
        if offset != samples.count / 8 { print("Gap", offset, samples.count / 8) }
        let bytes = sample.dataBuffer!
        samples.append(try bytes.dataBytes())
    }
    precondition(reader.status == .completed)
    print(file, samples.count / 8)
    try samples.write(to: URL(fileURLWithPath: "work/av-\(file).f32"))

    guard file.hasSuffix(".mp4") else { continue }
    let captured = Stereo()
    var callbacks = MTAudioProcessingTapCallbacks(
        version: kMTAudioProcessingTapCallbacksVersion_0,
        clientInfo: Unmanaged.passRetained(captured).toOpaque(),
        init: { _, info, storage in storage.pointee = info },
        finalize: { tap in Unmanaged<Stereo>.fromOpaque(MTAudioProcessingTapGetStorage(tap)).release() },
        prepare: { _, _, format in
            let f = format.pointee
            precondition(f.mSampleRate == 48000 && f.mChannelsPerFrame == 2 && f.mBitsPerChannel == 32)
        }, unprepare: nil,
        process: { tap, count, _, list, n, flags in
            guard MTAudioProcessingTapGetSourceAudio(tap, count, list, flags, nil, n) == noErr else { return }
            let output = Unmanaged<Stereo>.fromOpaque(MTAudioProcessingTapGetStorage(tap)).takeUnretainedValue()
            let buffers = UnsafeMutableAudioBufferListPointer(list)
            precondition(buffers.count == 2)
            for (ch, buf) in buffers.enumerated() where n.pointee > 0 {
                let size = Int(n.pointee) * 4
                output.channels[ch].append(buf.mData!.assumingMemoryBound(to: UInt8.self), count: size)
                memset(buf.mData, 0, size) // Silence the speakers after measuring playback.
            }
        })
    var tap: MTAudioProcessingTap?
    precondition(MTAudioProcessingTapCreate(nil, &callbacks, kMTAudioProcessingTapCreationFlag_PostEffects, &tap) == noErr)
    let input = AVMutableAudioMixInputParameters(track: track)
    input.audioTapProcessor = tap
    let mix = AVMutableAudioMix()
    mix.inputParameters = [input]
    let item = AVPlayerItem(asset: asset)
    item.audioMix = mix
    let video = AVPlayerItemVideoOutput(pixelBufferAttributes: nil)
    item.add(video)
    let player = AVPlayer(playerItem: item)
    player.play()
    let until = Date().addingTimeInterval(12)
    var frames = Set<Int>()
    while Date() < until {
        try await Task.sleep(for: .milliseconds(4))
        let now = player.currentTime()
        var stamp = CMTime.zero
        if video.hasNewPixelBuffer(forItemTime: now),
           video.copyPixelBuffer(forItemTime: now, itemTimeForDisplay: &stamp) != nil, stamp.seconds.isFinite {
            frames.insert(Int((stamp.seconds * 24).rounded()))
        }
        if item.status == .failed || (now.seconds >= 5.99 && player.rate == 0) { break }
    }
    player.pause()
    print("AVPlayer", file, player.currentTime().seconds, "seconds", frames.count, "frames sampled")
    for (ch, data) in captured.channels.enumerated() {
        try data.write(to: URL(fileURLWithPath: "work/play-\(file).\(ch).f32"))
    }
}

final class Stereo {
    var channels = [Data(capacity: 1400000), Data(capacity: 1400000)]
}
