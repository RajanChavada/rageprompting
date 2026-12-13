#import <AVFoundation/AVFoundation.h>
#import <MediaToolbox/MediaToolbox.h>

enum { rate = 48000, length = 6 * rate };
static float samples[length][2];
static long written;

static void prepare(MTAudioProcessingTapRef tap, CMItemCount max, const AudioStreamBasicDescription *f) {
    assert(f->mSampleRate == rate && f->mChannelsPerFrame == 2);
    assert((f->mFormatFlags & kAudioFormatFlagIsFloat) && f->mBitsPerChannel == 32);
}

static void record(MTAudioProcessingTapRef tap, CMItemCount frames, MTAudioProcessingTapFlags flags,
                   AudioBufferList *audio, CMItemCount *count, MTAudioProcessingTapFlags *outFlags) {
    CMTimeRange range;
    OSStatus error = MTAudioProcessingTapGetSourceAudio(tap, frames, audio, outFlags, &range, count);
    assert(error == noErr);
    if (!*count) return;
    assert(audio->mNumberBuffers == 2);
    if (CMTIME_IS_NUMERIC(range.start) && written < length) {
        long start = lround(CMTimeGetSeconds(range.start) * rate);
        assert(start == written);
        long n = MIN(*count, length - start);
        for (int ch = 0; ch < 2; ++ch) {
            float *channel = audio->mBuffers[ch].mData;
            for (long i = 0; i < n; ++i) samples[start+i][ch] = channel[i];
        }
        written += n;
    }
    // Silence the output here because muting AVPlayer can stop decoding early.
    for (int ch = 0; ch < 2; ++ch)
        memset(audio->mBuffers[ch].mData, 0, audio->mBuffers[ch].mDataByteSize);
}

int main(int argc, char **argv) {
    @autoreleasepool {
        assert(argc == 2);
        NSURL *url = [NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[1]]];
        AVPlayerItem *item = [AVPlayerItem playerItemWithURL:url];
        NSArray *tracks = [item.asset tracksWithMediaType:AVMediaTypeAudio];
        assert(tracks.count == 1);
        AVMutableAudioMixInputParameters *params =
            [AVMutableAudioMixInputParameters audioMixInputParametersWithTrack:tracks.firstObject];
        MTAudioProcessingTapCallbacks cb = {0};
        cb.prepare = prepare;
        cb.process = record;
        MTAudioProcessingTapRef tap;
        OSStatus error = MTAudioProcessingTapCreate(NULL, &cb, kMTAudioProcessingTapCreationFlag_PreEffects, &tap);
        assert(error == noErr);
        params.audioTapProcessor = tap;
        CFRelease(tap);
        AVMutableAudioMix *mix = [AVMutableAudioMix audioMix];
        mix.inputParameters = @[params];
        item.audioMix = mix;
        AVPlayer *player = [AVPlayer playerWithPlayerItem:item];
        __block BOOL ended = NO;
        [[NSNotificationCenter defaultCenter] addObserverForName:AVPlayerItemDidPlayToEndTimeNotification
            object:item queue:NSOperationQueue.mainQueue usingBlock:^(NSNotification *note){ ended = YES; }];
        [player play];
        NSDate *stop = [NSDate dateWithTimeIntervalSinceNow:15];
        while (!ended && stop.timeIntervalSinceNow > 0)
            [NSRunLoop.currentRunLoop runUntilDate:[NSDate dateWithTimeIntervalSinceNow:0.02]];
        [player pause];
        assert(ended && written == length && CMTimeGetSeconds(item.currentTime) == 6);
        return fwrite(samples, sizeof(samples), 1, stdout) != 1;
    }
}
