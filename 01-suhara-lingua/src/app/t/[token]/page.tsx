'use client';

import React, { useState, useEffect, useCallback, use, Suspense } from 'react';
import {
  Clock,
  ShieldAlert,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Send,
  Volume2,
  VolumeX,
  Shield,
  RotateCcw,
  Mic,
  Square,
  ShieldCheck,
  X,
  Award,
  Bookmark,
  BookmarkCheck,
  LayoutGrid,
  FileText,
  AlertCircle
} from 'lucide-react';
import { Confetti } from '@/components/ui/Confetti';
import { CandidateVoicePlayer } from '@/components/dashboard/CandidateVoicePlayer';
import { DulscoVisual } from '@/components/assessment/DulscoVisual';

interface WritingTopicClient {
  id: string;
  title: string;
  prompt: string;
}

interface QuestionClient {
  id: string;
  orderIndex: number;
  section: string;
  cefrTier: string;
  prompt: string;
  passage?: string;
  audioScript?: string;
  audioUrl?: string;
  options: string[];
  marks?: number;
  caseStudyTitle?: string;
  visualId?: string;
  visualCaption?: string;
}

interface TestData {
  assessmentMode?: 'DULSCO_L2' | 'STANDARD';
  dulscoBank?: 'QB1' | 'QB2';
  writingTopics?: WritingTopicClient[];
  candidate: {
    id: string;
    fullName: string;
    targetRole: string;
    branchName: string;
    testTrack: string;
    status: string;
    token: string;
  };
  durationMinutes: number;
  totalQuestions: number;
  questions: QuestionClient[];
}

export default function CandidateTestPage({
  params
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f7f7] flex items-center justify-center p-4">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-3 border-[#58cc02] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-bold text-[#777777] uppercase tracking-wider">Loading assessment...</p>
          </div>
        </div>
      }
    >
      <CandidateTestResolver params={params} />
    </Suspense>
  );
}

function CandidateTestResolver({
  params
}: {
  params: Promise<{ token: string }>;
}) {
  const resolvedParams = use(params);
  return <CandidateTestInner token={resolvedParams.token} />;
}

function CandidateTestInner({ token }: { token: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [testData, setTestData] = useState<TestData | null>(null);

  // Test flow states
  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [showReviewModal, setShowReviewModal] = useState<boolean>(false);
  const [showPalette, setShowPalette] = useState<boolean>(true);
  const [timeLeft, setTimeLeft] = useState<number>(20 * 60);
  const [tabSwitchCount, setTabSwitchCount] = useState<number>(0);
  const [showTabWarning, setShowTabWarning] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [completed, setCompleted] = useState<boolean>(false);
  const [restoredSession, setRestoredSession] = useState<boolean>(false);

  // Mobile Touch Ergonomics & Gestures
  const [slideDirection, setSlideDirection] = useState<'next' | 'prev' | null>(null);
  const [passageExpanded, setPassageExpanded] = useState<boolean>(true);
  const questionStripRef = React.useRef<HTMLDivElement | null>(null);
  const mainContainerRef = React.useRef<HTMLElement | null>(null);
  const timeLeftRef = React.useRef<number>(20 * 60);
  const touchStartRef = React.useRef<{ x: number; y: number; time: number } | null>(null);

  // Audio / Listening module states
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
  const [audioPlayCount, setAudioPlayCount] = useState<Record<string, number>>({});
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [audioErrorHint, setAudioErrorHint] = useState<string | null>(null);
  const audioPlayerRef = React.useRef<HTMLAudioElement | null>(null);

  // Eagerly pre-load speech synthesis voices on mount & clean up on unmount
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const v = window.speechSynthesis.getVoices();
      if (v && v.length > 0) {
        setAvailableVoices(v);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = null;
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Optional Writing Section (DULSCO Level 2) & Spoken Audio Response states
  const [isWritingSection, setIsWritingSection] = useState<boolean>(false);
  const [writingTopic, setWritingTopic] = useState<string>('');
  const [writingText, setWritingText] = useState<string>('');
  const [isSpeakingSection, setIsSpeakingSection] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isEncodingAudio, setIsEncodingAudio] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [recordingAttempts, setRecordingAttempts] = useState<number>(0);
  const [spokenAudioData, setSpokenAudioData] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const audioChunksRef = React.useRef<Blob[]>([]);
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);
  const spokenAudioRef = React.useRef<string | null>(null);
  const stopPromiseResolverRef = React.useRef<((audio: string | null) => void) | null>(null);

  useEffect(() => {
    spokenAudioRef.current = spokenAudioData;
  }, [spokenAudioData]);

  const syncVoiceDraft = useCallback(
    (audioValue: string) => {
      fetch('/api/test/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          token,
          answers,
          flagged,
          currentIndex,
          timeLeft: timeLeftRef.current,
          tabSwitchCount,
          writingTopic,
          writingText,
          spokenAudio: audioValue
        })
      }).catch(() => {});
    },
    [token, answers, flagged, currentIndex, tabSwitchCount, writingTopic, writingText]
  );

  const startRecording = async () => {
    setMicError(null);
    audioChunksRef.current = [];
    if (
      typeof window === 'undefined' ||
      typeof MediaRecorder === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setMicError('Voice recording is not supported on this older browser. You may tap Skip & Submit.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeCandidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4;codecs=mp4a.40.2',
        'audio/mp4',
        'audio/ogg;codecs=opus',
        'audio/ogg'
      ];
      const chosenMime =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m))
          : undefined;
      const mediaRecorder = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const resolvedMime =
          mediaRecorder.mimeType ||
          chosenMime ||
          audioChunksRef.current[0]?.type ||
          'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: resolvedMime });

        if (audioBlob.size < 250) {
          setIsEncodingAudio(false);
          setMicError('Recording was too short or no microphone audio was captured. Please tap the green button and speak clearly.');
          if (stopPromiseResolverRef.current) {
            stopPromiseResolverRef.current(null);
            stopPromiseResolverRef.current = null;
          }
          return;
        }

        setIsEncodingAudio(true);
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUri = typeof reader.result === 'string' ? reader.result : null;
          setIsEncodingAudio(false);
          if (dataUri) {
            spokenAudioRef.current = dataUri;
            setSpokenAudioData(dataUri);
            syncVoiceDraft(dataUri);
          } else {
            setMicError('Could not process the voice recording. Please try recording again.');
          }
          if (stopPromiseResolverRef.current) {
            stopPromiseResolverRef.current(dataUri);
            stopPromiseResolverRef.current = null;
          }
        };
        reader.onerror = () => {
          setIsEncodingAudio(false);
          setMicError('Could not read recorded audio. Please try recording again.');
          if (stopPromiseResolverRef.current) {
            stopPromiseResolverRef.current(null);
            stopPromiseResolverRef.current = null;
          }
        };
        reader.readAsDataURL(audioBlob);
      };

      mediaRecorder.start(500);
      setIsRecording(true);
      setRecordingSeconds(0);
      setRecordingAttempts((prev) => prev + 1);

      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 60) {
            stopRecording();
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setMicError('Microphone access denied or not available. You may skip this voice screen or re-enable your microphone in browser permissions.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      setIsEncodingAudio(true);
      try {
        if (typeof mediaRecorderRef.current.requestData === 'function') {
          mediaRecorderRef.current.requestData();
        }
      } catch {
        // ignore if requestData is unsupported
      }
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const stopRecordingAsync = useCallback((): Promise<string | null> => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== 'recording') {
      return Promise.resolve(spokenAudioRef.current);
    }
    return new Promise((resolve) => {
      const timeoutId = setTimeout(() => {
        stopPromiseResolverRef.current = null;
        resolve(spokenAudioRef.current);
      }, 4000);

      stopPromiseResolverRef.current = (audio) => {
        clearTimeout(timeoutId);
        resolve(audio);
      };

      stopRecording();
    });
  }, []);

  const storageKey = `suhara_lingua_session_${token}`;

  // Fetch test payload & check localStorage recovery
  useEffect(() => {
    async function loadTest() {
      try {
        const res = await fetch(`/api/test/${token}`);
        const data = await res.json();
        if (!data.success) {
          setError(data.error || 'Failed to load assessment.');
        } else {
          setTestData(data);
          if (data.writingTopics && data.writingTopics.length > 0) {
            setWritingTopic(data.writingTopics[0].title);
          }
          if (data.candidate.status === 'COMPLETED' && data.candidate.attempt?.submittedAt) {
            setCompleted(true);
          } else {
            try {
              const saved = localStorage.getItem(storageKey);
              const draft = data.candidate.draftProgress;
              if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed && parsed.answers) {
                  setAnswers(parsed.answers);
                  if (parsed.flagged) {
                    setFlagged(parsed.flagged);
                  }
                  if (typeof parsed.writingTopic === 'string') {
                    setWritingTopic(parsed.writingTopic);
                  }
                  if (typeof parsed.writingText === 'string') {
                    setWritingText(parsed.writingText);
                  }
                  if (
                    typeof parsed.currentIndex === 'number' &&
                    parsed.currentIndex >= 0 &&
                    parsed.currentIndex < data.questions.length
                  ) {
                    setCurrentIndex(parsed.currentIndex);
                  }
                  if (typeof parsed.timeLeft === 'number' && parsed.timeLeft > 0) {
                    setTimeLeft(parsed.timeLeft);
                  }
                  if (typeof parsed.tabSwitchCount === 'number') {
                    setTabSwitchCount(parsed.tabSwitchCount);
                  }
                  if (typeof parsed.spokenAudio === 'string' && parsed.spokenAudio.trim()) {
                    spokenAudioRef.current = parsed.spokenAudio;
                    setSpokenAudioData(parsed.spokenAudio);
                  } else if (draft?.spokenAudio && typeof draft.spokenAudio === 'string' && draft.spokenAudio.trim()) {
                    spokenAudioRef.current = draft.spokenAudio;
                    setSpokenAudioData(draft.spokenAudio);
                  }
                  setStarted(true);
                  setRestoredSession(true);
                }
              } else if (draft && draft.answers) {
                setAnswers(draft.answers);
                if (draft.flagged) setFlagged(draft.flagged);
                if (typeof draft.writingTopic === 'string') setWritingTopic(draft.writingTopic);
                if (typeof draft.writingText === 'string') setWritingText(draft.writingText);
                if (typeof draft.spokenAudio === 'string' && draft.spokenAudio.trim()) {
                  spokenAudioRef.current = draft.spokenAudio;
                  setSpokenAudioData(draft.spokenAudio);
                }
                if (typeof draft.currentIndex === 'number' && draft.currentIndex >= 0 && draft.currentIndex < data.questions.length) {
                  setCurrentIndex(draft.currentIndex);
                }
                if (typeof draft.timeLeft === 'number' && draft.timeLeft > 0) {
                  setTimeLeft(draft.timeLeft);
                } else {
                  setTimeLeft(data.durationMinutes * 60);
                }
                setStarted(true);
                setRestoredSession(true);
              } else {
                setTimeLeft(data.durationMinutes * 60);
              }
            } catch {
              setTimeLeft(data.durationMinutes * 60);
            }
          }
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Error connecting to test server';
        setError(message);
      } finally {
        setLoading(false);
      }
    }
    loadTest();
  }, [token, storageKey]);

  // Keep timeLeftRef synced without forcing heavy storage re-writes every second
  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  // Persist answers, flags & question position to localStorage and sync draft to Neon DB
  useEffect(() => {
    if (!started || completed) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          answers,
          flagged,
          writingTopic,
          writingText,
          spokenAudio: spokenAudioData || undefined,
          currentIndex,
          timeLeft: timeLeftRef.current,
          tabSwitchCount,
          lastSavedAt: Date.now()
        })
      );
    } catch {
      // Fallback without spokenAudio if localStorage quota is exceeded on mobile
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({
            answers,
            flagged,
            writingTopic,
            writingText,
            currentIndex,
            timeLeft: timeLeftRef.current,
            tabSwitchCount,
            lastSavedAt: Date.now()
          })
        );
      } catch {
        // ignore
      }
    }

    const syncTimer = setTimeout(() => {
      fetch('/api/test/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          token,
          answers,
          flagged,
          currentIndex,
          timeLeft: timeLeftRef.current,
          tabSwitchCount,
          writingTopic,
          writingText
        })
      }).catch(() => {});
    }, 1500);

    return () => clearTimeout(syncTimer);
  }, [answers, flagged, writingTopic, writingText, currentIndex, tabSwitchCount, started, completed, storageKey, token]);

  // Tab switch / blur detection
  useEffect(() => {
    if (!started || completed) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitchCount((prev) => prev + 1);
        setShowTabWarning(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [started, completed]);

  const stopAudio = useCallback(() => {
    setIsLoadingAudio(false);
    if (audioPlayerRef.current) {
      try {
        audioPlayerRef.current.pause();
        audioPlayerRef.current.currentTime = 0;
      } catch {
        // ignore
      }
      audioPlayerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setIsPlayingAudio(false);
  }, []);

  // Submission handler
  const handleSubmit = useCallback(async (audioDataOverride?: string) => {
    if (submitting || completed || !testData) return;
    stopAudio();
    setSubmitting(true);

    let resolvedAudio = audioDataOverride !== undefined ? audioDataOverride : spokenAudioRef.current;
    if (audioDataOverride === undefined && mediaRecorderRef.current?.state === 'recording') {
      resolvedAudio = await stopRecordingAsync();
    }

    const totalSeconds = testData.durationMinutes * 60;
    const timeSpent = Math.max(1, totalSeconds - timeLeftRef.current);
    const trimmedWriting = writingText.trim();
    const writingWordCount = trimmedWriting ? trimmedWriting.split(/\s+/).filter(Boolean).length : 0;

    try {
      const res = await fetch('/api/test/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          answers,
          tabSwitchCount,
          timeSpentSeconds: timeSpent,
          spokenAudio: resolvedAudio,
          spokenAudioData: resolvedAudio,
          writingResponse: trimmedWriting
            ? {
                topic: writingTopic || 'Optional Writing',
                text: trimmedWriting,
                wordCount: writingWordCount
              }
            : undefined
        })
      });

      const result = await res.json();
      if (result.success) {
        setCompleted(true);
        try {
          localStorage.removeItem(storageKey);
        } catch {
          // ignore
        }
      } else {
        alert(result.error || 'Failed to submit assessment. Please try again.');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Submission failed due to a network error.';
      alert(message);
    } finally {
      setSubmitting(false);
    }
  }, [submitting, completed, testData, token, answers, tabSwitchCount, writingTopic, writingText, storageKey, stopRecordingAsync]);

  // Countdown timer
  useEffect(() => {
    if (!started || completed) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [started, completed, handleSubmit]);

  const playAudio = (text: string, questionId: string, audioUrl?: string) => {
    if (typeof window === 'undefined') return;

    const currentPlays = audioPlayCount[questionId] || 0;
    if (currentPlays >= 3) {
      alert('You have reached the maximum allowed replays (3 times) for this listening question.');
      return;
    }

    setAudioErrorHint(null);
    setIsLoadingAudio(true);

    // Stop any previous audio or TTS playback
    if (audioPlayerRef.current) {
      try {
        audioPlayerRef.current.pause();
        audioPlayerRef.current.currentTime = 0;
      } catch {
        // ignore
      }
      audioPlayerRef.current = null;
    }

    const playWithWebSpeech = () => {
      if (!('speechSynthesis' in window)) {
        setIsLoadingAudio(false);
        setAudioErrorHint('Audio playback is not supported in this browser. Please use Chrome, Safari, or Edge.');
        return;
      }
      try {
        window.speechSynthesis.cancel();
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.92;
        utterance.pitch = 1.0;

        const voices = availableVoices.length > 0 ? availableVoices : window.speechSynthesis.getVoices();
        const naturalVoice =
          voices.find((v) => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Daniel') || v.name.includes('Serena'))) ||
          voices.find((v) => v.lang === 'en-US' || v.lang === 'en-GB') ||
          voices.find((v) => v.lang.startsWith('en'));

        if (naturalVoice) {
          utterance.voice = naturalVoice;
        }
        utterance.lang = 'en-US';

        utterance.onstart = () => {
          setIsLoadingAudio(false);
          setIsPlayingAudio(true);
        };

        utterance.onend = () => {
          setIsLoadingAudio(false);
          setIsPlayingAudio(false);
          setAudioPlayCount((prev) => ({
            ...prev,
            [questionId]: (prev[questionId] || 0) + 1
          }));
        };

        utterance.onerror = (e) => {
          console.warn('Speech synthesis playback error:', e);
          setIsLoadingAudio(false);
          setIsPlayingAudio(false);
          setAudioErrorHint('Audio playback interrupted. Tap "Play Audio" again or check your device volume.');
        };

        setTimeout(() => {
          window.speechSynthesis.speak(utterance);
        }, 30);
      } catch (err) {
        console.warn('Speech synthesis exception:', err);
        setIsLoadingAudio(false);
        setIsPlayingAudio(false);
        setAudioErrorHint('Unable to initialize audio on this device. Please ensure your volume is turned up.');
      }
    };

    // Fast path: Pre-recorded studio MP3 clip with instant playback & automatic TTS fallback
    if (audioUrl) {
      try {
        const audio = new Audio(audioUrl);
        audioPlayerRef.current = audio;

        audio.onplaying = () => {
          setIsLoadingAudio(false);
          setIsPlayingAudio(true);
        };

        audio.onended = () => {
          setIsLoadingAudio(false);
          setIsPlayingAudio(false);
          audioPlayerRef.current = null;
          setAudioPlayCount((prev) => ({
            ...prev,
            [questionId]: (prev[questionId] || 0) + 1
          }));
        };

        audio.onerror = () => {
          audioPlayerRef.current = null;
          playWithWebSpeech();
        };

        audio.play().catch(() => {
          audioPlayerRef.current = null;
          playWithWebSpeech();
        });
        return;
      } catch {
        playWithWebSpeech();
        return;
      }
    }

    playWithWebSpeech();
  };

  const handleNext = useCallback(() => {
    stopAudio();
    if (!testData) return;
    if (currentIndex < testData.questions.length - 1) {
      setSlideDirection('next');
      setCurrentIndex((prev) => prev + 1);
    } else {
      setShowReviewModal(true);
    }
  }, [currentIndex, testData]);

  const handlePrev = useCallback(() => {
    stopAudio();
    if (currentIndex > 0) {
      setSlideDirection('prev');
      setCurrentIndex((prev) => prev - 1);
    }
  }, [currentIndex]);

  // Touch Swipe Gesture Detection (Natural Mobile Swiping)
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || !testData || isSpeakingSection || isWritingSection || showReviewModal) return;
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    const duration = Date.now() - touchStartRef.current.time;
    touchStartRef.current = null;

    // Must be predominantly horizontal swipe (not vertical scroll), threshold > 45px, under 600ms
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 45 && duration < 600) {
      if (deltaX < 0) {
        handleNext(); // Swipe Left -> Next
      } else {
        handlePrev(); // Swipe Right -> Previous
      }
    }
  };

  // Reset inner scroll position instantaneously when question changes
  useEffect(() => {
    if (mainContainerRef.current) {
      mainContainerRef.current.scrollTop = 0;
    }
  }, [currentIndex, isSpeakingSection, isWritingSection]);

  // Reset slide animation direction
  useEffect(() => {
    if (!slideDirection) return;
    const t = setTimeout(() => setSlideDirection(null), 250);
    return () => clearTimeout(t);
  }, [slideDirection]);

  // Auto-center current question in the horizontal navigator strip (with safe fallback for older mobile browsers)
  useEffect(() => {
    if (!questionStripRef.current) return;
    const activeEl = questionStripRef.current.querySelector(`[data-q-idx="${currentIndex}"]`) as HTMLElement;
    if (activeEl) {
      try {
        activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      } catch {
        try {
          activeEl.scrollIntoView(false);
        } catch {
          // ignore
        }
      }
    }
  }, [currentIndex, showPalette]);

  // Keyboard navigation: 1-4 for options; Enter for next
  useEffect(() => {
    if (!started || completed || !testData || isSpeakingSection || isWritingSection || showReviewModal) return;

    const currentQuestion = testData.questions[currentIndex];
    if (!currentQuestion) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        const optionIdx = parseInt(e.key, 10) - 1;
        if (optionIdx < currentQuestion.options.length) {
          setAnswers((prev) => ({
            ...prev,
            [currentQuestion.id]: optionIdx
          }));
        }
      } else if (e.key === 'Enter') {
        handleNext();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [started, completed, testData, currentIndex, isSpeakingSection, isWritingSection, showReviewModal, handleNext, handlePrev]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f7f7] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-[#58cc02] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-extrabold text-[#777777] uppercase tracking-wider">Preparing your assessment...</p>
        </div>
      </div>
    );
  }

  if (error || !testData) {
    return (
      <div className="min-h-screen bg-[#f7f7f7] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border-2 border-[#e5e5e5] border-b-4 border-b-[#e5e5e5] rounded-2xl p-6 text-center">
          <div className="w-12 h-12 bg-[#ffdfe0] rounded-2xl flex items-center justify-center mx-auto mb-3 text-[#ff4b4b]">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-base font-extrabold text-[#4b4b4b] mb-1.5">Assessment Link Unavailable</h2>
          <p className="text-xs text-[#777777] mb-5 leading-relaxed font-bold">
            {error || 'This link may have already been used, expired, or was entered incorrectly.'}
          </p>
          <p className="text-[11px] text-[#afafaf] font-bold">Please contact your recruitment officer to request a new link.</p>
        </div>
      </div>
    );
  }

  const isDulscoExam = testData.assessmentMode === 'DULSCO_L2';
  const friendlyTrackLabel = isDulscoExam
    ? `DULSCO English Level 2 (${testData.dulscoBank || 'QB1'})`
    : testData.candidate.testTrack;

  // Already completed screen (Clean Confirmation Style)
  if (completed) {
    return (
      <div className="min-h-[100dvh] bg-[#f7f7f7] flex items-center justify-center p-4 relative overflow-hidden">
        <Confetti />
        <div className="max-w-md w-full bg-white border-2 border-[#e5e5e5] border-b-4 border-b-[#e5e5e5] rounded-2xl p-6 text-center relative z-10 animate-in fade-in duration-300">
          <div className="w-16 h-16 bg-[#fff5d6] border-2 border-[#ffc800] rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#ffc800] shadow-sm">
            <Award className="w-9 h-9" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#d7ffb8] text-[#58a700] rounded-full text-[11px] font-black uppercase tracking-wider mb-2">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isDulscoExam ? 'Submitted Successfully' : 'Assessment Recorded'}</span>
          </div>
          <h1 className="text-xl font-black text-[#4b4b4b] tracking-tight mb-1">
            Assessment Completed!
          </h1>
          <p className="text-xs text-[#777777] font-bold mb-5 leading-relaxed">
            Thank you, <span className="font-black text-[#4b4b4b]">{testData.candidate.fullName}</span>! Your responses have been safely saved and sent to the evaluation desk.
          </p>

          <div className="bg-[#f7f7f7] border-2 border-[#e5e5e5] rounded-xl p-3.5 text-left mb-5 text-xs space-y-1.5 font-bold">
            <div className="flex justify-between gap-2">
              <span className="text-[#777777]">Candidate:</span>
              <span className="text-[#4b4b4b] font-extrabold text-right">{testData.candidate.fullName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#777777]">Target Role:</span>
              <span className="text-[#4b4b4b] font-extrabold text-right">{testData.candidate.targetRole}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#777777]">Assessment:</span>
              <span className="text-[#1cb0f6] font-extrabold text-right">{friendlyTrackLabel}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#777777]">Status:</span>
              <span className="text-[#58a700] font-black text-right">Verified &amp; Submitted</span>
            </div>
          </div>

          <p className="text-[11px] text-[#afafaf] font-bold">You may safely close this browser window now.</p>
        </div>
      </div>
    );
  }

  // Onboarding screen before starting
  if (!started) {
    return (
      <div className="min-h-[100dvh] bg-[#f7f7f7] flex items-center justify-center p-4">
        <div className="max-w-md sm:max-w-lg w-full bg-white border-2 border-[#e5e5e5] border-b-4 border-b-[#e5e5e5] rounded-2xl p-5 sm:p-7 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <img
                src="/logo.png"
                alt="Suhara Agency"
                className="h-7 w-auto object-contain shrink-0"
              />
              <span className="text-[10px] sm:text-[11px] font-black text-[#1cb0f6] bg-[#ddf4ff] border border-[#84d8ff] px-2 py-0.5 rounded-md uppercase tracking-wider whitespace-nowrap">
                {isDulscoExam ? `DULSCO Level 2 · ${testData.dulscoBank || 'QB1'}` : testData.candidate.targetRole}
              </span>
            </div>

            <div className="flex items-center gap-1 text-[10px] sm:text-[11px] text-[#58a700] bg-[#d7ffb8] px-2.5 py-0.5 rounded-full font-black whitespace-nowrap">
              <Shield className="w-3 h-3 shrink-0" />
              <span>Verified Session</span>
            </div>
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-[#4b4b4b] tracking-tight mb-1.5">
            {isDulscoExam ? 'DULSCO English Level 2 Assessment' : 'English Skills Assessment'}
          </h1>
          <p className="text-[#777777] text-xs sm:text-sm font-bold leading-relaxed mb-5">
            Welcome, <span className="font-black text-[#4b4b4b]">{testData.candidate.fullName}</span>!{' '}
            {isDulscoExam
              ? 'This friendly 50-mark assessment checks everyday reading, visuals, signs, and spoken listening.'
              : 'This test evaluates your practical, everyday English for foreign employment.'}
          </p>

          <div className="space-y-3 mb-6 text-xs text-[#4b4b4b] font-bold border-y-2 border-[#e5e5e5] py-4">
            <div className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-[#ddf4ff] text-[#1899d6] flex items-center justify-center text-xs font-black shrink-0 border border-[#84d8ff]">1</span>
              <span className="leading-snug">
                {isDulscoExam ? (
                  <><strong>{testData.questions.length} Interactive Questions (50 Marks):</strong> Colored visuals, tap-to-count pictures, short stories, and clear listening clips.</>
                ) : (
                  <><strong>24 Questions:</strong> Workplace English, Reading Signs, and Listening to everyday conversations.</>
                )}
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-[#fff5d6] text-[#b88600] flex items-center justify-center text-xs font-black shrink-0 border border-[#ffc800]">2</span>
              <span className="leading-snug">
                <strong>{testData.durationMinutes} Minutes Total:</strong> Your answers save automatically as you tap each option.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-[#d7ffb8] text-[#58a700] flex items-center justify-center text-xs font-black shrink-0 border border-[#58cc02]">3</span>
              <span className="leading-snug">
                {isDulscoExam ? (
                  <><strong>Optional Writing &amp; Voice:</strong> Extra writing and speaking steps at the end are completely optional — skip anytime if you prefer.</>
                ) : (
                  <><strong>Easy Mobile Controls:</strong> Tap to select your answer. Swipe or tap Next to move forward.</>
                )}
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-[#ddf4ff] text-[#0284c7] flex items-center justify-center text-xs font-black shrink-0 border border-[#84d8ff]">
                <ShieldCheck className="w-3.5 h-3.5" />
              </span>
              <span className="leading-snug"><strong>Session Integrity:</strong> Please remain on this screen. Leaving the browser or switching applications is logged in your employer assessment dossier.</span>
            </div>
          </div>

          <button
            onClick={() => setStarted(true)}
            className="duo-btn duo-btn-green w-full h-12 text-sm font-black shadow-sm touch-manipulation cursor-pointer flex items-center justify-center gap-2"
          >
            <span>Start Assessment</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // Active Test Screen (Duolingo Interactive Mobile-First Style)
  const currentQ = testData.questions[currentIndex];
  const selectedOption = answers[currentQ.id];
  const answeredCount = Object.keys(answers).length;
  const progressPercent = Math.round(((currentIndex + 1) / testData.questions.length) * 100);
  const currentPlayCount = audioPlayCount[currentQ.id] || 0;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getSectionInfo = (index: number) => {
    if (isDulscoExam) {
      if (index < 20) {
        return {
          partNumber: 1,
          title: 'Part 1 · Visuals & Language',
          totalMarks: 20,
          badgeColor: 'bg-[#ddf4ff] text-[#1899d6] border-[#84d8ff]'
        };
      } else if (index < 25) {
        return {
          partNumber: 2,
          title: 'Part 2 · Reading Story',
          totalMarks: 10,
          badgeColor: 'bg-[#fff5d6] text-[#b88600] border-[#ffc800]'
        };
      } else {
        return {
          partNumber: 3,
          title: 'Part 3 · Situations & Listening',
          totalMarks: 20,
          badgeColor: 'bg-[#f3e8ff] text-[#9333ea] border-[#d8b4fe]'
        };
      }
    }

    if (index < 6) {
      return {
        partNumber: 1,
        title: 'Part 1 · Grammar',
        totalMarks: 25,
        badgeColor: 'bg-[#ddf4ff] text-[#1899d6] border-[#84d8ff]'
      };
    } else if (index < 12) {
      return {
        partNumber: 2,
        title: 'Part 2 · Vocabulary',
        totalMarks: 25,
        badgeColor: 'bg-[#d7ffb8] text-[#58a700] border-[#58cc02]'
      };
    } else if (index < 18) {
      return {
        partNumber: 3,
        title: 'Part 3 · Reading Notice',
        totalMarks: 25,
        badgeColor: 'bg-[#fff5d6] text-[#b88600] border-[#ffc800]'
      };
    } else {
      return {
        partNumber: 4,
        title: 'Part 4 · Audio Listening',
        totalMarks: 25,
        badgeColor: 'bg-[#f3e8ff] text-[#9333ea] border-[#d8b4fe]'
      };
    }
  };

  const sectionInfo = getSectionInfo(currentIndex);

  return (
    <div
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onPaste={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="test-viewport-shell bg-[#ffffff] text-[#4b4b4b] flex flex-col font-sans select-none overflow-hidden"
    >
      {/* Top Mobile-First Header */}
      <header className="shrink-0 z-20 bg-white border-b border-[#e5e5e5] px-2.5 sm:px-6 pt-safe">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-1.5 sm:gap-2.5 py-2">
          {/* Exit / Pause */}
          <button
            onClick={() => {
              if (confirm('Are you sure you want to pause your assessment? Your progress is saved.')) {
                window.location.reload();
              }
            }}
            className="w-8 h-8 rounded-xl hover:bg-[#f7f7f7] text-[#afafaf] hover:text-[#4b4b4b] flex items-center justify-center transition cursor-pointer shrink-0 touch-manipulation"
            title="Pause / Exit"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Time Remaining Pill */}
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border shrink-0 ${
            timeLeft < 180
              ? 'bg-[#ffdfe0] text-[#ff4b4b] border-[#ff4b4b] animate-pulse'
              : 'bg-[#fff5d6] text-[#b88600] border-[#ffc800]'
          }`}>
            <Clock className="w-3.5 h-3.5" />
            <span className="font-mono">{formatTime(timeLeft)}</span>
          </div>

          {/* Right Header Status: Session Focus & Question Navigator Pill */}
          <div className="flex items-center gap-2">
            {tabSwitchCount === 0 ? (
              <div
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-[#d7ffb8] text-[#58a700] border border-[#58cc02] shadow-xs select-none"
                title="Assessment session focus verified - 0 interruptions"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Focus: </span>
                <span>Verified</span>
              </div>
            ) : (
              <div
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-[#fff5d6] text-[#b88600] border border-[#ffc800] shadow-xs select-none"
                title={`${tabSwitchCount} window/app switch(es) recorded`}
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>{tabSwitchCount} {tabSwitchCount === 1 ? 'Notice' : 'Notices'}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowPalette((prev) => !prev)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-black border transition-all cursor-pointer shrink-0 touch-manipulation ${
                showPalette
                  ? 'bg-[#ddf4ff] text-[#1899d6] border-[#84d8ff]'
                  : 'bg-[#f7f7f7] text-[#777777] border-[#e5e5e5]'
              }`}
              title="Toggle Question Navigator"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{currentIndex + 1}/{testData.questions.length}</span>
            </button>
          </div>
        </div>

        {/* Edge-to-Edge Sleek Glossy Progress Bar */}
        <div className="w-full h-1.5 bg-[#e5e5e5] overflow-hidden relative">
          <div
            className="h-full bg-[#58cc02] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Tab Switch Warning Toast */}
      {showTabWarning && (
        <div className="bg-[#b45309] text-white text-xs px-4 py-2 text-center flex items-center justify-center gap-2 animate-in fade-in duration-150 font-bold">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>Notice: Window switch detected ({tabSwitchCount} total). Session focus changes are logged in your assessment report.</span>
          <button
            onClick={() => setShowTabWarning(false)}
            className="underline ml-2 hover:opacity-80 font-black cursor-pointer text-xs touch-manipulation"
          >
            Acknowledge
          </button>
        </div>
      )}

      {/* Horizontal Auto-Centering Question Strip */}
      {showPalette && !isSpeakingSection && !isWritingSection && (
        <div className="shrink-0 bg-[#f7f7f7] border-b border-[#e5e5e5] px-3 sm:px-6 py-1.5">
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
            <div
              ref={questionStripRef}
              className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar scroll-smooth py-0.5 flex-1"
            >
              {testData.questions.map((q, idx) => {
                const isAns = answers[q.id] !== undefined;
                const isFlg = !!flagged[q.id];
                const isCur = idx === currentIndex;

                let pillClass = 'bg-white border-[#e5e5e5] text-[#777777]';
                if (isAns) {
                  pillClass = 'bg-[#d7ffb8] border-[#58cc02] text-[#58a700] font-black';
                }
                if (isFlg) {
                  pillClass = 'bg-[#fff5d6] border-[#ffc800] text-[#b88600] font-black';
                }
                if (isCur) {
                  pillClass += ' ring-2 ring-[#1cb0f6] border-[#1cb0f6]';
                }

                return (
                  <button
                    key={q.id}
                    data-q-idx={idx}
                    type="button"
                    onClick={() => {
                      stopAudio();
                      setSlideDirection(idx > currentIndex ? 'next' : 'prev');
                      setCurrentIndex(idx);
                    }}
                    className={`h-8 min-w-[34px] px-2 rounded-lg border-2 text-xs font-black flex items-center justify-center relative shrink-0 transition-transform active:scale-95 touch-manipulation cursor-pointer ${pillClass}`}
                    title={`Question ${idx + 1}`}
                  >
                    <span>{idx + 1}</span>
                    {isFlg && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#ffc800] rounded-full ring-1 ring-white" />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowReviewModal(true)}
              className="text-[11px] font-black text-[#1cb0f6] hover:underline cursor-pointer shrink-0 ml-1 px-2.5 py-1 bg-white border border-[#bae6fd] rounded-lg touch-manipulation"
            >
              Review All
            </button>
          </div>
        </div>
      )}

      {/* Main Scrollable Container (Automatically fits any viewport height between header & footer) */}
      <main
        ref={mainContainerRef}
        className="flex-1 min-h-0 overflow-y-auto scroll-touch px-3.5 sm:px-6 py-3 sm:py-5"
      >
        <div className="max-w-5xl w-full mx-auto flex flex-col justify-start pb-4">
        {isWritingSection ? (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b-2 border-[#e5e5e5] pb-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ddf4ff] text-[#1899d6] text-xs font-black border border-[#84d8ff]">
                <FileText className="w-3.5 h-3.5" />
                <span>Optional Writing Practice</span>
              </div>
              <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-[#f7f7f7] text-[#777777] border border-[#e5e5e5]">
                Optional · Can Skip
              </span>
            </div>

            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#4b4b4b] leading-snug">
                Short Writing (Optional)
              </h2>
              <p className="text-xs text-[#777777] font-bold mt-1 leading-relaxed">
                If you feel comfortable, choose one topic below and write a short paragraph (suggested: 70+ words). This is completely optional and does not block your score — you can skip anytime.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(testData.writingTopics || []).map((topic) => {
                const isSelected = writingTopic === topic.title;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setWritingTopic(topic.title)}
                    className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer touch-manipulation ${
                      isSelected
                        ? 'bg-[#ddf4ff] border-[#1cb0f6] text-[#1899d6]'
                        : 'bg-white border-[#e5e5e5] hover:bg-[#f7f7f7] text-[#4b4b4b]'
                    }`}
                  >
                    <div className="text-xs font-black">{topic.title}</div>
                    <div className="text-[11px] font-bold opacity-80 mt-0.5">{topic.prompt}</div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="text-[#4b4b4b] truncate">Your Response ({writingTopic || 'Selected Topic'}):</span>
                <span
                  className={`font-mono px-2.5 py-0.5 rounded-full border whitespace-nowrap ${
                    (writingText.trim() ? writingText.trim().split(/\s+/).filter(Boolean).length : 0) >= 70
                      ? 'bg-[#d7ffb8] text-[#58a700] border-[#58cc02]'
                      : 'bg-[#f7f7f7] text-[#777777] border-[#e5e5e5]'
                  }`}
                >
                  {writingText.trim() ? writingText.trim().split(/\s+/).filter(Boolean).length : 0} / 70 words
                </span>
              </div>
              <textarea
                rows={6}
                value={writingText}
                onChange={(e) => setWritingText(e.target.value)}
                placeholder="Write a few sentences about your favourite topic here... (or click Skip Writing below if you prefer not to write)"
                className="w-full p-3.5 rounded-2xl border-2 border-[#e5e5e5] focus:border-[#1cb0f6] bg-white text-sm font-medium text-[#4b4b4b] outline-none resize-y select-text"
              />
            </div>
          </div>
        ) : isSpeakingSection ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#e5e5e5] pb-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f3e8ff] text-[#9333ea] text-xs font-black border border-[#d8b4fe]">
                <Mic className="w-3.5 h-3.5" />
                <span>{isDulscoExam ? 'Optional Voice Introduction' : 'Voice Fluency Check'}</span>
              </div>
              <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-[#f7f7f7] text-[#777777] border border-[#e5e5e5] whitespace-nowrap">
                {isDulscoExam ? 'Optional · Can Skip' : '30–60 Seconds'}
              </span>
            </div>

            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#4b4b4b] leading-snug">
                {isDulscoExam ? 'Voice Introduction (Optional)' : 'Voice Self-Introduction'}
              </h2>
              <p className="text-xs text-[#777777] font-bold mt-1 leading-relaxed">
                {isDulscoExam
                  ? 'If you feel comfortable, record a short English introduction. Otherwise, tap "Skip & Submit" below — your 50-mark answers are already saved.'
                  : 'European employers will listen to this short voice recording to understand your English speaking clarity.'}
              </p>
            </div>

            <div className="p-3.5 bg-[#f7f7f7] border-2 border-[#e5e5e5] rounded-xl text-xs text-[#4b4b4b] space-y-1.5 font-bold leading-relaxed">
              <div className="font-black text-[#1cb0f6] uppercase tracking-wider text-[11px]">
                Please speak on these 3 points (in English):
              </div>
              <ol className="list-decimal list-inside space-y-1 text-[#666666]">
                <li>Say your name and where you are from.</li>
                <li>State the job you are applying for and your past experience.</li>
                <li>{isDulscoExam ? 'Share why you are excited about this opportunity.' : 'Say why you want to work abroad in Europe.'}</li>
              </ol>
            </div>

            {micError && (
              <div className="p-3 bg-[#ffdfe0] border-2 border-[#ff4b4b] text-[#ff4b4b] rounded-xl text-xs font-bold">
                {micError}
              </div>
            )}

            {/* Circular Tactile Recording Button & Unlimited Re-attempts UI */}
            <div className="flex flex-col items-center justify-center py-6 px-4 bg-[#f7f7f7] border-2 border-[#e5e5e5] rounded-2xl gap-3">
              {!isRecording && isEncodingAudio && (
                <div className="flex flex-col items-center gap-2 py-4">
                  <div className="w-10 h-10 rounded-full border-4 border-[#1cb0f6] border-t-transparent animate-spin" />
                  <span className="text-xs font-black text-[#4b4b4b]">Processing &amp; Saving Voice Recording...</span>
                  <span className="text-[11px] text-[#777777] font-bold">Please wait a moment before submitting.</span>
                </div>
              )}

              {!isRecording && !isEncodingAudio && !spokenAudioData && (
                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={startRecording}
                    className="w-20 h-20 rounded-full bg-[#16a34a] hover:bg-[#15803d] active:scale-95 text-white flex items-center justify-center shadow-lg transition-transform touch-manipulation cursor-pointer"
                    title="Tap to record"
                  >
                    <Mic className="w-8 h-8" />
                  </button>
                  <span className="text-xs font-black text-[#4b4b4b]">
                    {recordingAttempts === 0 ? 'Tap to Record Voice' : `Ready for Attempt #${recordingAttempts + 1}`}
                  </span>
                  <span className="text-[11px] text-[#777777] font-bold text-center">
                    {recordingAttempts === 0
                      ? 'Allow microphone access if prompted · Speak clearly'
                      : 'Take your time. Speak clearly into your phone.'}
                  </span>
                </div>
              )}

              {isRecording && (
                <div className="flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="w-20 h-20 rounded-full bg-[#dc2626] animate-mic-pulse text-white flex items-center justify-center shadow-lg active:scale-95 transition-transform touch-manipulation cursor-pointer"
                    title="Tap to finish"
                  >
                    <Square className="w-7 h-7 fill-current" />
                  </button>
                  <div className="flex items-center gap-2 text-[#dc2626] font-black text-sm">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#dc2626] animate-ping" />
                    <span>Recording Attempt #{recordingAttempts}... {recordingSeconds}s / 60s</span>
                  </div>
                  <span className="text-[11px] text-[#777777] font-bold">Tap red square when finished speaking</span>
                </div>
              )}

              {spokenAudioData && !isRecording && (
                <div className="w-full space-y-3 flex flex-col items-center">
                  {/* Status & Attempt Banner */}
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <div className="flex items-center gap-1.5 text-[#58a700] text-xs font-black bg-[#d7ffb8] px-3 py-1 rounded-full border border-[#58cc02]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Recording Complete ({recordingSeconds}s)</span>
                    </div>
                    {recordingAttempts > 0 && (
                      <span className="text-[11px] font-black text-[#777777] bg-white px-2.5 py-1 rounded-full border border-[#e5e5e5]">
                        Attempt #{recordingAttempts}
                      </span>
                    )}
                  </div>

                  {/* Audio Player to Listen Back */}
                  <div className="w-full max-w-md bg-white p-3 rounded-xl border-2 border-[#e5e5e5] shadow-xs space-y-2">
                    <p className="text-[11px] font-extrabold text-[#777777] text-center">
                      🎧 Listen to how you sound to the European employer:
                    </p>
                    <CandidateVoicePlayer 
                      spokenAudio={spokenAudioData} 
                      candidateName={testData.candidate.fullName} 
                      candidateId={testData.candidate.id} 
                    />
                  </div>

                  {/* Quality & Duration Guidance */}
                  {recordingSeconds < 20 ? (
                    <div className="w-full max-w-md p-3 bg-[#fff5d6] border-2 border-[#ffc800] rounded-xl text-xs text-[#b88600] font-bold leading-relaxed space-y-1">
                      <p className="font-black flex items-center gap-1.5 text-[#b88600]">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>Short Recording Notice ({recordingSeconds}s)</span>
                      </p>
                      <p className="text-[11px] text-[#777777]">
                        Your recording is relatively short. European employers recommend speaking for at least <strong>25 to 60 seconds</strong> to demonstrate your conversational fluency. If you stumbled or missed any points, feel free to re-record!
                      </p>
                    </div>
                  ) : (
                    <div className="w-full max-w-md p-2.5 bg-[#f0fdf4] border border-[#86efac] rounded-xl text-xs text-[#166534] font-bold text-center">
                      ✨ Great job! Your response duration is ideal ({recordingSeconds}s).
                    </div>
                  )}

                  {/* Re-record Action: High Visibility & Unlimited Re-attempts */}
                  <div className="flex flex-col items-center gap-1.5 pt-1 w-full max-w-md">
                    <button
                      type="button"
                      onClick={() => {
                        spokenAudioRef.current = null;
                        setSpokenAudioData(null);
                        setRecordingSeconds(0);
                        syncVoiceDraft('');
                      }}
                      className="duo-btn duo-btn-outline w-full h-11 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 touch-manipulation cursor-pointer border-[#1cb0f6] text-[#1cb0f6] hover:bg-[#ddf4ff]"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Re-record Voice (Unlimited Attempts)</span>
                    </button>
                    <p className="text-[11px] text-[#777777] font-extrabold text-center">
                      You can re-record as many times as you like until you are completely satisfied before submitting.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Section Banner */}
            <div className="flex items-center justify-between gap-2 p-2 rounded-xl border-2 bg-[#f7f7f7] border-[#e5e5e5]">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`text-[10px] font-black tracking-wider uppercase px-2.5 py-0.5 rounded-lg border-2 ${sectionInfo.badgeColor}`}>
                  {sectionInfo.title}
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-[#fff5d6] text-[#b88600] border border-[#ffc800]">
                  {currentQ.marks || 4} {(currentQ.marks || 4) === 1 ? 'Mark' : 'Marks'}
                </span>
              </div>
              <div className="text-[11px] font-extrabold text-[#777777] whitespace-nowrap">
                <span>Q{currentIndex + 1} / {testData.questions.length}</span>
              </div>
            </div>

            {/* Responsive 2-Pane PC Layout when Visual or Passage exists; Centered Single Pane on Text-Only */}
            <div
              className={
                currentQ.visualId || currentQ.passage
                  ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 lg:items-start'
                  : 'max-w-2xl mx-auto w-full space-y-3'
              }
            >
              {(currentQ.visualId || currentQ.passage) && (
                <div className="lg:col-span-5 space-y-3">
                  {/* Case Study Header & Responsive Passage */}
                  {currentQ.passage && (
                    <div className="rounded-xl border-2 border-[#bae6fd] bg-[#f0f9ff] p-3 text-[#0369a1] space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-black text-xs">
                          <FileText className="w-4 h-4 text-[#0284c7] shrink-0" />
                          <span>{currentQ.caseStudyTitle || 'Workplace Notice'}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPassageExpanded((prev) => !prev)}
                          className="text-[11px] font-black text-[#0284c7] hover:underline cursor-pointer touch-manipulation px-2 py-0.5 rounded bg-white border border-[#bae6fd]"
                        >
                          {passageExpanded ? 'Hide Story' : 'Read Story'}
                        </button>
                      </div>

                      {passageExpanded && (
                        <div className="text-xs leading-relaxed font-bold text-[#334155] whitespace-pre-line bg-white p-3 rounded-lg border border-[#bae6fd]/60 max-h-40 lg:max-h-56 overflow-y-auto pr-2">
                          {currentQ.passage}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Colored Interactive / Cartoon Visual */}
                  {currentQ.visualId && (
                    <DulscoVisual visualId={currentQ.visualId} questionId={currentQ.id} />
                  )}
                </div>
              )}

              <div className={currentQ.visualId || currentQ.passage ? 'lg:col-span-7 space-y-3' : 'space-y-3'}>
                {/* Listening Section Audio Player */}
                {currentQ.section === 'LISTENING' && (currentQ.audioUrl || currentQ.audioScript) && (
                  <div className="duo-card p-3.5 sm:p-4 bg-[#f7f7f7] border-2 border-[#e5e5e5] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Volume2 className="w-4 h-4 text-[#1cb0f6]" />
                        <span className="text-xs font-black text-[#1cb0f6] uppercase tracking-wider">
                          Spoken Dialogue
                        </span>
                      </div>
                      <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-white border border-[#e5e5e5] text-[#777777]">
                        Replays: {currentPlayCount} / 3
                      </span>
                    </div>

                    <p className="text-xs text-[#777777] font-bold">
                      Listen to the audio clip, then select the best answer below.
                    </p>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      {!isPlayingAudio && !isLoadingAudio ? (
                        <button
                          onClick={() => playAudio(currentQ.audioScript || '', currentQ.id, currentQ.audioUrl)}
                          disabled={currentPlayCount >= 3}
                          className="duo-btn duo-btn-blue h-11 w-full sm:w-auto px-5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 touch-manipulation cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" />
                          <span>{currentPlayCount === 0 ? 'Play Audio Dialogue' : 'Replay Audio'}</span>
                        </button>
                      ) : isLoadingAudio ? (
                        <button
                          type="button"
                          disabled
                          className="duo-btn duo-btn-blue h-11 w-full sm:w-auto px-5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 opacity-90"
                        >
                          <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Starting Audio...</span>
                        </button>
                      ) : (
                        <button
                          onClick={stopAudio}
                          className="duo-btn duo-btn-outline h-11 w-full sm:w-auto px-5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 touch-manipulation cursor-pointer"
                        >
                          <VolumeX className="w-4 h-4 text-[#ff4b4b]" />
                          <span>Pause Audio</span>
                        </button>
                      )}

                      {isPlayingAudio && (
                        <div className="flex items-center gap-1.5 text-xs text-[#1cb0f6] font-black animate-pulse">
                          <span className="w-2 h-2 rounded-full bg-[#1cb0f6]" />
                          <span>Playing audio...</span>
                        </div>
                      )}
                    </div>

                    {audioErrorHint && (
                      <div className="p-2.5 bg-[#fff5d6] border border-[#ffc800] rounded-xl text-[11px] text-[#777777] font-bold">
                        <p className="text-[#ff9600] font-black mb-0.5">⚠️ Audio Notice:</p>
                        {audioErrorHint}
                      </div>
                    )}
                  </div>
                )}

                {/* Question Prompt */}
                <h2 className="text-base sm:text-lg font-black text-[#4b4b4b] leading-snug whitespace-pre-line pt-1">
                  {currentQ.prompt}
                </h2>

                {/* Duolingo Option Choice Cards (3-Column on Tablet/Desktop when no side-pane, 1-Column stacked cleanly inside PC 2-pane or mobile) */}
                <div
                  className={`grid grid-cols-1 gap-2.5 pt-1 ${
                    currentQ.visualId || currentQ.passage
                      ? 'sm:grid-cols-2 lg:grid-cols-1'
                      : currentQ.options.length === 3
                      ? 'sm:grid-cols-3'
                      : 'md:grid-cols-2'
                  }`}
                >
                  {currentQ.options.map((opt, idx) => {
                    const isSelected = selectedOption === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setAnswers((prev) => ({
                            ...prev,
                            [currentQ.id]: idx
                          }));
                        }}
                        className={`w-full text-left px-3.5 py-3 rounded-xl border-2 transition-colors active:scale-[0.99] touch-manipulation flex items-center justify-between cursor-pointer min-h-[48px] ${
                          isSelected
                            ? 'border-[#84d8ff] border-b-[3px] border-b-[#1899d6] bg-[#ddf4ff] text-[#1899d6]'
                            : 'border-[#e5e5e5] border-b-[3px] border-b-[#e5e5e5] bg-white hover:bg-[#f7f7f7] text-[#4b4b4b]'
                        }`}
                      >
                        <div className="flex items-center gap-3 pr-2">
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-mono font-black border shrink-0 ${
                              isSelected
                                ? 'border-[#84d8ff] bg-[#1cb0f6] text-white'
                                : 'border-[#e5e5e5] bg-[#f7f7f7] text-[#777777]'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold leading-normal">{opt}</span>
                        </div>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-[#1899d6] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
        </div>
      </main>

      {/* Bottom Action Bar (Pinned inside 100dvh flex shell — never overlaps content!) */}
      <footer className="shrink-0 z-30 bg-white border-t-2 border-[#e5e5e5] px-4 py-2.5 pb-safe">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2.5">
          {isWritingSection ? (
            <>
              <button
                type="button"
                onClick={() => setIsWritingSection(false)}
                className="duo-btn duo-btn-outline h-11 px-4 text-xs font-bold touch-manipulation"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                <span>Questions</span>
              </button>

              <div className="flex items-center gap-2">
                {writingText.trim() ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setWritingText('');
                        setIsWritingSection(false);
                        setIsSpeakingSection(true);
                      }}
                      className="text-xs text-[#777777] hover:text-[#4b4b4b] font-bold underline cursor-pointer p-2 touch-manipulation"
                    >
                      Clear &amp; Skip
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsWritingSection(false);
                        setIsSpeakingSection(true);
                      }}
                      className="duo-btn duo-btn-green h-11 px-5 text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-sm touch-manipulation"
                    >
                      <span>Save &amp; Continue</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIsWritingSection(false);
                      setIsSpeakingSection(true);
                    }}
                    className="duo-btn duo-btn-outline h-11 px-5 text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-sm touch-manipulation"
                  >
                    <span>Skip Writing</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </>
          ) : isSpeakingSection ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setIsSpeakingSection(false);
                  if (isDulscoExam && testData.writingTopics?.length) {
                    setIsWritingSection(true);
                  }
                }}
                className="duo-btn duo-btn-outline h-11 px-4 text-xs font-bold touch-manipulation"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                <span>{isDulscoExam && testData.writingTopics?.length ? 'Back' : 'Questions'}</span>
              </button>

              <div className="flex items-center gap-2">
                {!spokenAudioData ? (
                  <button
                    type="button"
                    onClick={() => handleSubmit('')}
                    disabled={submitting || isRecording || isEncodingAudio}
                    className="duo-btn duo-btn-green h-11 px-5 text-xs sm:text-sm font-black flex items-center gap-2 shadow-sm touch-manipulation disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Submitting...' : isEncodingAudio ? 'Saving Voice...' : isRecording ? 'Recording...' : isDulscoExam ? 'Skip & Submit' : 'Skip Voice & Submit'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSubmit()}
                    disabled={submitting || isRecording || isEncodingAudio}
                    className="duo-btn duo-btn-green h-11 px-6 text-xs sm:text-sm font-black flex items-center gap-2 shadow-sm touch-manipulation disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Submitting...' : isEncodingAudio ? 'Saving Voice...' : 'Submit Assessment'}</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Left Actions: Previous & Flag */}
              <div className="flex items-center gap-1.5 shrink-0">
                {currentIndex > 0 && (
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="duo-btn duo-btn-outline h-11 px-3 sm:px-4 text-xs font-bold flex items-center gap-1 touch-manipulation"
                    title="Previous Question"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">Previous</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setFlagged((prev) => ({
                      ...prev,
                      [currentQ.id]: !prev[currentQ.id]
                    }));
                  }}
                  className={`h-11 px-3 rounded-xl border-2 text-xs font-black flex items-center gap-1 transition-all touch-manipulation cursor-pointer ${
                    flagged[currentQ.id]
                      ? 'bg-[#fff5d6] border-[#ffc800] text-[#b88600]'
                      : 'bg-white border-[#e5e5e5] text-[#777777]'
                  }`}
                  title="Flag question for review"
                >
                  {flagged[currentQ.id] ? (
                    <BookmarkCheck className="w-4 h-4 text-[#b88600]" />
                  ) : (
                    <Bookmark className="w-4 h-4 text-[#777777]" />
                  )}
                  <span className="hidden sm:inline">{flagged[currentQ.id] ? 'Flagged' : 'Flag'}</span>
                </button>
              </div>

              {/* Right Action: Dominant Next / Finish Button */}
              <button
                type="button"
                onClick={handleNext}
                className="duo-btn duo-btn-green h-11 sm:h-12 flex-1 sm:flex-initial sm:px-7 text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 shadow-sm touch-manipulation"
              >
                <span>{currentIndex < testData.questions.length - 1 ? 'Next Question' : 'Review & Finish'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </footer>

      {/* Pre-Submission Comprehensive Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto pb-safe animate-in fade-in duration-150">
          <div className="max-w-lg w-full bg-white border-2 border-[#e5e5e5] border-b-4 border-b-[#e5e5e5] rounded-2xl p-5 sm:p-6 my-auto text-left relative">
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#e5e5e5] mb-4">
              <div>
                <h3 className="text-base font-black text-[#4b4b4b]">
                  Review Your Answers ({testData.questions.length} Questions)
                </h3>
                <p className="text-xs text-[#777777] font-bold">
                  Tap any question number to review or change your answer.
                </p>
              </div>
              <button
                onClick={() => setShowReviewModal(false)}
                className="w-8 h-8 rounded-xl hover:bg-[#f7f7f7] text-[#afafaf] hover:text-[#4b4b4b] flex items-center justify-center cursor-pointer touch-manipulation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Stats Summary */}
            <div className="grid grid-cols-3 gap-2 mb-3.5 text-center">
              <div className="p-2.5 bg-[#d7ffb8] border-2 border-[#58cc02] rounded-xl">
                <div className="text-base sm:text-lg font-black text-[#58a700]">{answeredCount}/{testData.questions.length}</div>
                <div className="text-[9px] sm:text-[10px] font-black uppercase text-[#58a700] truncate">Answered</div>
              </div>
              <div className={`p-2.5 rounded-xl border-2 ${
                testData.questions.length - answeredCount > 0
                  ? 'bg-[#ffdfe0] border-[#ff4b4b] text-[#ff4b4b]'
                  : 'bg-[#f7f7f7] border-[#e5e5e5] text-[#777777]'
              }`}>
                <div className="text-base sm:text-lg font-black">{testData.questions.length - answeredCount}</div>
                <div className="text-[9px] sm:text-[10px] font-black uppercase truncate">Remaining</div>
              </div>
              <div className="p-2.5 bg-[#fff5d6] border-2 border-[#ffc800] rounded-xl">
                <div className="text-base sm:text-lg font-black text-[#b88600]">
                  {Object.values(flagged).filter(Boolean).length}
                </div>
                <div className="text-[9px] sm:text-[10px] font-black uppercase text-[#b88600] truncate">Flagged</div>
              </div>
            </div>

            {testData.questions.length - answeredCount > 0 && (
              <div className="mb-4 p-2.5 bg-[#ffdfe0] border-2 border-[#ff4b4b] rounded-xl text-xs text-[#ff4b4b] font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>You have {testData.questions.length - answeredCount} unanswered questions! Tap any number below to answer.</span>
              </div>
            )}

            {/* Interactive Question Grid */}
            <div className="mb-4">
              <div className="text-[11px] font-black uppercase tracking-wider text-[#777777] mb-2">
                Tap any question to jump to it:
              </div>
              <div className="grid grid-cols-7 sm:grid-cols-8 gap-1.5 max-h-48 overflow-y-auto pr-1">
                {testData.questions.map((q, idx) => {
                  const isAns = answers[q.id] !== undefined;
                  const isFlg = !!flagged[q.id];
                  let qStyle = 'bg-[#f7f7f7] border-[#e5e5e5] text-[#777777]';
                  if (isAns) qStyle = 'bg-[#d7ffb8] border-[#58cc02] text-[#58a700] font-black';
                  if (isFlg) qStyle = 'bg-[#fff5d6] border-[#ffc800] text-[#b88600] font-black';

                  return (
                    <button
                      key={q.id}
                      onClick={() => {
                        stopAudio();
                        setCurrentIndex(idx);
                        setShowReviewModal(false);
                      }}
                      className={`h-9 rounded-xl border-2 text-xs font-black flex items-center justify-center relative cursor-pointer active:scale-95 transition-transform touch-manipulation ${qStyle}`}
                    >
                      <span>{idx + 1}</span>
                      {isFlg && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#ffc800] rounded-full ring-2 ring-white" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between gap-2 pt-3 border-t-2 border-[#e5e5e5]">
              <button
                onClick={() => setShowReviewModal(false)}
                className="duo-btn duo-btn-outline h-10 px-3.5 text-xs font-bold whitespace-nowrap touch-manipulation"
              >
                <span>Back</span>
              </button>

              <button
                onClick={() => {
                  setShowReviewModal(false);
                  if (isDulscoExam && testData.writingTopics?.length) {
                    setIsWritingSection(true);
                  } else {
                    setIsSpeakingSection(true);
                  }
                }}
                className="duo-btn duo-btn-green h-10 px-4 text-xs sm:text-sm font-black flex items-center gap-1.5 whitespace-nowrap touch-manipulation"
              >
                <span>{isDulscoExam ? 'Continue' : 'Proceed to Voice'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
