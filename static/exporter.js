/* Motif — in-browser MP4 export: Canvas frames → WebCodecs (H.264 + AAC/Opus) → mp4-muxer. */
'use strict';

const MotifExport = {
  supported() { return typeof VideoEncoder !== 'undefined' && typeof AudioEncoder !== 'undefined' && typeof VideoFrame !== 'undefined'; },

  // H.264 profile/level candidates, best first; level must allow the frame size
  async pickVideoConfig(W, H, fps, bitrate, hw) {
    const codecs = ['avc1.640034', 'avc1.640033', 'avc1.640028', 'avc1.4d0034', 'avc1.4d0028', 'avc1.42e034', 'avc1.42e028', 'avc1.42e01f'];
    const prefs = hw === 'no-preference' ? ['no-preference'] : [hw, 'no-preference'];
    for (const hardwareAcceleration of prefs) for (const codec of codecs) {
      const cfg = { codec, width: W, height: H, bitrate, framerate: fps, hardwareAcceleration, bitrateMode: 'variable', latencyMode: 'quality', avc: { format: 'avc' } };
      try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return cfg; } catch { }
    }
    throw new Error(`This browser cannot encode H.264 at ${W}×${H}. Try a lower resolution, or use Chrome / Edge.`);
  },

  async pickAudioConfig(sampleRate, channels, bitrate) {
    for (const [codec, mux] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
      for (const sr of [sampleRate, 48000]) {
        const cfg = { codec, sampleRate: sr, numberOfChannels: channels, bitrate };
        try { if ((await AudioEncoder.isConfigSupported(cfg)).supported) return [cfg, mux]; } catch { }
      }
    }
    throw new Error('This browser cannot encode AAC or Opus audio.');
  },

  // CRF-like quality (lower = better) → target bitrate
  bitrate(W, H, fps, crf) {
    const bpp = 0.2 * 2 ** ((18 - crf) / 6);
    return Math.round(clamp(W * H * fps * bpp, 1e6, 120e6));
  },

  async resample(buf, sr) {
    if (buf.sampleRate === sr) return buf;
    const ctx = new OfflineAudioContext(buf.numberOfChannels, Math.ceil(buf.duration * sr), sr);
    const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); src.start();
    return ctx.startRendering();
  },

  /**
   * @param cfg       project config
   * @param onProgress ({progress, fps, eta, phase}) callback
   * @param isCancelled () => boolean
   * @returns Blob (video/mp4) or null if cancelled
   */
  async run(cfg, onProgress, isCancelled) {
    if (!this.supported()) throw new Error('Export needs WebCodecs. Please use a recent Chrome or Edge.');
    onProgress({ progress: 0, phase: 'Preparing…' });
    const R = await Renderer.create(cfg);
    const V = R.cfg.video, W = R.W, H = R.H, fps = Math.round(R.fps);
    const start = R.range_start, end = R.range_end;
    if (!(end > start)) throw new Error('Export range is empty (end must be after start).');
    const total = Math.ceil((end - start) * fps);

    const vcfg = await this.pickVideoConfig(W, H, fps, this.bitrate(W, H, fps, num(V.crf, 20)), V.hw || 'no-preference');

    // ---- audio: slice range, apply fades, resample if the encoder needs it
    let audio = null;
    if (R.audio) {
      const ch = Math.min(2, R.audio.numberOfChannels);
      const abr = parseInt(V.audio_bitrate, 10) * 1000 || 192000;
      const [acfg, mux] = await this.pickAudioConfig(R.audio.sampleRate, ch, abr);
      audio = { cfg: acfg, mux, ch, buf: await this.resample(R.audio, acfg.sampleRate) };
    }

    const target = new Mp4Muxer.ArrayBufferTarget();
    const muxer = new Mp4Muxer.Muxer({
      target,
      video: { codec: 'avc', width: W, height: H, frameRate: fps },
      audio: audio ? { codec: audio.mux, numberOfChannels: audio.ch, sampleRate: audio.cfg.sampleRate } : undefined,
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
    });

    let failure = null;
    const venc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: e => { failure = e; } });
    venc.configure(vcfg);

    if (audio) {
      const aenc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: e => { failure = e; } });
      aenc.configure(audio.cfg);
      const { buf, ch } = audio, sr = buf.sampleRate;
      const s0 = Math.floor(start * sr), s1 = Math.min(buf.length, Math.floor(end * sr));
      const fade = num(V.fade), fadeN = Math.floor(fade * sr), len = s1 - s0;
      const chans = Array.from({ length: ch }, (_, c) => buf.getChannelData(Math.min(c, buf.numberOfChannels - 1)));
      const CH = 4096;
      for (let off = 0; off < len; off += CH) {
        const n = Math.min(CH, len - off), data = new Float32Array(n * ch);
        for (let c = 0; c < ch; c++) {
          const src = chans[c];
          for (let i = 0; i < n; i++) {
            const p = off + i;
            let g = 1;
            if (fadeN > 0) g = Math.min(1, p / fadeN, (len - p) / fadeN);
            data[c * n + i] = src[s0 + p] * g;
          }
        }
        const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round(off / sr * 1e6), data });
        aenc.encode(ad); ad.close();
        if (aenc.encodeQueueSize > 32) await new Promise(r => aenc.addEventListener('dequeue', r, { once: true }));
      }
      await aenc.flush(); aenc.close();
    }

    // ---- video frames
    const canvas = mkCanvas(W, H), ctx = canvas.getContext('2d', { alpha: false });
    const t0 = performance.now(), dt = 1e6 / fps;
    for (let i = 0; i < total; i++) {
      if (failure) throw failure;
      if (isCancelled()) { venc.close(); return null; }
      R.frame(ctx, start + i / fps);
      const vf = new VideoFrame(canvas, { timestamp: Math.round(i * dt), duration: Math.round(dt) });
      venc.encode(vf, { keyFrame: i % (fps * 2) === 0 });
      vf.close();
      if (venc.encodeQueueSize > 6) await new Promise(r => venc.addEventListener('dequeue', r, { once: true }));
      if (i % 10 === 0) {
        const el = (performance.now() - t0) / 1000, rate = (i + 1) / Math.max(el, 1e-3);
        onProgress({ progress: (i + 1) / total, fps: Math.round(rate), eta: (total - i - 1) / rate, phase: 'Rendering' });
        await new Promise(r => setTimeout(r, 0)); // let the UI breathe
      }
    }
    onProgress({ progress: 1, phase: 'Finalizing…' });
    await venc.flush(); venc.close();
    if (failure) throw failure;
    muxer.finalize();
    return new Blob([target.buffer], { type: 'video/mp4' });
  },
};
