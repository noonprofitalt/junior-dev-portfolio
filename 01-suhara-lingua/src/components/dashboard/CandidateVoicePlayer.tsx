import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Download, 
  Sparkles,
  FastForward,
  Rewind,
  AlertCircle
} from 'lucide-react';

interface CandidateVoicePlayerProps {
  spokenAudio: string;
  candidateName?: string;
  candidateId?: string | number;
  compact?: boolean;
}

function sniffAudioMime(bytes: Uint8Array, fallbackMime: string): { mime: string; ext: string } {
  if (bytes.length >= 8) {
    // EBML / WebM: 1A 45 DF A3
    if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
      return { mime: 'audio/webm', ext: 'webm' };
    }
    // ISO Base Media / MP4 / M4A: "ftyp" at offset 4
    if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
      return { mime: 'audio/mp4', ext: 'm4a' };
    }
    // Ogg: "OggS"
    if (bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) {
      return { mime: 'audio/ogg', ext: 'ogg' };
    }
    // WAV: "RIFF"
    if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
      return { mime: 'audio/wav', ext: 'wav' };
    }
    // MP3: "ID3" or frame sync
    if (
      (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
      (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
    ) {
      return { mime: 'audio/mpeg', ext: 'mp3' };
    }
  }
  const clean = fallbackMime.split(';')[0].trim().toLowerCase() || 'audio/webm';
  const ext = clean.includes('mp4') ? 'm4a' : clean.includes('ogg') ? 'ogg' : clean.includes('wav') ? 'wav' : clean.includes('mpeg') ? 'mp3' : 'webm';
  return { mime: clean, ext };
}

export function CandidateVoicePlayer(props: CandidateVoicePlayerProps) {
  return <CandidateVoicePlayerInner key={props.spokenAudio || 'empty'} {...props} />;
}

function CandidateVoicePlayerInner({ 
  spokenAudio, 
  candidateName = 'candidate', 
  candidateId = '',
  compact = false
}: CandidateVoicePlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const durationResolvedRef = useRef(false);
  const isPlayingRef = useRef(false);
  const seekCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Parse data URI into Blob bytes synchronously via memo; only manage ObjectURL lifecycle in effect
  const parsedAudio = React.useMemo(() => {
    if (!spokenAudio || typeof spokenAudio !== 'string' || !spokenAudio.trim()) {
      return { error: 'No voice audio data available.' } as const;
    }
    if (!spokenAudio.startsWith('data:')) {
      return { directUrl: spokenAudio, ext: 'webm' } as const;
    }
    const commaIdx = spokenAudio.indexOf(',');
    if (commaIdx === -1) {
      return { error: 'Invalid voice recording format.' } as const;
    }
    const header = spokenAudio.slice(0, commaIdx);
    const mimeMatch = header.match(/^data:([^;,]+)/i);
    const headerMime = mimeMatch ? mimeMatch[1] : 'audio/webm';
    const base64Data = spokenAudio.slice(commaIdx + 1).replace(/\s+/g, '');
    if (!base64Data) {
      return { error: 'Recorded voice clip is empty.' } as const;
    }
    try {
      const binaryString = atob(base64Data);
      const len = binaryString.length;
      if (len < 200) {
        return { error: 'Recorded voice clip is empty or corrupted (no audio frames captured).' } as const;
      }
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const { mime, ext } = sniffAudioMime(bytes, headerMime);
      return { bytes, mime, ext } as const;
    } catch {
      return { directUrl: spokenAudio, ext: 'webm' } as const;
    }
  }, [spokenAudio]);

  const [objectBlobUrl, setObjectBlobUrl] = useState<string | null>(null);
  const loadError = 'error' in parsedAudio ? parsedAudio.error : null;
  const fileExt = 'ext' in parsedAudio ? parsedAudio.ext : 'webm';
  const audioSrc =
    'directUrl' in parsedAudio ? parsedAudio.directUrl : 'bytes' in parsedAudio ? objectBlobUrl : null;

  useEffect(() => {
    let cancelled = false;
    durationResolvedRef.current = false;

    if (seekCleanupRef.current) {
      seekCleanupRef.current();
      seekCleanupRef.current = null;
    }

    if (!('bytes' in parsedAudio) || !parsedAudio.bytes) {
      return;
    }

    const blob = new Blob([parsedAudio.bytes], { type: parsedAudio.mime });
    const objectUrl = URL.createObjectURL(blob);
    Promise.resolve().then(() => {
      if (!cancelled) {
        setObjectBlobUrl(objectUrl);
      }
    });

    return () => {
      cancelled = true;
      if (seekCleanupRef.current) {
        seekCleanupRef.current();
        seekCleanupRef.current = null;
      }
      URL.revokeObjectURL(objectUrl);
    };
  }, [parsedAudio]);

  // Fix Chrome/MediaRecorder WebM infinite duration bug
  const handleDurationResolution = useCallback((audio: HTMLAudioElement) => {
    if (durationResolvedRef.current) return;

    if (!isFinite(audio.duration) || audio.duration === Infinity) {
      const onTimeUpdateAfterSeek = () => {
        audio.removeEventListener('timeupdate', onTimeUpdateAfterSeek);
        seekCleanupRef.current = null;
        if (isFinite(audio.currentTime) && audio.currentTime > 0) {
          const realDuration = audio.currentTime;
          setDuration(realDuration);
          durationResolvedRef.current = true;
          if (!isPlayingRef.current) {
            audio.currentTime = 0;
            setCurrentTime(0);
          }
        }
      };

      audio.addEventListener('timeupdate', onTimeUpdateAfterSeek);
      seekCleanupRef.current = () => audio.removeEventListener('timeupdate', onTimeUpdateAfterSeek);
      audio.currentTime = 1e101;
    } else if (audio.duration > 0) {
      setDuration(audio.duration);
      durationResolvedRef.current = true;
    }
  }, []);

  const handleLoadedMetadata = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setPlaybackError(null);
    handleDurationResolution(audio);
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentTime(audio.currentTime);

    // If duration wasn't resolved yet and currentTime exceeded previous estimate
    if (!durationResolvedRef.current && isFinite(audio.duration) && audio.duration !== Infinity && audio.duration > 0) {
      setDuration(audio.duration);
      durationResolvedRef.current = true;
    } else if (!durationResolvedRef.current && audio.currentTime > duration) {
      setDuration(audio.currentTime);
    }
  };

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        setPlaybackError(null);
        if (currentTime >= duration && duration > 0) {
          audio.currentTime = 0;
        }
        await audio.play();
        setIsPlaying(true);
      } catch (err) {
        console.warn('Audio playback error:', err);
        setIsPlaying(false);
        setPlaybackError('Browser could not play this audio stream directly — try Save Clip to download.');
      }
    }
  };

  const handleSeek = (newTime: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const safeTime = Math.max(0, Math.min(newTime, duration || 60));
    audio.currentTime = safeTime;
    setCurrentTime(safeTime);
  };

  const handleSkip = (seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const safeTarget = Math.max(0, Math.min((duration || 60), audio.currentTime + seconds));
    audio.currentTime = safeTarget;
    setCurrentTime(safeTarget);
  };

  const handleToggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const nextMuted = !isMuted;
    audio.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleVolumeChange = (newVol: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = newVol;
    setVolume(newVol);
    const muted = newVol === 0;
    audio.muted = muted;
    setIsMuted(muted);
  };

  const handleRateChange = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const rates = [1, 1.25, 1.5];
    const nextIdx = (rates.indexOf(playbackRate) + 1) % rates.length;
    const nextRate = rates[nextIdx];
    audio.playbackRate = nextRate;
    setPlaybackRate(nextRate);
  };

  const formatTime = (secs: number) => {
    if (!Number.isFinite(secs) || isNaN(secs) || secs <= 0) return '0:00';
    const total = Math.floor(secs);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (loadError) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-700 flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
        <span>{loadError}</span>
      </div>
    );
  }

  const effectiveDuration = duration > 0 ? duration : (currentTime > 0 ? currentTime : 30);
  const progressPercent = effectiveDuration > 0 ? Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100)) : 0;

  return (
    <div className="bg-gradient-to-b from-slate-50 to-slate-100/80 p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3 font-sans">
      {/* Hidden audio element that powers the player */}
      {audioSrc && (
        <audio
          ref={audioRef}
          src={audioSrc}
          preload="auto"
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(effectiveDuration);
          }}
          onError={() => {
            setIsPlaying(false);
            setPlaybackError('Audio stream failed to decode in this browser — use Save Clip to download.');
          }}
        />
      )}

      {playbackError && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-[11px] text-amber-800 flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
          <span>{playbackError}</span>
        </div>
      )}

      {/* Header bar with save/download action */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div>
            <h5 className="text-xs font-bold text-slate-800">Spoken Voice Submission</h5>
            <p className="text-[10px] text-slate-500 font-medium">Candidate English Speaking Fluency</p>
          </div>
        </div>

        {audioSrc && (
          <a 
            href={audioSrc}
            download={`voice_${candidateName}_${candidateId}.${fileExt}`}
            className="h-7 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-[11px] font-semibold flex items-center gap-1 transition-colors shadow-2xs cursor-pointer"
            title="Download candidate voice recording file"
          >
            <Download className="w-3 h-3 text-slate-500" />
            <span>Save Clip</span>
          </a>
        )}
      </div>

      {/* Visual Equalizer Waves (animated during active playback) */}
      {!compact && (
      <div className="h-7 flex items-center justify-center gap-1 px-3 bg-white border border-slate-200/80 rounded-xl overflow-hidden select-none">
        {Array.from({ length: 28 }).map((_, i) => {
          const isActive = isPlaying;
          const barHeight = isActive
            ? 18 + Math.sin((i + currentTime * 8) * 0.7) * 14
            : 6 + (i % 4) * 3;
          const isPassed = (i / 28) * 100 <= progressPercent;

          return (
            <div
              key={i}
              className={`w-1 rounded-full transition-all duration-150 ${
                isPassed 
                  ? 'bg-emerald-600' 
                  : isActive 
                  ? 'bg-slate-300' 
                  : 'bg-slate-200'
              }`}
              style={{ height: `${Math.max(4, Math.min(26, barHeight))}px` }}
            />
          );
        })}
      </div>
      )}

      {/* Smooth Timeline Scrubber & Live Timestamps */}
      <div className="space-y-1">
        <div className="relative flex items-center">
          <input
            type="range"
            min={0}
            max={effectiveDuration || 60}
            step={0.1}
            value={currentTime}
            onChange={(e) => handleSeek(parseFloat(e.target.value))}
            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
            style={{
              background: `linear-gradient(to right, #059669 0%, #059669 ${progressPercent}%, #e2e8f0 ${progressPercent}%, #e2e8f0 100%)`
            }}
          />
        </div>
        <div className="flex justify-between items-center text-[11px] font-mono font-medium text-slate-500 px-0.5">
          <span className="text-slate-800 font-bold">{formatTime(currentTime)}</span>
          <span>{formatTime(effectiveDuration)}</span>
        </div>
      </div>

      {/* Control Bar (Play, Skip, Speed, Volume) */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-1.5">
          {/* Rewind 5s */}
          <button
            type="button"
            onClick={() => handleSkip(-5)}
            className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
            title="Rewind 5 seconds"
          >
            <Rewind className="w-3.5 h-3.5" />
          </button>

          {/* Main Play/Pause Button */}
          <button
            type="button"
            onClick={handleTogglePlay}
            className={`w-9 h-9 rounded-xl flex items-center justify-center text-white transition-all shadow-sm cursor-pointer ${
              isPlaying
                ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-200'
                : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-200'
            }`}
            title={isPlaying ? 'Pause Audio' : 'Play Audio'}
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white translate-x-0.5" />}
          </button>

          {/* Forward 5s */}
          <button
            type="button"
            onClick={() => handleSkip(5)}
            className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
            title="Forward 5 seconds"
          >
            <FastForward className="w-3.5 h-3.5" />
          </button>

          {/* Replay */}
          <button
            type="button"
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.currentTime = 0;
                setCurrentTime(0);
              }
            }}
            className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
            title="Restart from beginning"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right side: Speed & Volume */}
        <div className="flex items-center gap-2">
          {/* Speed selector */}
          <button
            type="button"
            onClick={handleRateChange}
            className="h-8 px-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-bold font-mono transition-colors shadow-2xs cursor-pointer"
            title="Toggle playback speed"
          >
            {playbackRate}x
          </button>

          {/* Mute / Unmute & Volume */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2 h-8 shadow-2xs">
            <button
              type="button"
              onClick={handleToggleMute}
              className="text-slate-500 hover:text-slate-800 cursor-pointer"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? <VolumeX className="w-3.5 h-3.5 text-rose-500" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              className="w-12 h-1.5 bg-slate-200 rounded appearance-none cursor-pointer accent-emerald-600"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
