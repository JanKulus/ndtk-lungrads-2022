import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Mic, MicOff, Plus, Send } from 'lucide-react';
import { parsePolishVoiceNoduleCommand } from '../engine/voiceCommandParser';
import { LungNodule } from '../types/ndtk';

interface VoiceDictationBarProps {
  isFollowup: boolean;
  activeStep: number;
  onAddParsedNodule: (nodule: LungNodule) => void;
  onAppendNoteToCurrentStep: (text: string) => void;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function VoiceDictationBar({
  isFollowup,
  activeStep,
  onAddParsedNodule,
  onAppendNoteToCurrentStep,
}: VoiceDictationBarProps) {
  const [inputText, setInputText] = useState('');
  const [mode, setMode] = useState<'nodule' | 'note'>('nodule');
  const [isListening, setIsListening] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const speechSupported = useMemo(() => getSpeechRecognitionCtor() !== null, []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop errors
      }
    };
  }, []);

  const parsedPreview = useMemo(() => {
    if (mode !== 'nodule' || !inputText.trim()) return null;
    return parsePolishVoiceNoduleCommand(inputText, isFollowup);
  }, [mode, inputText, isFollowup]);

  const toggleListening = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setStatusMsg('Dyktowanie głosowe jest dostępne w Chrome / Edge — wpisz skrót z klawiatury.');
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = 'pl-PL';
      rec.continuous = false;
      rec.interimResults = true;

      rec.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript;
        }
        setInputText(combined.trim());
      };

      rec.onerror = (err) => {
        setIsListening(false);
        if (err.error === 'not-allowed') {
          setStatusMsg('Brak dostępu do mikrofonu — zezwól przeglądarce lub wpisz tekst ręcznie.');
        } else {
          setStatusMsg('Przerwano nasłuchiwanie mikrofonu.');
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      setStatusMsg('');
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setStatusMsg('Nie udało się uruchomić mikrofonu w przeglądarce.');
    }
  };

  const handleApply = () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;

    if (mode === 'nodule') {
      const parsed = parsePolishVoiceNoduleCommand(trimmed, isFollowup);
      onAddParsedNodule(parsed.nodule);
      setStatusMsg(`Dodano guzek: ${parsed.summary}`);
      setInputText('');
      setTimeout(() => setStatusMsg(''), 3000);
    } else {
      onAppendNoteToCurrentStep(trimmed);
      setStatusMsg('Dopisano notatkę do bieżącej sekcji.');
      setInputText('');
      setTimeout(() => setStatusMsg(''), 2500);
    }
  };

  const noteTargetLabel =
    activeStep === 1
      ? 'Uwaga techniczna (Krok 1)'
      : activeStep === 8
      ? 'Uwagi WNIOSKI (Krok 8)'
      : `Notatka bieżącej sekcji (Krok ${activeStep})`;

  return (
    <div className="px-4 py-2.5 glass-subcard rounded-2xl space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <Keyboard className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            Szybkie dyktowanie / wpis skrótowy (100% darmowe, bez AI)
          </span>
        </div>

        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => setMode('nodule')}
            className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'nodule'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Dodaj guzek
          </button>
          <button
            type="button"
            onClick={() => setMode('note')}
            className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'note'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Dyktuj do sekcji
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleListening}
          disabled={!speechSupported}
          title={
            speechSupported
              ? isListening
                ? 'Zatrzymaj dyktowanie głosowe'
                : 'Dyktuj po polsku (wbudowane Web Speech API przeglądarki, bez AI)'
              : 'Twoja przeglądarka nie obsługuje Web Speech API — użyj wpisu klawiaturą'
          }
          className={`px-2.5 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all shrink-0 whitespace-nowrap disabled:opacity-40 disabled:pointer-events-none ${
            isListening
              ? 'bg-rose-500 text-white shadow-sm'
              : 'glass-btn text-sky-700 dark:text-sky-300'
          }`}
        >
          {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          <span>{isListening ? 'Słucham…' : 'Mikrofon PL'}</span>
        </button>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleApply();
            }
          }}
          placeholder={
            mode === 'nodule'
              ? 'np. lity PS6 7,4 na 6,2 objętość 145 seria 3 obraz 142 spikularne'
              : `Podyktuj lub wpisz treść -> ${noteTargetLabel}`
          }
          className="flex-1 min-w-0 px-3 py-1.5 text-xs rounded-xl glass-input"
        />

        <button
          type="button"
          onClick={handleApply}
          disabled={!inputText.trim()}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold glass-primary-btn disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1 shrink-0 whitespace-nowrap"
        >
          {mode === 'nodule' ? <Plus className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
          <span>{mode === 'nodule' ? 'Dodaj' : 'Wstaw'}</span>
        </button>
      </div>

      {parsedPreview && (
        <div className="text-[11px] font-mono tabular-nums text-sky-700 dark:text-sky-300">
          Podgląd: {parsedPreview.summary}
        </div>
      )}

      {statusMsg && (
        <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
          {statusMsg}
        </div>
      )}
    </div>
  );
}
