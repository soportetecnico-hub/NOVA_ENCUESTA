export interface Question {
  id: string;
  orden: number;
  texto: string;
  tipoRespuesta: 'radio' | 'textbox';
  obligatoria: boolean;
  opciones?: string[];
}

export interface Survey {
  id: string;
  titulo: string;
  subtitulo: string;
  resena: string;
  actividad?: string;
  estado: 'Activo' | 'Inactivo';
  updatedAt: string;
  preguntas: Question[];
}

const SURVEYS_PROJECT_ID = 'novamenuonline';
const SURVEYS_API_KEY = 'AIzaSyBZ61zOqYwrut89FuAsytlmo2t8XjI5Em8';
const CACHE_KEY_PREFIX = 'nova_survey_cache_v1_';
const FETCH_TIMEOUT_MS = 4000;

interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  timestampValue?: string;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
}

function decodeFirestoreValue(value: FirestoreValue): unknown {
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('booleanValue' in value) return value.booleanValue;
  if ('timestampValue' in value) return value.timestampValue;
  if ('nullValue' in value) return null;
  if ('arrayValue' in value) {
    return (value.arrayValue?.values ?? []).map(decodeFirestoreValue);
  }
  if ('mapValue' in value) {
    return decodeFirestoreFields(value.mapValue?.fields ?? {});
  }
  return null;
}

function decodeFirestoreFields(fields: Record<string, FirestoreValue>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(fields)) {
    result[key] = decodeFirestoreValue(val);
  }
  return result;
}

function normalizeSurvey(raw: Partial<Survey>, id: string): Survey {
  const preguntas = Array.isArray(raw.preguntas)
    ? [...raw.preguntas].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
    : [];
  return {
    id,
    titulo: raw.titulo ?? '',
    subtitulo: raw.subtitulo ?? '',
    resena: raw.resena ?? '',
    actividad: raw.actividad,
    estado: raw.estado === 'Inactivo' ? 'Inactivo' : 'Activo',
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
    preguntas,
  };
}

export function getCachedSurvey(surveyId: string): Survey | null {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${surveyId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Survey;
    if (!parsed || !Array.isArray(parsed.preguntas)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setCachedSurvey(survey: Survey): void {
  try {
    localStorage.setItem(`${CACHE_KEY_PREFIX}${survey.id}`, JSON.stringify(survey));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

async function fetchSurveyViaRest(surveyId: string): Promise<Survey | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${SURVEYS_PROJECT_ID}/databases/(default)/documents/encuestas/${encodeURIComponent(surveyId)}?key=${SURVEYS_API_KEY}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;

    const json = (await res.json()) as { fields?: Record<string, FirestoreValue> };
    if (!json.fields) return null;

    const decoded = decodeFirestoreFields(json.fields) as Partial<Survey>;
    return normalizeSurvey(decoded, surveyId);
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchSurveyViaSdk(surveyId: string): Promise<Survey | null> {
  const [{ doc, getDoc, collection, getDocs }, { surveysDb }] = await Promise.all([
    import('firebase/firestore'),
    import('./firebase'),
  ]);

  const targetDocSnap = await getDoc(doc(surveysDb, 'encuestas', surveyId));
  if (targetDocSnap.exists()) {
    return normalizeSurvey(targetDocSnap.data() as Partial<Survey>, targetDocSnap.id);
  }

  const querySnapshot = await getDocs(collection(surveysDb, 'encuestas'));
  for (const docSnap of querySnapshot.docs) {
    return normalizeSurvey(docSnap.data() as Partial<Survey>, docSnap.id);
  }
  return null;
}

/**
 * Fetches a survey quickly via Firestore REST API with timeout and SDK fallback.
 */
export async function fetchSurveyFast(surveyId: string): Promise<Survey | null> {
  try {
    const restSurvey = await fetchSurveyViaRest(surveyId);
    if (restSurvey) return restSurvey;
  } catch {
    // Fall back to Firestore SDK
  }

  try {
    return await fetchSurveyViaSdk(surveyId);
  } catch {
    return null;
  }
}
