
"use client"

import { useState, useEffect, useRef } from 'react';

interface SpeechRecognitionOptions {
  continuous?: boolean;
  interimResults?: boolean;
  lang?: string;
}

let recognition: SpeechRecognition | null = null;
if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
}

export const useSpeechRecognition = () => {
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout>();

  const browserSupportsSpeechRecognition = recognition !== null;

  const startListening = (options: SpeechRecognitionOptions = {}) => {
    if (!browserSupportsSpeechRecognition || listening) return;

    recognition!.continuous = options.continuous || false;
    recognition!.interimResults = options.interimResults || false;
    recognition!.lang = options.lang || 'en-US';

    recognition!.onstart = () => {
      setListening(true);
      setTranscript('');
    };

    recognition!.onresult = (event) => {
      clearTimeout(timeoutRef.current);
      const newTranscript = Array.from(event.results)
        .map(result => result[0])
        .map(result => result.transcript)
        .join('');
      setTranscript(newTranscript);

      // If not continuous, stop after a result
      if (!recognition!.continuous) {
          stopListening();
      } else {
         // Auto-stop after a period of silence
         timeoutRef.current = setTimeout(() => {
            stopListening();
         }, 2500);
      }
    };
    
    recognition!.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        setListening(false);
    }

    recognition!.onend = () => {
      setListening(false);
      clearTimeout(timeoutRef.current);
    };

    recognition!.start();
  };

  const stopListening = () => {
    if (!browserSupportsSpeechRecognition || !listening) return;
    recognition!.stop();
  };

  return {
    transcript,
    listening,
    browserSupportsSpeechRecognition,
    startListening,
    stopListening,
  };
};
