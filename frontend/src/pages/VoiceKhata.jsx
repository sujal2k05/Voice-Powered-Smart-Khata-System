import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { voiceService } from '../services/voiceService';
import { productService } from '../services/productService';
import { ReceiptModal } from '../components/ReceiptModal';
import { transactionService } from '../services/transactionService';
import { 
  Mic, 
  MicOff, 
  Send, 
  Edit2, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  RefreshCw, 
  Plus, 
  Sparkles,
  Radio,
  Zap,
  Square,
  Volume2
} from 'lucide-react';

export const VoiceKhata = () => {
  const { lang, t, getSpeechLangCode, speak } = useLanguage();

  // Assistant Lifecycle: 'STANDBY' (Waiting for 'Hey Assistant') | 'RECORDING' (Active list recording) | 'PREVIEW' (Mic closed, bill shown)
  const [assistantMode, setAssistantMode] = useState('STANDBY');
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isEditingTranscript, setIsEditingTranscript] = useState(false);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [confirmedTransaction, setConfirmedTransaction] = useState(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [currentReceipt, setCurrentReceipt] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');

  // Quick Add Product state
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [missingProductName, setMissingProductName] = useState('');
  const [newProductCategory, setNewProductCategory] = useState('Grocery');
  const [newProductPrice, setNewProductPrice] = useState('');
  const [newProductUnit, setNewProductUnit] = useState('KG');

  const recognitionRef = useRef(null);
  const assistantModeRef = useRef('STANDBY');
  const isListeningRef = useRef(false);
  const isProcessingRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const accumulatedTranscriptRef = useRef('');
  const transcriptRef = useRef('');

  assistantModeRef.current = assistantMode;
  transcriptRef.current = transcript;

  // Safe Start Microphone
  const startListeningSafe = () => {
    if (!recognitionRef.current || isProcessingRef.current || isSpeakingRef.current) return;
    try {
      if (!isListeningRef.current) {
        recognitionRef.current.lang = getSpeechLangCode();
        recognitionRef.current.start();
        isListeningRef.current = true;
        setIsListening(true);
      }
    } catch (e) {
      // recognition already active or transitioning
    }
  };

  // Safe Stop and Close Microphone
  const stopListeningSafe = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    isListeningRef.current = false;
    setIsListening(false);
  };

  // Initialize Speech Recognition Engine
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = getSpeechLangCode();

      recognition.onstart = () => {
        isListeningRef.current = true;
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        if (isSpeakingRef.current || isProcessingRef.current) return;

        let currentSessionText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentSessionText += event.results[i][0].transcript + ' ';
        }
        const speechChunk = currentSessionText.trim();
        if (!speechChunk) return;

        const wakeRegex = /(?:\b|_)(hey assistant|assistant|hey boli|boli|हे असिस्टेंट|असिस्टेंट|सुनो|सुनो बोली|hello assistant|hello boli)(?:\b|_)/i;
        const overRegex = /(?:\b|_)(over|done|finished|that's all|stop|complete|bas ho gaya|bas itna hi|bas|ho gaya|khatam|ओवर|बस हो गया|बस इतना ही|बस|हो गया|खत्म|झाले|संपले)(?:\b|_|$)/i;

        // ========================================================
        // 1. STANDBY MODE: Waiting for "Hey Assistant" to wake up
        // ========================================================
        if (assistantModeRef.current === 'STANDBY') {
          if (wakeRegex.test(speechChunk)) {
            // Wake word detected! Extract any speech said right after the wake word
            let afterWake = speechChunk.replace(/^(.*?)(?:hey assistant|assistant|hey boli|boli|हे असिस्टेंट|असिस्टेंट|सुनो|सुनो बोली|hello assistant|hello boli)\s*/i, '').trim();

            // If user said both wake word AND "over" in the very same sentence
            if (overRegex.test(afterWake)) {
              const cleaned = afterWake.replace(overRegex, '').trim();
              stopListeningSafe();
              setAssistantMode('PREVIEW');
              assistantModeRef.current = 'PREVIEW';
              accumulatedTranscriptRef.current = '';
              transcriptRef.current = '';
              if (cleaned.length > 2) {
                handleProcessCommand(cleaned);
              }
              return;
            }

            // Transition to active RECORDING mode — Mic is ON!
            setAssistantMode('RECORDING');
            assistantModeRef.current = 'RECORDING';
            accumulatedTranscriptRef.current = afterWake;
            setTranscript(afterWake);
            transcriptRef.current = afterWake;
            setResponse(null);
            setConfirmedTransaction(null);
            setStatusMessage(t('statusRecordingPill'));

            if (!afterWake) {
              speakWithMicPause(t('wakePrompt'));
            }
            return;
          }
        }

        // ========================================================
        // 2. RECORDING MODE: Mic is ON, recording all products!
        //    DO NOT STOP ON SILENCE! Stays ON until user says "OVER"
        // ========================================================
        if (assistantModeRef.current === 'RECORDING') {
          const fullText = (accumulatedTranscriptRef.current ? accumulatedTranscriptRef.current + ' ' + speechChunk : speechChunk).trim();
          setTranscript(fullText);
          transcriptRef.current = fullText;

          // Check if owner said "OVER"
          if (overRegex.test(fullText)) {
            // "OVER" DETECTED! STOP AND CLOSE THE MIC IMMEDIATELY!
            const cleaned = fullText.replace(overRegex, '').trim();
            stopListeningSafe();
            setAssistantMode('PREVIEW');
            assistantModeRef.current = 'PREVIEW';
            accumulatedTranscriptRef.current = '';
            transcriptRef.current = '';

            if (cleaned.length > 2) {
              setStatusMessage(t('overDetectedMsg'));
              handleProcessCommand(cleaned);
            } else {
              setStatusMessage(t('micClosedTitle'));
            }
            return;
          }
        }
      };

      recognition.onerror = (event) => {
        console.warn('Speech recognition status:', event.error);
        if (event.error === 'not-allowed') {
          isListeningRef.current = false;
          setIsListening(false);
          setStatusMessage("Microphone permission denied. Please allow mic in browser settings.");
        }
      };

      recognition.onend = () => {
        isListeningRef.current = false;
        setIsListening(false);

        // If in RECORDING mode: Browser timed out on silence, but owner has NOT said "OVER" yet!
        // Silently keep recording without losing any previously spoken text!
        if (assistantModeRef.current === 'RECORDING' && !isProcessingRef.current && !isSpeakingRef.current) {
          accumulatedTranscriptRef.current = transcriptRef.current;
          setTimeout(() => {
            startListeningSafe();
          }, 250);
        }
        // If in STANDBY mode: Keep listening passively for "Hey Assistant"!
        else if (assistantModeRef.current === 'STANDBY' && !isProcessingRef.current && !isSpeakingRef.current) {
          setTimeout(() => {
            startListeningSafe();
          }, 400);
        }
        // If in PREVIEW mode: Mic was stopped by "OVER". IT STAYS CLOSED!
      };

      recognitionRef.current = recognition;

      // Start listening in Standby mode
      startListeningSafe();
    }

    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
    };
  }, [lang]);

  // Handle clicking the Mic action button manually
  const handleMicButtonClick = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition is not supported in this browser. Please type directly into the box.");
      return;
    }

    if (assistantMode === 'RECORDING') {
      // If currently recording, clicking the button triggers manual "OVER" / Stop!
      triggerManualOver();
    } else {
      // If in Standby or Preview, clicking the button starts recording directly!
      accumulatedTranscriptRef.current = '';
      transcriptRef.current = '';
      setTranscript('');
      setResponse(null);
      setConfirmedTransaction(null);
      setAssistantMode('RECORDING');
      assistantModeRef.current = 'RECORDING';
      startListeningSafe();
      setStatusMessage(t('statusRecordingPill'));
    }
  };

  // Manual Trigger "OVER" (Closes mic and calculates bill)
  const triggerManualOver = () => {
    const textToProcess = transcript.trim();
    stopListeningSafe();
    setAssistantMode('PREVIEW');
    assistantModeRef.current = 'PREVIEW';
    accumulatedTranscriptRef.current = '';
    transcriptRef.current = '';

    if (textToProcess) {
      const overRegex = /(?:\b|_)(over|done|finished|that's all|stop|complete|bas ho gaya|bas itna hi|bas|ho gaya|khatam|ओवर|बस हो गया|बस इतना ही|बस|हो गया|खत्म|झाले|संपले)(?:\b|_|$)/i;
      const cleaned = textToProcess.replace(overRegex, '').trim();
      handleProcessCommand(cleaned || textToProcess);
    } else {
      setStatusMessage(t('micClosedTitle'));
    }
  };

  const speakWithMicPause = (text, onComplete) => {
    isSpeakingRef.current = true;
    try {
      if (recognitionRef.current && isListeningRef.current) {
        recognitionRef.current.stop();
        isListeningRef.current = false;
        setIsListening(false);
      }
    } catch (e) {}

    speak(text, () => {
      isSpeakingRef.current = false;
      if (onComplete) onComplete();
      // Resume listening in current mode
      if (assistantModeRef.current === 'RECORDING' || assistantModeRef.current === 'STANDBY') {
        setTimeout(() => {
          startListeningSafe();
        }, 350);
      }
    });
  };

  const handleProcessCommand = async (textToProcess = transcript) => {
    const text = textToProcess.trim();
    if (!text || isProcessingRef.current) return;

    isProcessingRef.current = true;
    setLoading(true);
    setStatusMessage(t('processing'));

    try {
      const res = await voiceService.processCommand(text, lang);
      setResponse(res);

      if (res.actionStatus === 'PRODUCT_NOT_FOUND' && res.unrecognizedItems?.length > 0) {
        setMissingProductName(res.unrecognizedItems[0]);
      }

      setStatusMessage(res.displayMessage || "Bill Preview Ready");

      if (res.spokenFeedback) {
        speakWithMicPause(res.spokenFeedback);
      }
    } catch (err) {
      console.error(err);
      setStatusMessage(err.message || "Failed to process command");
    } finally {
      setLoading(false);
      isProcessingRef.current = false;
    }
  };

  const handleConfirmAction = async (targetDraftId = response?.transactionPreview?.draftId) => {
    if (!targetDraftId) return;

    setLoading(true);
    setStatusMessage(lang === 'hi' ? "खाते में दर्ज किया जा रहा है..." : lang === 'mr' ? "खात्यावर नोंदवले जात आहे..." : "Saving transaction to ledger...");
    try {
      const result = await voiceService.confirmAction(targetDraftId);
      setConfirmedTransaction(result);
      setResponse(null);
      setTranscript('');
      accumulatedTranscriptRef.current = '';
      transcriptRef.current = '';

      const successMsg = lang === 'hi' 
        ? `खाता अपडेट हो गया! ${result.customerName} का नया बकाया ₹${result.balanceAfter} है।`
        : lang === 'mr'
        ? `खाते नोंदवले गेले! ${result.customerName} ची नवीन बाकी ₹${result.balanceAfter} आहे.`
        : `Transaction saved! ${result.customerName}'s new balance is ₹${result.balanceAfter}.`;

      setStatusMessage(lang === 'hi' ? "✅ खाता अपडेट हो गया!" : lang === 'mr' ? "✅ खाते नोंदवले गेले!" : "✅ Khata updated successfully!");
      speakWithMicPause(successMsg);

      // Return to Standby mode ready for next "Hey Assistant"
      setAssistantMode('STANDBY');
      assistantModeRef.current = 'STANDBY';
      setTimeout(() => {
        startListeningSafe();
      }, 800);
    } catch (err) {
      alert(err.message || "Confirmation failed");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAction = async () => {
    if (response?.transactionPreview?.draftId) {
      try {
        await voiceService.cancelAction(response.transactionPreview.draftId);
      } catch (e) {}
    }
    setResponse(null);
    setTranscript('');
    accumulatedTranscriptRef.current = '';
    transcriptRef.current = '';
    setStatusMessage(t('cancelDraft'));
    
    // Return to Standby mode
    setAssistantMode('STANDBY');
    assistantModeRef.current = 'STANDBY';
    startListeningSafe();
  };

  const handleStartNextBill = () => {
    setConfirmedTransaction(null);
    setResponse(null);
    setTranscript('');
    accumulatedTranscriptRef.current = '';
    transcriptRef.current = '';
    setAssistantMode('STANDBY');
    assistantModeRef.current = 'STANDBY';
    startListeningSafe();
    setStatusMessage(t('statusStandbyPill'));
  };

  const handleViewReceipt = async (transactionId) => {
    try {
      const receiptData = await transactionService.getReceipt(transactionId);
      setCurrentReceipt(receiptData);
      setReceiptModalOpen(true);
    } catch (e) {
      alert("Failed to load receipt");
    }
  };

  const handleQuickAddProduct = async (e) => {
    e.preventDefault();
    if (!missingProductName || !newProductPrice) return;

    try {
      await productService.create({
        name: missingProductName,
        category: newProductCategory,
        price: parseFloat(newProductPrice),
        unit: newProductUnit,
        aliases: [missingProductName.toLowerCase()]
      });

      setShowAddProductModal(false);
      setMissingProductName('');
      setNewProductPrice('');
      handleProcessCommand(transcript);
    } catch (err) {
      alert(err.message || "Failed to add product");
    }
  };

  const sampleCommands = [
    { text: t('sample1') },
    { text: t('sample2') },
    { text: t('sample3') },
    { text: t('sample4') }
  ];

  return (
    <div className="container" style={{ padding: '24px 16px', maxWidth: '820px' }}>
      {/* Header Banner */}
      <div style={{ textAlign: 'center', marginBottom: '18px' }}>
        <h1 style={{ fontSize: '1.8rem', color: 'var(--color-primary-dark)', marginBottom: '6px' }}>
          {t('voiceTitle')}
        </h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
          {t('voiceSubtitle')}
        </p>

        {/* State Badge Pill */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: assistantMode === 'RECORDING' ? '#FFEBE8' : assistantMode === 'STANDBY' ? '#FFF8E6' : '#E8F5E9',
          border: `1px solid ${assistantMode === 'RECORDING' ? 'var(--color-danger)' : assistantMode === 'STANDBY' ? 'var(--color-warning)' : 'var(--color-success)'}`,
          padding: '6px 16px',
          borderRadius: 'var(--radius-full)',
          marginTop: '10px'
        }}>
          <Radio size={16} className={assistantMode === 'RECORDING' ? 'pulse' : ''} color={assistantMode === 'RECORDING' ? 'var(--color-danger)' : assistantMode === 'STANDBY' ? '#B8860B' : 'var(--color-success)'} />
          <span style={{ fontSize: '0.86rem', fontWeight: 700, color: assistantMode === 'RECORDING' ? 'var(--color-danger)' : assistantMode === 'STANDBY' ? '#8A6D1C' : 'var(--color-success)' }}>
            {assistantMode === 'RECORDING' 
              ? t('statusRecordingPill')
              : assistantMode === 'STANDBY' 
              ? t('statusStandbyPill') 
              : t('statusPreviewPill')}
          </span>
        </div>
      </div>

      {/* Main Microphone Interaction Card */}
      <div className="card" style={{
        textAlign: 'center',
        padding: '36px 20px',
        marginBottom: '24px',
        backgroundColor: '#FFFFFF',
        position: 'relative',
        borderRadius: 'var(--radius-lg)',
        boxShadow: assistantMode === 'RECORDING' ? '0 0 24px rgba(230, 81, 0, 0.25)' : 'var(--shadow-sm)'
      }}>
        {/* Animated Microphone Action */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '20px' }}>
          <button
            onClick={handleMicButtonClick}
            className={`btn ${assistantMode === 'RECORDING' ? 'mic-recording-pulse' : ''}`}
            style={{
              width: '96px',
              height: '96px',
              borderRadius: '50%',
              backgroundColor: assistantMode === 'RECORDING' ? 'var(--color-danger)' : 'var(--color-primary)',
              color: '#FFFFFF',
              border: 'none',
              boxShadow: assistantMode === 'RECORDING' 
                ? '0 0 32px rgba(184, 76, 70, 0.5)' 
                : '0 8px 24px rgba(36, 89, 75, 0.28)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
            title={assistantMode === 'RECORDING' ? "Click to trigger OVER (Stop Mic)" : "Click to Start"}
          >
            {assistantMode === 'RECORDING' ? <Square size={40} fill="#FFFFFF" /> : <Mic size={44} />}
          </button>

          <div style={{ marginTop: '16px', fontWeight: 800, fontSize: '1.2rem', color: assistantMode === 'RECORDING' ? 'var(--color-danger)' : 'var(--color-primary)' }}>
            {assistantMode === 'RECORDING' ? (
              <span>{t('micRecordingTitle')}</span>
            ) : assistantMode === 'STANDBY' ? (
              <span>{t('micStandbyTitle')}</span>
            ) : (
              <span>{t('micClosedTitle')}</span>
            )}
          </div>

          <div style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', marginTop: '4px', maxWidth: '520px' }}>
            {assistantMode === 'RECORDING' 
              ? t('micRecordingSubtitle')
              : assistantMode === 'STANDBY'
              ? t('micStandbySubtitle')
              : t('micClosedSubtitle')}
          </div>
        </div>

        {/* Live Transcript Box */}
        <div style={{
          backgroundColor: 'var(--color-bg)',
          borderRadius: 'var(--radius-md)',
          padding: '16px',
          border: '1px solid var(--color-border)',
          textAlign: 'left',
          marginBottom: '16px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>
              {assistantMode === 'RECORDING' ? t('liveListLabel') : t('transcriptLabel')}
            </span>
            <button
              onClick={() => setIsEditingTranscript(!isEditingTranscript)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '0.78rem',
                color: 'var(--color-primary)',
                fontWeight: 600
              }}
            >
              <Edit2 size={14} />
              <span>{isEditingTranscript ? "Done" : "Edit"}</span>
            </button>
          </div>

          {isEditingTranscript ? (
            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Type or edit your command here..."
              rows={3}
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-primary)',
                fontSize: '1rem',
                backgroundColor: '#FFFFFF',
                outline: 'none'
              }}
            />
          ) : (
            <div style={{
              fontSize: '1.18rem',
              minHeight: '48px',
              color: transcript ? 'var(--color-text)' : '#888',
              fontStyle: transcript ? 'normal' : 'italic',
              lineHeight: 1.45,
              fontWeight: transcript ? 600 : 400
            }}>
              {transcript || (assistantMode === 'STANDBY' 
                ? t('transcriptStandbyPlaceholder') 
                : t('transcriptRecordingPlaceholder'))}
            </div>
          )}

          {/* Action Row inside transcript card */}
          {assistantMode === 'RECORDING' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', color: 'var(--color-danger)', fontWeight: 700 }}>
                <Radio size={14} className="pulse" color="var(--color-danger)" />
                <span>{t('recordingActivePill')}</span>
              </span>
              <button
                onClick={triggerManualOver}
                disabled={loading}
                className="btn btn-danger"
                style={{
                  padding: '8px 18px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  backgroundColor: 'var(--color-danger)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                title="Tap to finish list and close mic"
              >
                <Square size={14} fill="#FFFFFF" />
                <span>{t('btnOver')}</span>
              </button>
            </div>
          )}
        </div>

        {/* Sample Command Chips */}
        <div style={{ textAlign: 'left' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '8px' }}>
            {t('trySampleCommands')}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {sampleCommands.map((sample, idx) => (
              <button
                key={idx}
                onClick={() => {
                  stopListeningSafe();
                  setAssistantMode('PREVIEW');
                  assistantModeRef.current = 'PREVIEW';
                  setTranscript(sample.text);
                  const overRegex = /(?:\b|_)(over|done|finished|that's all|stop|complete|bas ho gaya|bas itna hi|bas|ho gaya|khatam|ओवर|बस हो गया|बस इतना ही|बस|हो गया|खत्म|झाले|संपले)(?:\b|_|$)/i;
                  handleProcessCommand(sample.text.replace(overRegex, '').trim());
                }}
                style={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-full)',
                  padding: '6px 14px',
                  fontSize: '0.8rem',
                  color: 'var(--color-primary)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--color-primary)'}
                onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
              >
                {sample.text}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* TRANSACTION PREVIEW CARD (Confirmation Safety) */}
      {response && response.transactionPreview && (
        <div className="card" style={{
          backgroundColor: '#FFFFFF',
          border: '2px solid var(--color-primary)',
          borderRadius: 'var(--radius-lg)',
          padding: '24px',
          marginBottom: '24px',
          boxShadow: 'var(--shadow-md)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={22} color="var(--color-accent)" />
              <h2 style={{ fontSize: '1.25rem', margin: 0, color: 'var(--color-primary-dark)' }}>
                {t('billPreviewTitle')} ({t('micClosedTitle')} ✓)
              </h2>
            </div>
            <span className={`badge ${response.transactionPreview.transactionType === 'CREDIT' ? 'badge-credit' : 'badge-payment'}`}>
              {response.transactionPreview.transactionType}
            </span>
          </div>

          {/* Customer Banner */}
          <div style={{
            backgroundColor: 'var(--color-bg)',
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            marginBottom: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Customer:</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 'bold', color: 'var(--color-primary)' }}>
                {response.transactionPreview.customerName}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{t('previousBalance')}:</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 600 }}>
                ₹{response.transactionPreview.previousBalance}
              </div>
            </div>
          </div>

          {/* Line items table for CREDIT */}
          {response.transactionPreview.items && response.transactionPreview.items.length > 0 && (
            <div style={{ overflowX: 'auto', marginBottom: '16px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left', color: 'var(--color-text-muted)' }}>
                    <th style={{ padding: '8px 0' }}>{t('item')}</th>
                    <th style={{ textAlign: 'right' }}>{t('quantity')}</th>
                    <th style={{ textAlign: 'right' }}>{t('rate')}</th>
                    <th style={{ textAlign: 'right' }}>{t('total')}</th>
                  </tr>
                </thead>
                <tbody>
                  {response.transactionPreview.items.map((it, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px dashed var(--color-border)' }}>
                      <td style={{ padding: '10px 0', fontWeight: 600 }}>{it.productName}</td>
                      <td style={{ textAlign: 'right' }}>{it.quantity} {it.unitDisplayName || it.unit}</td>
                      <td style={{ textAlign: 'right' }}>₹{it.unitPrice}</td>
                      <td style={{ textAlign: 'right', fontWeight: 'bold', color: 'var(--color-primary)' }}>₹{it.lineTotal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Warnings if any */}
          {response.transactionPreview.warnings && response.transactionPreview.warnings.length > 0 && (
            <div style={{
              backgroundColor: '#FFF8E7',
              border: '1px solid var(--color-warning)',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 14px',
              marginBottom: '16px',
              fontSize: '0.85rem',
              color: '#8c6418',
              display: 'flex',
              gap: '8px'
            }}>
              <AlertCircle size={18} />
              <div>{response.transactionPreview.warnings.join(', ')}</div>
            </div>
          )}

          {/* Totals Calculation Summary */}
          <div style={{
            borderTop: '2px solid var(--color-border)',
            paddingTop: '14px',
            marginBottom: '20px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '8px' }}>
              <span>{t('grandTotal')}:</span>
              <span style={{ color: 'var(--color-accent)' }}>₹{response.transactionPreview.transactionAmount}</span>
            </div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '1.15rem',
              fontWeight: 'bold',
              color: 'var(--color-primary-dark)',
              backgroundColor: 'var(--color-primary-light)',
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)'
            }}>
              <span>{t('newBalance')}:</span>
              <span>₹{response.transactionPreview.newBalance}</span>
            </div>
          </div>

          {/* Confirmation Actions */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            flexWrap: 'wrap', 
            gap: '12px',
            backgroundColor: 'var(--color-bg)',
            padding: '14px 18px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--color-border)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <CheckCircle2 size={24} color="var(--color-primary)" />
              <div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-primary-dark)' }}>
                  {t('confirmTitle')}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                  {t('confirmSubtitle')}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={handleCancelAction}
                disabled={loading}
                className="btn btn-secondary"
                style={{ padding: '10px 18px', fontSize: '0.9rem' }}
              >
                <XCircle size={17} />
                <span>{t('cancelDraft')}</span>
              </button>
              <button
                onClick={() => handleConfirmAction()}
                disabled={loading}
                className="btn btn-primary"
                style={{
                  padding: '10px 24px',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  backgroundColor: 'var(--color-primary)'
                }}
              >
                {loading ? <RefreshCw className="spin" size={17} /> : <CheckCircle2 size={17} />}
                <span>{t('confirmAndUpdate')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ambiguous Customer Selector */}
      {response && response.actionStatus === 'AMBIGUOUS_CUSTOMER' && response.ambiguousCustomers?.length > 0 && (
        <div className="card" style={{
          backgroundColor: '#FFFBF5',
          border: '1px solid var(--color-warning)',
          borderRadius: 'var(--radius-lg)',
          padding: '20px',
          marginBottom: '24px'
        }}>
          <h3 style={{ fontSize: '1.05rem', color: '#97611a', marginBottom: '12px' }}>
            {t('selectCustomerPrompt')}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '10px' }}>
            {response.ambiguousCustomers.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  const updatedTranscript = transcript.replace(new RegExp(c.name.split(' ')[0], 'i'), c.name);
                  setTranscript(updatedTranscript);
                  handleProcessCommand(updatedTranscript);
                }}
                className="btn btn-secondary"
                style={{ textAlign: 'left', display: 'block', padding: '12px' }}
              >
                <div style={{ fontWeight: 'bold' }}>{c.name}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>Mob: {c.mobile || "N/A"}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-primary)' }}>Balance: ₹{c.balance}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Unrecognized Product Prompt */}
      {response && response.actionStatus === 'PRODUCT_NOT_FOUND' && missingProductName && (
        <div className="card" style={{
          backgroundColor: '#FFF8F6',
          border: '1px solid var(--color-accent)',
          borderRadius: 'var(--radius-lg)',
          padding: '20px',
          marginBottom: '24px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <AlertCircle size={20} color="var(--color-accent)" />
            <h3 style={{ fontSize: '1.05rem', color: 'var(--color-accent)', margin: 0 }}>
              {t('addProductPrompt')} "{missingProductName}"
            </h3>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', marginBottom: '14px' }}>
            This item is not yet in your shop catalog. Quickly enter its price and unit to proceed with billing:
          </p>
          <form onSubmit={handleQuickAddProduct} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <input
              type="text"
              value={missingProductName}
              onChange={(e) => setMissingProductName(e.target.value)}
              placeholder="Product Name"
              required
              style={{ flex: '1 1 140px', padding: '8px 12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)' }}
            />
            <input
              type="number"
              step="0.01"
              value={newProductPrice}
              onChange={(e) => setNewProductPrice(e.target.value)}
              placeholder="Price (₹)"
              required
              style={{ width: '100px', padding: '8px 12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)' }}
            />
            <select
              value={newProductUnit}
              onChange={(e) => setNewProductUnit(e.target.value)}
              style={{ width: '110px', padding: '8px 12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)' }}
            >
              <option value="KG">kg</option>
              <option value="LITRE">litre</option>
              <option value="PACKET">packet</option>
              <option value="PIECE">piece</option>
              <option value="BOTTLE">bottle</option>
              <option value="BOX">box</option>
            </select>
            <button type="submit" className="btn btn-accent" style={{ padding: '8px 16px' }}>
              <Plus size={16} />
              <span>Add & Recalculate</span>
            </button>
          </form>
        </div>
      )}

      {/* Success Confirmation Card */}
      {confirmedTransaction && (
        <div className="card" style={{
          backgroundColor: 'var(--color-success-light)',
          border: '1px solid #c2e2ce',
          borderRadius: 'var(--radius-lg)',
          padding: '24px',
          marginBottom: '24px',
          textAlign: 'center'
        }}>
          <CheckCircle2 size={44} color="var(--color-success)" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ fontSize: '1.3rem', color: 'var(--color-success)', marginBottom: '8px' }}>
            {t('khataUpdatedSuccess')}
          </h2>
          <p style={{ fontSize: '1rem', color: 'var(--color-text)', marginBottom: '16px' }}>
            Recorded <b>{confirmedTransaction.transactionType}</b> of <b>₹{confirmedTransaction.totalAmount}</b> for <b>{confirmedTransaction.customerName}</b>.
            <br />
            New Outstanding Balance: <b style={{ color: 'var(--color-primary)', fontSize: '1.15rem' }}>₹{confirmedTransaction.balanceAfter}</b>
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button
              onClick={() => handleViewReceipt(confirmedTransaction.id)}
              className="btn btn-primary"
              style={{ padding: '10px 20px' }}
            >
              {t('receipt')}
            </button>
            <button
              onClick={handleStartNextBill}
              className="btn btn-secondary"
              style={{ padding: '10px 20px' }}
            >
              {t('nextBill')}
            </button>
          </div>
        </div>
      )}

      {/* Digital Receipt Modal */}
      {receiptModalOpen && currentReceipt && (
        <ReceiptModal
          receipt={currentReceipt}
          onClose={() => setReceiptModalOpen(false)}
        />
      )}
    </div>
  );
};