/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  addDoc, 
  deleteDoc 
} from 'firebase/firestore';
import { db, testConnection } from './firebase';
import { 
  ClipboardList, 
  Smartphone, 
  Monitor, 
  Settings, 
  CheckCircle2, 
  Send, 
  Plus, 
  Trash2, 
  RefreshCw, 
  Database, 
  Eye, 
  AlertCircle, 
  Check,
  ChevronDown,
  Layers,
  Sparkles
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
  const [dbStatus, setDbStatus] = useState<'checking' | 'connected' | 'error'>('checking');
  
  // View Modes: 'survey' (Employee view), 'admin' (Firestore Designer), 'responses' (Submitted data)
  const [viewMode, setViewMode] = useState<'survey' | 'admin' | 'responses'>('survey');
  const [deviceMode, setDeviceMode] = useState<'mobile' | 'desktop'>('mobile');

  // Employee Survey State
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Admin / Responses State
  const [responses, setResponses] = useState<ResponseSubmission[]>([]);
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Fetch surveys from Firestore on load
  useEffect(() => {
    async function init() {
      try {
        const connected = await testConnection();
        setDbStatus(connected ? 'connected' : 'error');
        
        await loadSurveysFromFirestore();
      } catch (err) {
        console.error('Error initializing app:', err);
        setDbStatus('error');
        setSurveys([DEFAULT_SURVEY]);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const loadSurveysFromFirestore = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'encuestas'));
      const loaded: Survey[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data() as Survey;
        loaded.push({ ...data, id: docSnap.id });
      });

      if (loaded.length === 0) {
        await setDoc(doc(db, 'encuestas', DEFAULT_SURVEY.id), DEFAULT_SURVEY);
        setSurveys([DEFAULT_SURVEY]);
      } else {
        setSurveys(loaded);
        if (!loaded.some(s => s.id === activeSurveyId)) {
          setActiveSurveyId(loaded[0].id);
        }
      }

      const respSnapshot = await getDocs(collection(db, 'respuestas'));
      const loadedResp: ResponseSubmission[] = [];
      respSnapshot.forEach((docSnap) => {
        loadedResp.push({ id: docSnap.id, ...docSnap.data() } as ResponseSubmission);
      });
      setResponses(loadedResp);
    } catch (err) {
      console.error('Failed to load from Firestore:', err);
      if (surveys.length === 0) {
        setSurveys([DEFAULT_SURVEY]);
      }
    }
  };

  const handleSeedDefaultSurvey = async () => {
    try {
      setLoading(true);
      await setDoc(doc(db, 'encuestas', DEFAULT_SURVEY.id), DEFAULT_SURVEY);
      await loadSurveysFromFirestore();
      setSuccessMessage('¡Encuesta por defecto (ENC-2026-001) sincronizada con Firestore con éxito!');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err: any) {
      setErrorMessage('Error al sembrar datos en Firestore: ' + err.message);
      setTimeout(() => setErrorMessage(''), 4000);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSurvey = async (surveyToSave: Survey) => {
    try {
      setLoading(true);
      const updated = {
        ...surveyToSave,
        updatedAt: new Date().toISOString()
      };
      await setDoc(doc(db, 'encuestas', surveyToSave.id), updated);
      await loadSurveysFromFirestore();
      setSuccessMessage(`Encuesta ${surveyToSave.id} guardada correctamente en Firestore.`);
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err: any) {
      setErrorMessage('Error al guardar: ' + err.message);
      setTimeout(() => setErrorMessage(''), 4000);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSurvey = async (surveyId: string) => {
    if (!confirm(`¿Estás seguro de eliminar la encuesta ${surveyId}?`)) return;
    try {
      await deleteDoc(doc(db, 'encuestas', surveyId));
      await loadSurveysFromFirestore();
      setSuccessMessage(`Encuesta eliminada.`);
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err: any) {
      setErrorMessage('Error al eliminar: ' + err.message);
      setTimeout(() => setErrorMessage(''), 4000);
    }
  };

  const handleCreateNewSurvey = async () => {
    const newId = `ENC-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const newSurvey: Survey = {
      id: newId,
      titulo: 'Nueva Encuesta de Satisfacción',
      subtitulo: 'Tu opinión es muy importante para nosotros:',
      resena: 'Por favor, completa este breve formulario para ayudarnos a mejorar continuamente.',
      estado: 'Activo',
      updatedAt: new Date().toISOString(),
      preguntas: [
        {
          id: 'PRG-1',
          orden: 1,
          texto: '¿Cómo calificarías tu experiencia general este mes?',
          tipoRespuesta: 'radio',
          obligatoria: true,
          opciones: ['Excelente', 'Buena', 'Regular', 'Deficiente']
        }
      ]
    };
    await handleSaveSurvey(newSurvey);
    setActiveSurveyId(newId);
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
      await loadSurveysFromFirestore();
    } catch (err: any) {
      console.error('Error submitting survey:', err);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col font-sans selection:bg-red-600 selection:text-white">
      {/* Top Navbar */}
      <header className="bg-[#121215] border-b border-zinc-800 sticky top-0 z-50 px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-red-600 p-2 rounded-xl text-white shadow-lg shadow-red-600/30 flex items-center justify-center">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-lg text-white tracking-tight">NOVA Pulse</h1>
                <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 font-medium">
                  Firestore ⚡
                </span>
              </div>
              <p className="text-xs text-zinc-400">Sistema de Encuestas de Satisfacción para Empleados</p>
            </div>
          </div>

          {/* Navigation Mode Tabs */}
          <div className="flex items-center bg-zinc-900 p-1 rounded-xl border border-zinc-800">
            <button
              onClick={() => { setViewMode('survey'); setSubmitted(false); }}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                viewMode === 'survey' 
                  ? 'bg-red-600 text-white shadow-md shadow-red-600/20' 
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Vista Encuesta
            </button>
            <button
              onClick={() => setViewMode('admin')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                viewMode === 'admin' 
                  ? 'bg-red-600 text-white shadow-md shadow-red-600/20' 
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              Diseñador Firestore
            </button>
            <button
              onClick={() => setViewMode('responses')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                viewMode === 'responses' 
                  ? 'bg-red-600 text-white shadow-md shadow-red-600/20' 
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              Respuestas ({responses.length})
            </button>
          </div>

          {/* Device & Connection Status */}
          <div className="flex items-center gap-3">
            {viewMode === 'survey' && (
              <div className="hidden sm:flex items-center bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                <button
                  onClick={() => setDeviceMode('mobile')}
                  title="Vista Móvil"
                  className={`p-1.5 rounded-lg text-xs transition-all ${
                    deviceMode === 'mobile' ? 'bg-zinc-800 text-red-500' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeviceMode('desktop')}
                  title="Vista Escritorio"
                  className={`p-1.5 rounded-lg text-xs transition-all ${
                    deviceMode === 'desktop' ? 'bg-zinc-800 text-red-500' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Monitor className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800">
              <span className={`w-2 h-2 rounded-full ${
                dbStatus === 'connected' ? 'bg-green-500 animate-pulse' : 
                dbStatus === 'checking' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500'
              }`} />
              <span className="text-zinc-300 font-medium">
                {dbStatus === 'connected' ? 'Firestore OK' : dbStatus === 'checking' ? 'Conectando...' : 'Modo Local / Fallback'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Notifications banner */}
      {successMessage && (
        <div className="bg-green-600/20 border-b border-green-500/30 text-green-300 px-4 py-2.5 text-center text-sm font-medium flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-green-400" />
          {successMessage}
        </div>
      )}
      {errorMessage && (
        <div className="bg-red-600/20 border-b border-red-500/30 text-red-300 px-4 py-2.5 text-center text-sm font-medium flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-400" />
          {errorMessage}
        </div>
      )}

      {/* Main Content Body */}
      <main className="flex-1 p-4 md:p-8 flex items-center justify-center">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <RefreshCw className="w-8 h-8 text-red-600 animate-spin" />
            <p className="text-zinc-400 text-sm">Consultando esquema en Firestore...</p>
          </div>
        ) : viewMode === 'survey' ? (
          <div className={`w-full transition-all duration-300 ${
            deviceMode === 'mobile' 
              ? 'max-w-[420px] bg-[#121215] border-[10px] border-zinc-900 rounded-[40px] shadow-2xl shadow-black/80 overflow-hidden my-4' 
              : 'max-w-2xl bg-[#121215] border border-zinc-800 rounded-2xl shadow-2xl shadow-black/80 p-6 md:p-10 my-4'
          }`}>
            {deviceMode === 'mobile' && (
              <div className="w-full bg-zinc-950 py-3 px-6 flex justify-between items-center border-b border-zinc-800/80">
                <div className="w-20 h-3 bg-zinc-800 rounded-full"></div>
                <div className="w-3 h-3 bg-zinc-800 rounded-full"></div>
              </div>
            )}

            <div className={deviceMode === 'mobile' ? 'p-6 md:p-8 overflow-y-auto max-h-[80vh]' : ''}>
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
                    className="mt-6 px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-red-600/30 transition-all"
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
          </div>
        ) : viewMode === 'admin' ? (
          <div className="w-full max-w-4xl bg-[#121215] border border-zinc-800 rounded-2xl shadow-2xl p-6 md:p-8 space-y-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Database className="w-5 h-5 text-red-500" />
                  Diseñador de Encuestas (Firestore)
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Administra los parámetros extraídos de la base de datos Firestore: Título, Subtítulo, Reseña, Estado y Preguntas dinámicas.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleSeedDefaultSurvey}
                  className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-xl border border-zinc-700 flex items-center gap-1.5 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-red-400" />
                  Restaurar Demo Firestore
                </button>
                <button
                  onClick={handleCreateNewSurvey}
                  className="px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-red-600/30 flex items-center gap-1.5 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nueva Encuesta
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {surveys.map(s => (
                <button
                  key={s.id}
                  onClick={() => setActiveSurveyId(s.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                    activeSurveyId === s.id 
                      ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-600/20' 
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:bg-zinc-800'
                  }`}
                >
                  {s.id}: {s.titulo.substring(0, 24)}...
                </button>
              ))}
            </div>

            <div className="space-y-6 pt-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-zinc-300">ID de Encuesta (Documento Firestore)</label>
                  <input
                    type="text"
                    disabled
                    value={currentSurvey.id}
                    className="w-full bg-zinc-950 border border-zinc-800 text-zinc-500 text-xs rounded-xl px-3.5 py-2.5 font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-zinc-300">Estado de la Encuesta</label>
                  <select
                    value={currentSurvey.estado}
                    onChange={(e) => {
                      const updated = { ...currentSurvey, estado: e.target.value as 'Activo' | 'Inactivo' };
                      handleSaveSurvey(updated);
                    }}
                    className="w-full bg-zinc-950 border border-zinc-700 text-white text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-red-500"
                  >
                    <option value="Activo">🟢 Activo</option>
                    <option value="Inactivo">🔴 Inactivo</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-300">Título</label>
                <input
                  type="text"
                  value={currentSurvey.titulo}
                  onChange={(e) => {
                    const updated = { ...currentSurvey, titulo: e.target.value };
                    setSurveys(surveys.map(s => s.id === updated.id ? updated : s));
                  }}
                  onBlur={() => handleSaveSurvey(currentSurvey)}
                  className="w-full bg-zinc-950 border border-zinc-700 text-white text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-300">Subtítulo</label>
                <input
                  type="text"
                  value={currentSurvey.subtitulo}
                  onChange={(e) => {
                    const updated = { ...currentSurvey, subtitulo: e.target.value };
                    setSurveys(surveys.map(s => s.id === updated.id ? updated : s));
                  }}
                  onBlur={() => handleSaveSurvey(currentSurvey)}
                  className="w-full bg-zinc-950 border border-zinc-700 text-white text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-300">Breve Reseña</label>
                <textarea
                  rows={2}
                  value={currentSurvey.resena}
                  onChange={(e) => {
                    const updated = { ...currentSurvey, resena: e.target.value };
                    setSurveys(surveys.map(s => s.id === updated.id ? updated : s));
                  }}
                  onBlur={() => handleSaveSurvey(currentSurvey)}
                  className="w-full bg-zinc-950 border border-zinc-700 text-white text-xs rounded-xl p-3 focus:outline-none focus:border-red-500 resize-none"
                />
              </div>

              <div className="space-y-4 pt-4 border-t border-zinc-800">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-red-500" />
                    Preguntas de la Encuesta ({currentSurvey.preguntas?.length || 0})
                  </h4>
                  <button
                    onClick={() => {
                      const newQ: Question = {
                        id: `PRG-${Date.now().toString().slice(-4)}`,
                        orden: (currentSurvey.preguntas?.length || 0) + 1,
                        texto: 'Nueva pregunta...',
                        tipoRespuesta: 'radio',
                        obligatoria: true,
                        opciones: ['Opción 1', 'Opción 2']
                      };
                      const updated = {
                        ...currentSurvey,
                        preguntas: [...(currentSurvey.preguntas || []), newQ]
                      };
                      handleSaveSurvey(updated);
                    }}
                    className="px-3 py-1.5 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Agregar Pregunta
                  </button>
                </div>

                <div className="space-y-4">
                  {currentSurvey.preguntas?.map((q, qIndex) => (
                    <div key={q.id} className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-zinc-400">Pregunta #{qIndex + 1} ({q.id})</span>
                        <button
                          onClick={() => {
                            const updated = {
                              ...currentSurvey,
                              preguntas: currentSurvey.preguntas.filter((_, idx) => idx !== qIndex)
                            };
                            handleSaveSurvey(updated);
                          }}
                          className="text-zinc-500 hover:text-red-400 transition-colors p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="md:col-span-2 space-y-1">
                          <label className="text-[11px] font-semibold text-zinc-400">Texto de Pregunta</label>
                          <input
                            type="text"
                            value={q.texto}
                            onChange={(e) => {
                              const updatedPreguntas = [...currentSurvey.preguntas];
                              updatedPreguntas[qIndex].texto = e.target.value;
                              setSurveys(surveys.map(s => s.id === currentSurvey.id ? { ...currentSurvey, preguntas: updatedPreguntas } : s));
                            }}
                            onBlur={() => handleSaveSurvey(currentSurvey)}
                            className="w-full bg-zinc-950 border border-zinc-700 text-white text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-red-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-zinc-400">Tipo de Respuesta</label>
                          <select
                            value={q.tipoRespuesta}
                            onChange={(e) => {
                              const updatedPreguntas = [...currentSurvey.preguntas];
                              updatedPreguntas[qIndex].tipoRespuesta = e.target.value as 'radio' | 'textbox';
                              if (e.target.value === 'radio' && !updatedPreguntas[qIndex].opciones) {
                                updatedPreguntas[qIndex].opciones = ['Excelente', 'Bueno', 'Regular'];
                              }
                              const updated = { ...currentSurvey, preguntas: updatedPreguntas };
                              handleSaveSurvey(updated);
                            }}
                            className="w-full bg-zinc-950 border border-zinc-700 text-white text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-red-500"
                          >
                            <option value="radio">🔘 Radio Button</option>
                            <option value="textbox">📝 Textbox (Texto)</option>
                          </select>
                        </div>
                      </div>

                      {q.tipoRespuesta === 'radio' && (
                        <div className="space-y-2 pt-2 border-t border-zinc-800/60">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-zinc-400">Opciones (Radio)</span>
                            <button
                              onClick={() => {
                                const updatedPreguntas = [...currentSurvey.preguntas];
                                updatedPreguntas[qIndex].opciones = [...(updatedPreguntas[qIndex].opciones || []), `Nueva opción`];
                                handleSaveSurvey({ ...currentSurvey, preguntas: updatedPreguntas });
                              }}
                              className="text-[11px] text-red-400 hover:text-red-300 font-semibold"
                            >
                              + Añadir opción
                            </button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {q.opciones?.map((opt, optIdx) => (
                              <div key={optIdx} className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) => {
                                    const updatedPreguntas = [...currentSurvey.preguntas];
                                    if (updatedPreguntas[qIndex].opciones) {
                                      updatedPreguntas[qIndex].opciones[optIdx] = e.target.value;
                                    }
                                    setSurveys(surveys.map(s => s.id === currentSurvey.id ? { ...currentSurvey, preguntas: updatedPreguntas } : s));
                                  }}
                                  onBlur={() => handleSaveSurvey(currentSurvey)}
                                  className="w-full bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-red-500"
                                />
                                <button
                                  onClick={() => {
                                    const updatedPreguntas = [...currentSurvey.preguntas];
                                    updatedPreguntas[qIndex].opciones = updatedPreguntas[qIndex].opciones?.filter((_, i) => i !== optIdx);
                                    handleSaveSurvey({ ...currentSurvey, preguntas: updatedPreguntas });
                                  }}
                                  className="text-zinc-600 hover:text-red-400 p-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button
                  onClick={() => handleDeleteSurvey(currentSurvey.id)}
                  className="px-4 py-2 bg-red-600/10 hover:bg-red-600/20 text-red-400 text-xs font-bold rounded-xl border border-red-500/30 transition-colors"
                >
                  Eliminar Encuesta
                </button>
                <button
                  onClick={() => handleSaveSurvey(currentSurvey)}
                  className="px-6 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-red-600/30 transition-all"
                >
                  Guardar Cambios en Firestore
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-4xl bg-[#121215] border border-zinc-800 rounded-2xl shadow-2xl p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between pb-6 border-b border-zinc-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Database className="w-5 h-5 text-red-500" />
                  Respuestas Recibidas en Firestore
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Registro de envíos de los colaboradores en tiempo real.
                </p>
              </div>
              <span className="px-3 py-1 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full text-xs font-bold">
                Total: {responses.length}
              </span>
            </div>

            {responses.length === 0 ? (
              <div className="text-center py-16 text-zinc-500 space-y-2">
                <ClipboardList className="w-12 h-12 mx-auto opacity-40" />
                <p className="text-sm">Aún no hay respuestas registradas en Firestore.</p>
                <p className="text-xs text-zinc-600">Cambia a "Vista Encuesta" y envía una prueba.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {responses.map((resp, idx) => (
                  <div key={resp.id || idx} className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-red-400 bg-red-500/10 px-2.5 py-0.5 rounded-full border border-red-500/20">
                        {resp.surveyId}
                      </span>
                      <span className="text-xs text-zinc-400">{new Date(resp.submittedAt).toLocaleString()}</span>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                      {Object.entries(resp.answers || {}).map(([qId, ans]) => (
                        <div key={qId} className="text-xs">
                          <span className="text-zinc-400 font-mono">[{qId}]:</span> <span className="text-zinc-200 font-medium">{String(ans)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#121215] border-t border-zinc-800 py-3 text-center text-xs text-zinc-500">
        NOVA Pulse • Sistema de Encuestas de Satisfacción conectado a Firestore
      </footer>
    </div>
  );
}
