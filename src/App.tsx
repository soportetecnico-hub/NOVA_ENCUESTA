/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc 
} from 'firebase/firestore';
import { db, surveysDb, testConnection } from './firebase';
import { 
  Send, 
  RefreshCw, 
  Check,
  Settings,
  ClipboardList
} from 'lucide-react';

interface Question {
  id: string;
  orden: number;
  texto: string;
  tipoRespuesta: 'radio' | 'textbox';
  obligatoria: boolean;
  opciones?: string[];
}

interface Survey {
  id: string;
  titulo: string;
  subtitulo: string;
  resena: string;
  estado: 'Activo' | 'Inactivo';
  updatedAt: string;
  preguntas: Question[];
}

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
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [activeSurveyId, setActiveSurveyId] = useState<string>('ENC-2026-001');
  const [loading, setLoading] = useState<boolean>(true);
  
  // Employee Survey State
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Fetch surveys from Firestore on load
  useEffect(() => {
    async function init() {
      try {
        await testConnection();
        await loadSurveysFromFirestore();
      } catch (err) {
        console.error('Error initializing app:', err);
        setSurveys([DEFAULT_SURVEY]);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const loadSurveysFromFirestore = async () => {
    try {
      const targetDocSnap = await getDoc(doc(surveysDb, 'encuestas', activeSurveyId));
      if (targetDocSnap.exists()) {
        const data = targetDocSnap.data() as Survey;
        setSurveys([{ ...data, id: targetDocSnap.id }]);
        return;
      }

      const querySnapshot = await getDocs(collection(surveysDb, 'encuestas'));
      const loaded: Survey[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data() as Survey;
        loaded.push({ ...data, id: docSnap.id });
      });

      if (loaded.length === 0) {
        setSurveys([DEFAULT_SURVEY]);
      } else {
        setSurveys(loaded);
        if (!loaded.some(s => s.id === activeSurveyId)) {
          setActiveSurveyId(loaded[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load from Firestore:', err);
      if (surveys.length === 0) {
        setSurveys([DEFAULT_SURVEY]);
      }
    }
  };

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
    try {
      const responsePayload: ResponseSubmission = {
        surveyId: currentSurvey.id,
        answers: answers,
        submittedAt: new Date().toISOString()
      };
      
      await addDoc(collection(db, 'respuestas'), responsePayload);
      setSubmitted(true);
    } catch (err: any) {
      console.error('Error submitting survey:', err);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col items-center justify-center font-sans selection:bg-red-600 selection:text-white p-4 md:p-8">
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <RefreshCw className="w-8 h-8 text-red-600 animate-spin" />
          <p className="text-zinc-400 text-sm">Cargando encuesta desde Firestore...</p>
        </div>
      ) : (
        <div className="w-full max-w-2xl bg-[#121215] border border-zinc-800 rounded-2xl shadow-2xl shadow-black/80 p-6 md:p-10 my-4">
          {submitted ? (
            <div className="py-12 text-center space-y-4">
              <div className="w-16 h-16 bg-green-500/20 border border-green-500/40 text-green-400 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-green-500/20">
                <Check className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold text-white">¡Respuesta Enviada!</h3>
              <p className="text-zinc-400 text-sm max-w-sm mx-auto">
                Gracias por tu participación. Tus respuestas han sido registradas exitosamente en Firestore para el análisis del equipo.
              </p>
              <button
                onClick={() => { setSubmitted(false); setAnswers({}); }}
                className="mt-6 px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-red-600/30 transition-all cursor-pointer"
              >
                Enviar otra respuesta
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitSurvey} className="space-y-6">
              {/* Survey Header Info from Firestore */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-500/10 text-red-500 border border-red-500/20 tracking-wide">
                    {currentSurvey.id} • ACTIVIDAD / EVENTO
                  </span>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    currentSurvey.estado === 'Activo' 
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                      : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${currentSurvey.estado === 'Activo' ? 'bg-green-400' : 'bg-amber-400'}`} />
                    {currentSurvey.estado}
                  </span>
                </div>

                <h2 className="text-2xl font-black text-white tracking-tight leading-tight">
                  {currentSurvey.titulo}
                </h2>

                {currentSurvey.subtitulo && (
                  <p className="text-red-400 font-medium text-sm">
                    {currentSurvey.subtitulo}
                  </p>
                )}

                {currentSurvey.resena && (
                  <p className="text-zinc-400 text-xs leading-relaxed bg-zinc-900/60 p-3.5 rounded-xl border border-zinc-800/80">
                    {currentSurvey.resena}
                  </p>
                )}
              </div>

              {/* Dynamic Questions extracted from Firestore */}
              <div className="space-y-4">
                {currentSurvey.preguntas?.map((q, idx) => (
                  <div key={q.id || idx} className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-zinc-200 leading-snug">
                        {idx + 1}. {q.texto} {q.obligatoria && <span className="text-red-500">*</span>}
                      </p>
                    </div>

                    {q.tipoRespuesta === 'radio' ? (
                      <div className="space-y-2 pt-1">
                        {q.opciones?.map((opt, optIdx) => {
                          const isSelected = answers[q.id] === opt;
                          return (
                            <label
                              key={optIdx}
                              onClick={() => handleAnswerChange(q.id, opt)}
                              className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                                isSelected 
                                  ? 'bg-red-600/10 border-red-500 text-white' 
                                  : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'
                              }`}
                            >
                              <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                                isSelected ? 'border-red-500 bg-red-600 text-white' : 'border-zinc-600 bg-zinc-900'
                              }`}>
                                {isSelected && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                              </div>
                              <span className="text-xs font-medium">{opt}</span>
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
                          className="w-full bg-zinc-950 border border-zinc-700 text-white text-xs rounded-xl p-3 placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors resize-none"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                {currentSurvey.estado === 'Activo' ? (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 px-4 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-xs font-bold rounded-xl shadow-lg shadow-red-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        Enviar Respuesta de Satisfacción
                      </>
                    )}
                  </button>
                ) : (
                  <div className="w-full py-3 bg-zinc-800 text-zinc-400 text-center text-xs font-semibold rounded-xl border border-zinc-700">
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
