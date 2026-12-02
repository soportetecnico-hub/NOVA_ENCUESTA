/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Send,
  RefreshCw,
  Check,
} from 'lucide-react';
import {
  Survey,
  fetchSurveyFast,
  getCachedSurvey,
  setCachedSurvey,
} from './surveyApi';

interface ResponseSubmission {
  id?: string;
  surveyId: string;
  answers: Record<string, string>;
  submittedAt: string;
}

const DEFAULT_SURVEY: Survey = {
  id: 'ENC-2026-001',
  titulo: 'Actividad de Integración NOVA 2026',
  subtitulo: 'Queremos conocer tu experiencia:',
  resena: 'Gracias por participar en la Actividad de Integración NOVA 2026, esperemos que te hayas divertido tanto como nosotros y que este espacio haya fortalecido nuestros lazos como equipo.',
  estado: 'Activo',
  updatedAt: new Date().toISOString(),
  preguntas: [
    {
      id: 'PRG-01',
      orden: 1,
      texto: 'En general, ¿Qué tan satisfecho(a) estás con la Actividad de Integración NOVA 2026?',
      tipoRespuesta: 'radio',
      obligatoria: true,
      opciones: [
        'Muy satisfecho(a).',
        'Satisfecho(a).',
        'Ni satisfecho(a) ni insatisfecho(a).',
        'Muy insatisfecho(a).'
      ]
    },
    {
      id: 'PRG-02',
      orden: 2,
      texto: '¿Qué fue lo que más te gustó del evento y qué mejorarías para la próxima edición?',
      tipoRespuesta: 'textbox',
      obligatoria: false
    },
    {
      id: 'PRG-03',
      orden: 3,
      texto: '¿Recomendarías este tipo de dinámicas trimestrales para el equipo?',
      tipoRespuesta: 'radio',
      obligatoria: true,
      opciones: [
        'Sí, totalmente',
        'Tal vez',
        'No lo creo'
      ]
    }
  ]
};

export default function App() {
  const [activeSurveyId, setActiveSurveyId] = useState<string>('ENC-2026-001');
  const [surveys, setSurveys] = useState<Survey[]>(() => {
    const cached = getCachedSurvey('ENC-2026-001');
    return cached ? [cached] : [];
  });
  const [loading, setLoading] = useState<boolean>(() => !getCachedSurvey('ENC-2026-001'));
  
  // Employee Survey State
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Fetch survey quickly (REST API + localStorage stale-while-revalidate) and preload Firebase SDK
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const freshSurvey = await fetchSurveyFast(activeSurveyId);
        if (cancelled) return;

        if (freshSurvey) {
          setCachedSurvey(freshSurvey);
          setSurveys((prev) => {
            const current = prev[0];
            if (current && JSON.stringify(current) === JSON.stringify(freshSurvey)) {
              return prev;
            }
            return [freshSurvey];
          });
          if (freshSurvey.id !== activeSurveyId) {
            setActiveSurveyId(freshSurvey.id);
          }
        } else {
          setSurveys((prev) => (prev.length === 0 ? [DEFAULT_SURVEY] : prev));
        }
      } catch (err) {
        console.error('Error initializing app:', err);
        if (!cancelled) {
          setSurveys((prev) => (prev.length === 0 ? [DEFAULT_SURVEY] : prev));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    init();
    // Preload Firebase app/analytics/firestore chunk in background without blocking form render
    import('./firebase').catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [activeSurveyId]);

  const currentSurvey = surveys.find(s => s.id === activeSurveyId) || surveys[0] || DEFAULT_SURVEY;

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const handleSubmitSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentSurvey.estado !== 'Activo') {
      alert('Esta encuesta se encuentra inactiva y no acepta respuestas.');
      return;
    }

    // Validate required questions
    for (const q of currentSurvey.preguntas) {
      if (q.obligatoria && !answers[q.id]?.trim()) {
        alert(`La pregunta "${q.texto}" es obligatoria.`);
        return;
      }
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const responsePayload: ResponseSubmission = {
        surveyId: currentSurvey.id,
        answers: answers,
        submittedAt: new Date().toISOString()
      };

      const [{ collection, addDoc }, { surveysDb }] = await Promise.all([
        import('firebase/firestore'),
        import('./firebase'),
      ]);
      await addDoc(collection(surveysDb, 'respuestas'), responsePayload);
      setSubmitted(true);
    } catch (err: unknown) {
      console.error('Error submitting survey:', err);
      setSubmitError('No se pudo guardar tu respuesta en Firestore. Por favor, intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col items-center justify-center font-sans selection:bg-red-600 selection:text-white p-4 md:p-8">
      {loading ? (
        <div className="w-full max-w-2xl bg-[#121215] border border-zinc-800 rounded-2xl shadow-2xl shadow-black/80 p-6 md:p-10 my-4 space-y-6">
          <div className="flex flex-col items-center justify-center pt-4 pb-2 gap-4 text-center">
            <div className="relative w-20 h-20 flex items-center justify-center">
              <span className="absolute inset-0 rounded-full bg-red-600/20 animate-ping" />
              <span className="absolute inset-2 rounded-full border-2 border-red-500/30 border-t-red-500 animate-spin" />
              <svg
                viewBox="0 0 48 48"
                className="w-10 h-10 text-red-500 relative z-10"
                fill="none"
                aria-hidden="true"
              >
                <rect x="10" y="7" width="28" height="34" rx="5" stroke="currentColor" strokeWidth="2.5" className="opacity-85" />
                <path d="M17 17h14M17 24h14M17 31h9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="33" cy="31" r="2.5" fill="currentColor" className="animate-pulse" />
              </svg>
            </div>
            <div className="space-y-1.5">
              <p className="text-white font-semibold text-xl tracking-wide">Preparando tu encuesta...</p>
              <p className="text-zinc-400 text-base">Cargando preguntas, un momento por favor</p>
            </div>
          </div>

          <div className="space-y-4 animate-pulse">
            <div className="h-6 w-2/3 bg-zinc-800/80 rounded-lg" />
            <div className="h-16 w-full bg-zinc-900/80 border border-zinc-800/60 rounded-xl" />
            <div className="bg-zinc-900/50 border border-zinc-800/70 rounded-xl p-4 space-y-3">
              <div className="h-4 w-4/5 bg-zinc-800 rounded" />
              <div className="h-10 w-full bg-zinc-950/70 rounded-xl" />
              <div className="h-10 w-full bg-zinc-950/70 rounded-xl" />
            </div>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-2xl bg-[#121215] border border-zinc-800 rounded-2xl shadow-2xl shadow-black/80 p-6 md:p-10 my-4">
          {submitted ? (
            <div className="py-12 text-center space-y-4">
              <div className="w-16 h-16 bg-green-500/20 border border-green-500/40 text-green-400 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-green-500/20">
                <Check className="w-8 h-8" />
              </div>
              <h3 className="text-3xl md:text-4xl font-bold text-white">¡Respuesta Enviada!</h3>
              <p className="text-zinc-300 text-lg max-w-md mx-auto leading-relaxed">
                Gracias por tu participación. Tus respuestas han sido registradas exitosamente en Firestore para el análisis del equipo.
              </p>
              <button
                onClick={() => { setSubmitted(false); setAnswers({}); }}
                className="mt-6 px-7 py-3.5 bg-red-600 hover:bg-red-500 text-white text-lg font-bold rounded-xl shadow-lg shadow-red-600/30 transition-all cursor-pointer"
              >
                Enviar otra respuesta
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitSurvey} className="space-y-6">
              {/* Survey Header Info from Firestore */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-sm font-bold bg-red-500/10 text-red-500 border border-red-500/20 tracking-wide">
                    {currentSurvey.id} • ACTIVIDAD / EVENTO
                  </span>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold ${
                    currentSurvey.estado === 'Activo' 
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                      : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  }`}>
                    <span className={`w-2 h-2 rounded-full ${currentSurvey.estado === 'Activo' ? 'bg-green-400' : 'bg-amber-400'}`} />
                    {currentSurvey.estado}
                  </span>
                </div>

                <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight leading-tight">
                  {currentSurvey.titulo}
                </h2>

                {currentSurvey.subtitulo && (
                  <p className="text-red-400 font-semibold text-xl md:text-2xl">
                    {currentSurvey.subtitulo}
                  </p>
                )}

                {currentSurvey.resena && (
                  <p className="text-zinc-300 text-lg leading-relaxed bg-zinc-900/60 p-4 rounded-xl border border-zinc-800/80 whitespace-pre-line">
                    {currentSurvey.resena}
                  </p>
                )}
              </div>

              {/* Dynamic Questions extracted from Firestore */}
              <div className="space-y-4">
                {currentSurvey.preguntas?.map((q, idx) => (
                  <div key={q.id || idx} className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-5 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xl font-semibold text-zinc-100 leading-snug">
                        {idx + 1}. {q.texto} {q.obligatoria && <span className="text-red-500">*</span>}
                      </p>
                    </div>

                    {q.tipoRespuesta === 'radio' ? (
                      <div className="space-y-3 pt-1">
                        {q.opciones?.map((opt, optIdx) => {
                          const isSelected = answers[q.id] === opt;
                          return (
                            <label
                              key={optIdx}
                              onClick={() => handleAnswerChange(q.id, opt)}
                              className={`flex items-center gap-3.5 p-4 rounded-xl border cursor-pointer transition-all ${
                                isSelected 
                                  ? 'bg-red-600/10 border-red-500 text-white' 
                                  : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-200 hover:border-zinc-700'
                              }`}
                            >
                              <div className={`w-5 h-5 shrink-0 rounded-full border flex items-center justify-center transition-all ${
                                isSelected ? 'border-red-500 bg-red-600 text-white' : 'border-zinc-600 bg-zinc-900'
                              }`}>
                                {isSelected && <div className="w-2 h-2 bg-white rounded-full" />}
                              </div>
                              <span className="text-lg font-medium leading-snug">{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="pt-1">
                        <textarea
                          rows={3}
                          placeholder="Escribe tu respuesta o comentario aquí..."
                          value={answers[q.id] || ''}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-700 text-white text-lg rounded-xl p-4 placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors resize-none"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Submit Button */}
              <div className="pt-2 space-y-3">
                {submitError && (
                  <div className="p-4 bg-red-500/10 border border-red-500/30 text-red-400 text-base rounded-xl text-center">
                    {submitError}
                  </div>
                )}
                {currentSurvey.estado === 'Activo' ? (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-4 px-5 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-lg font-bold rounded-xl shadow-lg shadow-red-600/30 flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <RefreshCw className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        Enviar Respuesta de Satisfacción
                      </>
                    )}
                  </button>
                ) : (
                  <div className="w-full py-4 bg-zinc-800 text-zinc-400 text-center text-lg font-semibold rounded-xl border border-zinc-700">
                    Esta encuesta se encuentra inactiva actualmente.
                  </div>
                )}
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
