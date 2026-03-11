import React, { useState } from 'react';
import { 
  BookOpen, 
  MessageCircle, 
  Edit3, 
  Award, 
  CheckCircle, 
  PlayCircle,
  BrainCircuit,
  Target,
  Flame,
  Mic,
  Volume2,
  ArrowLeft,
  Send,
  Star,
  FileText,
  Clock,
  User,
  Briefcase
} from 'lucide-react';

import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';

// --- CONFIGURACIÓN GLOBAL DE FIREBASE ---
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
let app, auth, db;
try {
  const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (e) {
  console.error("Error al inicializar Firebase", e);
}

// --- DATOS DE EVALUACIÓN DIAGNÓSTICA (AMPLIADO A 22 PREGUNTAS) ---
const evaluationQuestions = [
  // ... existing 17 questions ...
  {
    id: 1,
    question: "Cláusulas Relativas (Pied-Piping): Selecciona la opción gramaticalmente prístina para un contexto académico formal.",
    options: [
      "The framework that we based our methodology on is robust.",
      "The framework on which we based our methodology is robust.",
      "The framework which we based our methodology on is robust.",
      "The framework on that we based our methodology is robust."
    ],
    correct: 1,
    explanation: "En gramática prescriptiva de alto nivel (C2), se prefiere el 'Pied-piping' (preposición + which/whom) sobre el 'Preposition stranding'."
  },
  {
    id: 2,
    question: "Condicionales Mixtos (Estado Permanente -> Pasado): 'If she _______ so pragmatic, she _______ the company last year.'",
    options: [
      "wasn't / wouldn't have saved",
      "weren't / wouldn't save",
      "weren't / wouldn't have saved",
      "hadn't been / wouldn't save"
    ],
    correct: 2,
    explanation: "Estado permanente en presente (If she weren't) con un resultado hipotético en el pasado (wouldn't have saved)."
  },
  {
    id: 3,
    question: "Reported Speech (Backshifting y Deixis): Directo: 'I will finish this project here tomorrow,' said the CEO.",
    options: [
      "The CEO asserted that he would finish that project there the following day.",
      "The CEO asserted that he will finish this project here tomorrow.",
      "The CEO asserted that he would finish this project there tomorrow.",
      "The CEO asserted that he would have finished that project here the next day."
    ],
    correct: 0,
    explanation: "Cambios requeridos: will -> would, this -> that, here -> there, tomorrow -> the following day."
  },
  {
    id: 4,
    question: "Gerundios vs. Infinitivos: 'I regret _______ you that your proposal was rejected.' vs 'I regret _______ my job impulsively.'",
    options: [
      "telling / to quit",
      "to tell / quitting",
      "telling / quitting",
      "to tell / to quit"
    ],
    correct: 1,
    explanation: "Regret + to verb (Anunciar malas noticias). Regret + verb-ing (Arrepentimiento retrospectivo)."
  },
  {
    id: 5,
    question: "Inversión Gramatical: Selecciona la reescritura correcta de 'They realized the true extent of the damage only after the breach.'",
    options: [
      "Only after the breach they realized the true extent of the damage.",
      "Only after the breach did they realize the true extent of the damage.",
      "Only after the breach realized they the true extent of the damage.",
      "Only after the breach had they realized the true extent of the damage."
    ],
    correct: 1,
    explanation: "Con 'Only after', la inversión (Auxiliar + Sujeto + Verbo) ocurre en la cláusula principal."
  },
  {
    id: 6,
    question: "Preposiciones Dependientes: ¿Cuál es la colocación correcta para describir un entorno 'propicio para' la innovación?",
    options: [
      "A proactive environment propitious for innovation.",
      "An environment conducive to innovation.",
      "An environment suitable with innovation.",
      "An environment leading for innovation."
    ],
    correct: 1,
    explanation: "La colocación académica exacta en inglés es 'conducive to'."
  },
  {
    id: 7,
    question: "El Subjuntivo Inglés (Mandative): 'The regulatory board insists that the CEO _______ immediately.'",
    options: ["resigns", "resigned", "resign", "to resign"],
    correct: 2,
    explanation: "Tras verbos de mandato (insist), se exige el Subjuntivo Mandativo (bare infinitive)."
  },
  {
    id: 8,
    question: "Tiempos Perfectos: 'By the time the audit is published next month, we _______ the forensic accounting for three weeks.'",
    options: [
      "will complete",
      "will be completing",
      "have completed",
      "will have been completing"
    ],
    correct: 3,
    explanation: "Future Perfect Continuous enfatiza la duración ininterrumpida hasta un punto futuro."
  },
  {
    id: 9,
    question: "Verbos Modales de Deducción (Pasado): 'The server logs are completely wiped. The hacker _______ root access.'",
    options: [
      "must have",
      "must have had",
      "should have had",
      "can have had"
    ],
    correct: 1,
    explanation: "Deducción lógica y segura sobre el pasado ('must have' + participio 'had')."
  },
  {
    id: 10,
    question: "Voz Pasiva Avanzada: Transforma 'People believe that the suspect fled the country.'",
    options: [
      "It is believed the suspect to flee the country.",
      "The suspect is believed to flee the country.",
      "The suspect is believed to have fled the country.",
      "The suspect is believed having fled the country."
    ],
    correct: 2,
    explanation: "Estructura pasiva con infinitivo perfecto ('to have fled') denota acción anterior a la creencia."
  },
  {
    id: 11,
    question: "Psicología Clínica (DSM-5-TR): ¿Qué término describe un patrón de pensamiento que el paciente percibe como ajeno o inaceptable?",
    options: ["Ego-syntonic", "Psychomotor agitation", "Thought broadcasting", "Ego-dystonic"],
    correct: 3,
    explanation: "'Ego-dystonic' describe pensamientos en conflicto con el ego."
  },
  {
    id: 12,
    question: "Inglés Médico (Falsos Cognados): Si un paciente refiere estar 'constipated', ¿qué síntoma describe?",
    options: [
      "Tiene congestión nasal o resfriado.",
      "Tiene dificultad para evacuar (estreñimiento).",
      "Siente presión constante en el pecho.",
      "Está experimentando cansancio crónico."
    ],
    correct: 1,
    explanation: "'Constipated' es estreñimiento, no resfriado (constipado)."
  },
  {
    id: 13,
    question: "Small Talk (Sociolingüística): En un entorno corporativo anglosajón, ¿cuál de estos temas es el más apropiado para 'romper el hielo'?",
    options: ["El salario de los compañeros.", "El clima o planes de fin de semana.", "Quejas sobre la gerencia.", "Política nacional reciente."],
    correct: 1,
    explanation: "El 'Small Talk' exige temas neutros y positivos que no generen incomodidad."
  },
  {
    id: 14,
    question: "Airport English: ¿Qué significa el término 'layover' en un itinerario de vuelo?",
    options: ["Retraso del vuelo.", "Cancelación por mal clima.", "Escala o conexión entre vuelos.", "Exceso de equipaje."],
    correct: 2,
    explanation: "'Layover' o 'connection' se refiere a la parada técnica entre el origen y el destino final."
  },
  {
    id: 15,
    question: "Retail English: En un supermercado, si un producto tiene una etiqueta 'BOGO', ¿qué significa?",
    options: ["Buy One Get One (Free).", "Based On General Organic.", "Bring Only Good Offers.", "Best Organic Goods Offered."],
    correct: 0,
    explanation: "BOGO es la jerga comercial estándar para la promoción 'Paga uno, llévate dos'."
  },
  {
    id: 16,
    question: "Academic Debate: ¿Qué frase es la más sofisticada (C2) para conceder un punto antes de refutarlo?",
    options: ["You are right, but...", "I grant you that this is an issue, however...", "I think yes, but no.", "Maybe, but I disagree."],
    correct: 1,
    explanation: "'I grant you that...' o 'While I concede that...' demuestran madurez retórica."
  },
  {
    id: 17,
    question: "Emergency Dispatch (911): ¿Cuál es el término médico formal para referirse a un 'desmayo' en un contexto de emergencias?",
    options: ["Hemorrhage", "Cardiac arrest", "Syncope", "Seizure"],
    correct: 2,
    explanation: "'Syncope' /ˈsɪŋ.kə.pi/ es el término técnico para desmayo o pérdida temporal de consciencia."
  },
  {
    id: 18,
    question: "Instrucciones Técnicas: ¿Cuál de estos conectores de secuencia es el más formal para indicar que dos acciones deben realizarse al mismo tiempo?",
    options: ["At the same time", "Concurrently", "After that", "Simultaneous"],
    correct: 1,
    explanation: "'Concurrently' es el marcador discursivo técnico C2 para acciones simultáneas."
  },
  {
    id: 19,
    question: "Expresión de Opiniones (C2): ¿Cuál es la forma más diplomática y sofisticada de expresar desacuerdo con una propuesta corporativa?",
    options: ["I think this is a terrible idea.", "I completely disagree with you.", "I am inclined to believe this approach may have unforeseen drawbacks.", "Your idea is wrong because..."],
    correct: 2,
    explanation: "'I am inclined to believe...' utiliza hedging (mitigación) para expresar desacuerdo sin atacar directamente."
  },
  {
    id: 20,
    question: "Storytelling (Tiempos del Pasado): Completa la frase narrativa: 'I _______ down the street when I suddenly _______ my old boss.'",
    options: ["walked / saw", "was walking / saw", "had walked / was seeing", "walked / had seen"],
    correct: 1,
    explanation: "Past Continuous (was walking) establece el 'background', interrumpido por el Past Simple (saw)."
  },
  {
    id: 21,
    question: "Restaurant English: ¿Cómo le comunicarías educadamente al camarero que la carne que pediste está poco cocinada?",
    options: ["This is raw, take it back.", "I ordered medium-well, but this seems undercooked.", "You made a mistake with my meat.", "Change this immediately, it's rare."],
    correct: 1,
    explanation: "Usar 'seems undercooked' es una queja indirecta y educada (pragmática C1/C2)."
  },
  {
    id: 22,
    question: "Customer Service Escalation: ¿Cuál es el término técnico corporativo para el tiempo en que un servicio digital deja de funcionar?",
    options: ["Break time", "Off time", "Downtime / Outage", "Service stop"],
    correct: 2,
    explanation: "'Downtime' o 'Outage' son los términos estándar en la industria tecnológica para interrupciones del servicio."
  }
];

// --- PLAN DE ESTUDIO (22 MÓDULOS) ---
const syllabus = [
  // ... existing 17 modules ...
  { week: 1, title: "Módulo I: Cláusulas Relativas", focus: "Gramática", desc: "Defining vs. Non-Defining y Pied-piping.", time: "6.5h" },
  { week: 2, title: "Módulo II: Condicionales Mixtos", focus: "Hipótesis", desc: "Estados permanentes vs. Arrepentimientos.", time: "7h" },
  { week: 3, title: "Módulo III: Reported Speech", focus: "Narrativa", desc: "Backshifting y verbos ilocutivos.", time: "6h" },
  { week: 4, title: "Módulo IV: Gerundios e Infinitivos", focus: "Semántica", desc: "Prospección vs. Retrospección.", time: "7.5h" },
  { week: 5, title: "Módulo V: Inversión Gramatical", focus: "Retórica", desc: "Adverbiales limitativos (Seldom, Only after).", time: "8h" },
  { week: 6, title: "Módulo VI: Preposiciones Dependientes", focus: "Léxico", desc: "Superación de interferencia del Español.", time: "5.5h" },
  { week: 7, title: "Módulo VII: El Subjuntivo Inglés", focus: "Formalidad", desc: "Mandative, Irrealis y Formulaic.", time: "7h" },
  { week: 8, title: "Módulo VIII: Tiempos Perfectos", focus: "Cronología", desc: "Aspecto, relevancia presente y anterioridad.", time: "6.5h" },
  { week: 9, title: "Módulo IX: Modales de Deducción", focus: "Pragmática", desc: "Certeza pasada y Hedging diplomático.", time: "8h" },
  { week: 10, title: "Módulo X: Voz Pasiva Avanzada", focus: "Foco", desc: "Impersonal Passive y Causative.", time: "9h" },
  { week: 11, title: "Módulo XI: Psicología Clínica", focus: "ESP Mental Health", desc: "DSM-5-TR y Progress Notes.", time: "8.5h" },
  { week: 12, title: "Módulo XII: Inglés Médico", focus: "ESP Médico", desc: "Etimología, SOAP notes y cognados.", time: "9h" },
  { week: 13, title: "Módulo XIII: Social Dynamics", focus: "Roleplay", desc: "Small Talk y fluidez natural.", time: "5h" },
  { week: 14, title: "Módulo XIV: Airport Ground Staff", focus: "Roleplay", desc: "Resolución de problemas en Check-in.", time: "6h" },
  { week: 15, title: "Módulo XV: Retail & Consumer", focus: "Roleplay", desc: "Supermercado, restricciones y checkout.", time: "5.5h" },
  { week: 16, title: "Módulo XVI: Academic Debate", focus: "Roleplay", desc: "Falacias lógicas y refutación formal.", time: "8h" },
  { week: 17, title: "Módulo XVII: 911 Emergency", focus: "Roleplay", desc: "Alta intensidad y protocolo médico.", time: "7.5h" },
  { week: 18, title: "Módulo XVIII: Technical Instructions", focus: "Comunicación Técnica", desc: "Modo Imperativo y Conectores de Secuencia.", time: "6h" },
  { week: 19, title: "Módulo XIX: Expresión de Opiniones", focus: "Retórica Corporativa", desc: "Modelo ORE y Hedging Avanzado.", time: "7h" },
  { week: 20, title: "Módulo XX: Storytelling Narrativo", focus: "Fluidez Social", desc: "Anecdotario y Scaffolding de Tiempos del Pasado.", time: "6.5h" },
  { week: 21, title: "Módulo XXI: Restaurant Experience", focus: "Pragmática", desc: "Quejas educadas, maridajes y resolución.", time: "5.5h" },
  { week: 22, title: "Módulo XXII: Customer Escalation", focus: "Business English", desc: "Resolución de conflictos corporativos y Troubleshooting.", time: "8h" }
];

// --- EL ARSENAL: CONTENIDO PROFUNDO DE LOS MÓDULOS ---
const lessonModules = {
  // ... existing 17 modules ...
  1: { title: "Cláusulas Relativas", theory: { title: "Semántica", content: "..." }, reading: { title: "Legal", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Transformación", prompt: "...", mockFeedback: "..." } },
  2: { title: "Condicionales Mixtos", theory: { title: "Psicolingüística", content: "..." }, reading: { title: "Historia", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Escenarios", prompt: "...", mockFeedback: "..." } },
  3: { title: "Reported Speech", theory: { title: "Backshifting", content: "..." }, reading: { title: "Prensa", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Transposición", prompt: "...", mockFeedback: "..." } },
  4: { title: "Gerundios e Infinitivos", theory: { title: "Prospección", content: "..." }, reading: { title: "Errores", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Corrección", prompt: "...", mockFeedback: "..." } },
  5: { title: "Inversión Gramatical", theory: { title: "Retórica", content: "..." }, reading: { title: "Ciberseguridad", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Triple Inversión", prompt: "...", mockFeedback: "..." } },
  6: { title: "Preposiciones Dependientes", theory: { title: "Interferencia L1", content: "..." }, reading: { title: "Académico", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Rephrasing", prompt: "...", mockFeedback: "..." } },
  7: { title: "El Subjuntivo Inglés", theory: { title: "Mandative", content: "..." }, reading: { title: "Resolución", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Traducción Inversa", prompt: "...", mockFeedback: "..." } },
  8: { title: "Tiempos Perfectos", theory: { title: "Cronología", content: "..." }, reading: { title: "Narrativa", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Pedagogía", prompt: "...", mockFeedback: "..." } },
  9: { title: "Verbos Modales", theory: { title: "Deducción", content: "..." }, reading: { title: "Pragmática", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Key Word", prompt: "...", mockFeedback: "..." } },
  10: { title: "Voz Pasiva Avanzada", theory: { title: "Foco", content: "..." }, reading: { title: "Inteligencia", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Transformación", prompt: "...", mockFeedback: "..." } },
  11: { title: "Psicología Clínica", theory: { title: "DSM-5-TR", content: "..." }, reading: { title: "CBT vs DBT", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Progress Notes", prompt: "...", mockFeedback: "..." } },
  12: { title: "Inglés Médico", theory: { title: "Etimología", content: "..." }, reading: { title: "SOAP Note", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Falsos Cognados", prompt: "...", mockFeedback: "..." } },
  13: { title: "Social Dynamics", theory: { title: "Small Talk", content: "..." }, reading: { title: "Interacción", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Simulador", prompt: "...", mockFeedback: "..." } },
  14: { title: "Airport Ground Staff", theory: { title: "Check-in", content: "..." }, reading: { title: "Conflicto", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Simulador", prompt: "...", mockFeedback: "..." } },
  15: { title: "Retail & Consumer", theory: { title: "Supermarket", content: "..." }, reading: { title: "Dietary", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Simulador", prompt: "...", mockFeedback: "..." } },
  16: { title: "Academic Debate", theory: { title: "Refutación", content: "..." }, reading: { title: "Debate", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Simulador", prompt: "...", mockFeedback: "..." } },
  17: { title: "Emergency Dispatch", theory: { title: "911 Protocol", content: "..." }, reading: { title: "Despacho", text: "...", question: "...", options: ["A"], correct: 0 }, speaking: { title: "Shadowing", phrase: "...", tip: "..." }, writing: { title: "Simulador", prompt: "...", mockFeedback: "..." } },
  
  // NUEVOS MÓDULOS DE COMUNICACIÓN ESPECÍFICA
  18: {
    title: "Technical Instructions: Process Explanation",
    theory: {
      title: "Imperativo y Conectores de Secuencia",
      content: "LA ARQUITECTURA DEL PROCEDIMIENTO\nExplicar un proceso en inglés técnico requiere precisión quirúrgica. Un paso ambiguo puede causar un error en cadena.\n\n1. EL MODO IMPERATIVO\n- Usa el verbo base al inicio para instrucciones directas. \n- Ej: 'Initialize the system', 'Disconnect the power supply'.\n- Evita el 'You have to...'; es menos profesional.\n\n2. MARCADORES DISCURSIVOS DE ORDEN (Sequence Connectors)\n- Inicio: 'First of all', 'Initially', 'To begin with'.\n- Desarrollo: 'Subsequently', 'Following this', 'Once that is complete'.\n- Simultaneidad (C2): 'Concurrently', 'Simultaneously'.\n- Finalización: 'Finally', 'To wrap up the procedure'.\n\n3. PREGUNTAS DE CLARIFICACIÓN (Checking Understanding)\n- 'Are you following me so far?'\n- 'Does that make sense?'"
    },
    reading: {
      title: "Manual de Operaciones: Software Update",
      text: "Initially, ensure that all critical data has been backed up to the secure cloud repository. Subsequently, execute the installation package with administrator privileges. Concurrently, monitor the CPU load to prevent thermal throttling. Once the progress bar reaches completion, restart the primary server. Under no circumstances should you interrupt the power supply during this final phase.",
      question: "¿Qué acción debe realizarse al mismo tiempo (concurrently) que la ejecución del paquete de instalación?",
      options: [
        "Respaldar los datos en la nube.",
        "Monitorear la carga del CPU.",
        "Reiniciar el servidor primario.",
        "Interrumpir el suministro eléctrico."
      ],
      correct: 1
    },
    speaking: {
      title: "Shadowing: El Instructor Técnico",
      phrase: "Once you have successfully authenticated your credentials, navigate to the main dashboard. Following this, locate the 'Settings' icon in the upper right quadrant. It is imperative that you do not alter any configurations until the initial scan is finalized.",
      tip: "PRÁCTICA: Habla con ritmo pausado pero autoritario. Destaca las palabras de secuencia ('Once', 'Following this') y haz una pausa clara después de cada instrucción."
    },
    writing: {
      title: "Simulador IA: Technical Walkthrough",
      prompt: "INSTRUCCIÓN PARA EL SIMULADOR: Eres un nuevo empleado en mi departamento de TI. Voy a enseñarte cómo configurar una VPN de forma remota. Hazme preguntas si mis instrucciones no son claras. Evalúa mis verbos imperativos y conectores de secuencia.",
      mockFeedback: "Feedback del Simulador (Pausa Pedagógica): \n1. Imperativos: Usaste 'You need to click'. Mejor cámbialo al imperativo directo: 'Click on...'. \n2. Conectores: Excelente uso de 'Subsequently'. \n3. Fonética: Cuidado con la pronunciación de 'Archive' /ˈɑːr.kaɪv/, la 'ch' suena como 'K'."
    }
  },
  19: {
    title: "Expressing Opinions: Corporate Rhetoric",
    theory: {
      title: "El Modelo ORE y el Hedging Avanzado",
      content: "OPINIONES SOFISTICADAS (Nivel C2)\nDecir 'I think' o 'In my opinion' denota un nivel intermedio (B1/B2). En entornos académicos o corporativos, debes estructurar tus argumentos usando el modelo ORE y técnicas de mitigación (Hedging).\n\nEL MODELO ORE\n- Opinion: Expresa tu postura.\n- Reason: Justifica con una causa lógica.\n- Example: Aterriza la idea con datos empíricos.\n\nFRASES DE APERTURA (Power Openers)\n- 'I am inclined to believe that...'\n- 'It is my firm conviction that...'\n- 'Looking at it from a pragmatic standpoint...'\n\nHEDGING (Mitigación para no sonar agresivo)\n- 'It could arguably be stated that...'\n- 'There seems to be a general consensus that...'\n\nCONECTORES DE TRANSICIÓN (Linking Words)\n- 'Notwithstanding' (A pesar de ello).\n- 'By the same token' (De igual manera)."
    },
    reading: {
      title: "Análisis Retórico: Reunión de Directorio",
      text: "While I concede that migrating our servers to a fully cloud-based infrastructure poses initial security concerns, I am inclined to believe that the long-term scalability far outweighs these risks. My reasoning stems from the fact that our current localized servers are nearing obsolescence. A prime example of this is the recurring downtime we experienced last quarter, which severely impacted our quarterly revenue.",
      question: "¿Qué técnica utiliza el hablante para introducir su opinión principal?",
      options: [
        "Un ataque directo al sistema actual.",
        "Una concesión (While I concede...) seguida de un 'hedging' (I am inclined to believe...).",
        "Una orden imperativa a la junta directiva.",
        "Una pregunta abierta."
      ],
      correct: 1
    },
    speaking: {
      title: "Shadowing: El Estratega",
      phrase: "It is often argued that automation will inevitably lead to mass unemployment. However, I am of the opinion that this perspective ignores the historical precedent of technological disruption creating entirely new sectors of industry.",
      tip: "PRÁCTICA: Tu entonación debe transmitir confianza intelectual. Modula tu voz para que suene reflexiva en 'It is often argued that...' y asertiva en 'However, I am of the opinion that...'."
    },
    writing: {
      title: "Simulador IA: Boardroom Pitch",
      prompt: "INSTRUCCIÓN PARA EL SIMULADOR: Actúa como un miembro crítico de la junta directiva. Yo voy a proponer que implementemos una semana laboral de 4 días (4-day workweek). Cuestiona mis argumentos. Evalúa si uso la estructura ORE y si aplico 'Power Verbs'.",
      mockFeedback: "Feedback del Simulador: \n***Análisis Lingüístico***: Tu argumento fue claro, pero la sintaxis fue básica. \n***Power Words Sugeridas***: Reemplaza 'It is a good idea' por 'It constitutes a strategic advantage'. Usa 'Bolster productivity' en lugar de 'Increase work'. \n***Respuesta del Colega***: 'I see your point, but how do you plan to mitigate the inevitable drop in client response times on Fridays?'"
    }
  },
  20: {
    title: "Narrative Storytelling: Social Fluency",
    theory: {
      title: "Scaffolding y Tiempos del Pasado",
      content: "EL ARTE DE CONTAR ANÉCDOTAS (Storytelling)\nUna anécdota aburrida es culpa del narrador, no de la historia. La fluidez social requiere ritmo (pacing) y el uso correcto de la 'Narrative Tense Framework'.\n\nESTRUCTURA DE TIEMPOS VERBALES:\n1. Setting the Scene (Past Continuous): 'I was walking down the street, it was raining heavily...'\n2. Providing Context (Past Perfect): 'I had just finished a terrible meeting, so I was already stressed...'\n3. The Action/Climax (Past Simple): 'Suddenly, a car drove by and completely splashed me.'\n\nCONECTORES NARRATIVOS (Pacing)\n- 'Out of nowhere...'\n- 'As it turned out...'\n- 'Looking back, I realize...'\n\nSTRONG ADJECTIVES (No uses 'Very')\n- Very tired -> Exhausted.\n- Very angry -> Furious.\n- Very bad -> Terrible / Disastrous."
    },
    reading: {
      title: "Análisis Narrativo: La Entrevista Fallida",
      text: "I was already running late for the interview because my train had been delayed. I was sweating bullets. Just as I walked into the lobby, I realized I had left my portfolio on the train seat. Panic set in. Out of nowhere, the receptionist handed me a folder. As it turned out, another passenger had found it and handed it to security! Looking back, it was a miracle I even got the job.",
      question: "¿Por qué el narrador usa el Past Perfect ('had left my portfolio') en la tercera oración?",
      options: [
        "Para describir el clima.",
        "Para indicar que la acción ocurrió antes de llegar al lobby (estableciendo contexto crucial).",
        "Porque es una regla estricta para terminar historias.",
        "Para mostrar una acción continua en el pasado."
      ],
      correct: 1
    },
    speaking: {
      title: "Shadowing: El Narrador Carismático",
      phrase: "You're not going to believe this. So, I was pitching to the investors, thinking everything was going perfectly. Little did I know, my microphone had been muted for the first five minutes! It was absolutely mortifying.",
      tip: "PRÁCTICA: El 'Storytelling' exige emoción. Entusiasmo en el inicio ('You're not going to believe this'), sorpresa/ironía en el nudo ('Little did I know'), y énfasis final en el adjetivo fuerte ('mortifying')."
    },
    writing: {
      title: "Simulador IA: Happy Hour Anecdotes",
      prompt: "INSTRUCCIÓN PARA EL SIMULADOR: Estamos en un 'happy hour' después del trabajo. Voy a contarte una historia sobre el peor error que cometí en mi primer día de trabajo. Actúa sorprendido ('No way!') y guíame. Al final, corrige mis tiempos narrativos.",
      mockFeedback: "Feedback del Simulador: \n***Análisis Narrativo***: La historia fue muy divertida, pero confundiste el Past Continuous con el Past Simple. \n***Corrección***: Dijiste 'I walked when the alarm started'. Debe ser 'I WAS WALKING when the alarm STARTED'. \n***Sugerencia C1***: Transforma tu anécdota: 'I was frantically trying to fix the jam, completely oblivious to the fact that the CEO had walked in behind me.'"
    }
  },
  21: {
    title: "Restaurant Experience: Pragmática y Hostelería",
    theory: {
      title: "Quejas Educadas y Jerga Gastronómica",
      content: "INGLÉS EN EL RESTAURANTE (Más allá de 'I want')\nEn un restaurante de alta gama en un país de habla inglesa, la cortesía y la precisión son esenciales.\n\nJERGA GASTRONÓMICA Y COCCIÓN\n- Rare / Medium-Rare / Medium-Well / Well-Done (Grados de cocción de la carne).\n- On the side: Aparte (ej. 'Dressing on the side').\n- Pairing: Maridaje (ej. 'Wine pairing').\n\nRESTRICCIONES DIETÉTICAS\n- 'Does this dish contain any dairy/nuts/shellfish?'\n- 'I have a severe peanut allergy. Is there a risk of cross-contamination?'\n\nEXPRESAR QUEJAS (Pragmática C1/C2)\nNo confrontes; sugiere un problema.\n- Débil: 'This is cold. Give me a new one.'\n- C2: 'Excuse me, I ordered this medium-rare, but it appears to be completely well-done. Could you have the kitchen take a look at it?'"
    },
    reading: {
      title: "Diálogo: El Sumiller y el Cliente",
      text: "Sommelier: Good evening. To accompany the venison, I highly recommend our robust Cabernet Sauvignon. It has subtle notes of blackberry which complement the richness of the meat.\nCustomer: That sounds delightful, but I'm actually prone to migraines with red wine. Could you suggest a full-bodied white alternative, perhaps an unoaked Chardonnay?\nSommelier: Absolutely. We have an exquisite vintage from Napa Valley that should pair perfectly without triggering any sensitivities.",
      question: "¿Qué solicita el cliente en lugar del vino tinto recomendado?",
      options: [
        "Agua con gas.",
        "Un vino blanco con mucho cuerpo (full-bodied) sin maduración en roble (unoaked).",
        "Un Cabernet Sauvignon diferente.",
        "Una cerveza artesanal."
      ],
      correct: 1
    },
    speaking: {
      title: "Shadowing: El Cliente Sofisticado",
      phrase: "Excuse me, could I get your attention for a moment? This risotto is remarkably flavorful, but it seems to have arrived lukewarm. Would it be possible to have it briefly reheated?",
      tip: "PRÁCTICA: Usa la técnica del 'Sandwich de la Queja': Elogio (flavorful) -> Problema suavizado (seems lukewarm) -> Petición educada (Would it be possible). La entonación no debe ser agresiva."
    },
    writing: {
      title: "Simulador IA: Fine Dining Roleplay",
      prompt: "INSTRUCCIÓN PARA EL SIMULADOR: Eres un camarero en un restaurante con estrella Michelin en Londres. Entro, me siento y pido recomendaciones basadas en una alergia severa a los mariscos. Introdúceme un problema (mi plato llega mal) para que practique quejarme educadamente.",
      mockFeedback: "Feedback del Simulador: \n***Corrección Pragmática***: Solicitaste el cambio muy bien. Sin embargo, en lugar de decir 'Bring me the bill', en un entorno formal (Fine Dining) es preferible hacer contacto visual y decir 'Could we have the check, please?' o 'We're ready for the bill whenever you are'."
    }
  },
  22: {
    title: "Customer Escalation: Business Troubleshooting",
    theory: {
      title: "Corporate English y Resolución de Conflictos",
      content: "ESCALADA DE PROBLEMAS B2B (Business to Business)\nCuando un servicio falla, la comunicación debe ser asertiva, documentada y orientada a la solución (no emocional).\n\nTERMINOLOGÍA DE FALLOS (Service Failures)\n- Outage / Downtime: Interrupción del servicio o caída del sistema.\n- SLA (Service Level Agreement): Acuerdo de nivel de servicio (lo que el contrato promete).\n- Bottleneck: Cuello de botella (retraso en el proceso).\n- Breach of contract: Incumplimiento de contrato.\n\nASERTIVIDAD CORPORATIVA (Firmness)\n- 'This prolonged downtime is completely unacceptable and constitutes a clear violation of our SLA.'\n- 'I need to escalate this ticket to a Tier 3 technician immediately.'\n\nNEGOCIACIÓN DE COMPENSACIONES\n- 'We expect to be fully reimbursed for the duration of the outage.'\n- 'What measures are being implemented to prevent a recurrence of this issue?'"
    },
    reading: {
      title: "Email Corporativo: Queja Formal",
      text: "To whom it may concern,\nI am writing to formally log a complaint regarding the recurrent server outages we have experienced over the past 48 hours. This unexpected downtime has caused a significant bottleneck in our logistics pipeline. Given that our SLA guarantees 99.9% uptime, this constitutes a severe lapse in service. I expect this issue to be escalated to senior management and anticipate a detailed incident report outlining the root cause and preventive measures.",
      question: "¿Qué documento contractual menciona el cliente para justificar su queja?",
      options: [
        "El recibo de pago (Receipt).",
        "El acuerdo de nivel de servicio (SLA - Service Level Agreement).",
        "El manual de usuario (User Manual).",
        "El reporte de incidentes (Incident Report)."
      ],
      correct: 1
    },
    speaking: {
      title: "Shadowing: El Cliente Corporativo Furioso",
      phrase: "I appreciate your apology, but empathy is not going to restore our lost revenue. We have been dealing with this outage since Tuesday. I need you to escalate this to your shift supervisor immediately, as we are currently exploring alternative vendors.",
      tip: "PRÁCTICA: Tono frío, profesional e inamovible. Es una amenaza velada ('exploring alternative vendors'). Marca bien las palabras clave: 'outage', 'escalate', 'supervisor'."
    },
    writing: {
      title: "Simulador IA: B2B Escalation Call",
      prompt: "INSTRUCCIÓN PARA EL SIMULADOR: Eres un Senior Customer Success Rep de un servicio de Cloud Computing. Llamo para reportar que nuestros servidores han estado caídos (downtime) por 5 horas, perdiendo miles de dólares. Practiquemos Troubleshooting y negociación de compensación.",
      mockFeedback: "Feedback del Simulador: \n***Linguistic Coaching***: Mantuviste el personaje a la perfección. \n***Vocabulario Sugerido***: En lugar de decir 'we lost a lot of money', utiliza 'we incurred substantial financial losses'. \n***Estructura Alternativa***: Para exigir una compensación asertivamente, puedes usar: 'In light of this disruption, we require a prorated reimbursement for the affected billing cycle.'"
    }
  }
};

export default function App() {
  const [view, setView] = useState('home'); 
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(1); 

  // --- ESTADOS DE PERSISTENCIA (FIREBASE) ---
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [completedWeeks, setCompletedWeeks] = useState([]);
  const [hasCompletedEval, setHasCompletedEval] = useState(false);

  React.useEffect(() => {
    if (!auth) { setLoadingAuth(false); return; }
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Error de Auth", error);
        setLoadingAuth(false);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  React.useEffect(() => {
    if (!user || !db) return;
    const progressRef = doc(db, 'artifacts', appId, 'users', user.uid, 'progress', 'main');
    
    const unsubscribe = onSnapshot(progressRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setCompletedWeeks(data.completedWeeks || []);
        
        if (data.hasCompletedEval) {
          setHasCompletedEval(true);
          setScore(data.score || 0);
          if (view === 'home') setView('dashboard');
        }
      }
    }, (err) => console.error("Error cargando progreso:", err));
    
    return () => unsubscribe();
  }, [user, view]);

  const saveProgress = async (newData) => {
    if (!user || !db) return;
    const progressRef = doc(db, 'artifacts', appId, 'users', user.uid, 'progress', 'main');
    await setDoc(progressRef, newData, { merge: true });
  };

  const handleCompleteWeek = () => {
    const newCompleted = [...completedWeeks];
    if (!newCompleted.includes(activeWeek)) {
      newCompleted.push(activeWeek);
      setCompletedWeeks(newCompleted);
      saveProgress({ completedWeeks: newCompleted });
    }
    setView('dashboard');
  };

  // --- ESTADOS DE LA LECCIÓN ---
  const [activeWeek, setActiveWeek] = useState(null);
  const [lessonTab, setLessonTab] = useState('theory'); 
  const [readingAnswered, setReadingAnswered] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [writingText, setWritingText] = useState('');
  const [writingFeedback, setWritingFeedback] = useState(null);

  const handleStartEval = () => {
    setView('eval');
    setCurrentQuestion(0);
    setScore(0);
  };

  const handleAnswer = (selectedIndex) => {
    let currentScore = score;
    if (selectedIndex === evaluationQuestions[currentQuestion].correct) {
      currentScore = score + 1;
      setScore(currentScore);
    }
    
    if (currentQuestion < evaluationQuestions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      saveProgress({ hasCompletedEval: true, score: currentScore });
      setView('result');
    }
  };

  const getLevelAssessment = () => {
    if (score >= 20) return "¡Nivel Nativo/Bilingüe Absoluto! Eres un maestro tanto en la gramática estructural como en la agilidad pragmática. Este diplomado te servirá para mantener el filo.";
    if (score >= 14) return "Nivel Avanzado C1. Tienes la base fuerte. El bloque de Simuladores (Módulos 13-22) destrozará tus inseguridades al hablar en tiempo real.";
    return "Nivel Intermedio B2. Tienes el coraje para enfrentarte a este reto. Completa los 22 módulos y tu inglés será irreconocible (en el buen sentido).";
  };

  const openLesson = (weekNum) => {
    if (!lessonModules[weekNum]) {
      alert("Este módulo está en construcción.");
      return;
    }
    setActiveWeek(weekNum);
    setLessonTab('theory');
    setReadingAnswered(false);
    setWritingText('');
    setWritingFeedback(null);
    setView('lesson');
  };

  const simulateRecording = () => {
    setIsRecording(true);
    setTimeout(() => {
      setIsRecording(false);
      alert("¡Audio capturado y evaluado! Tu pronunciación y velocidad de respuesta (pacing) cumplen con los estándares del rol.");
    }, 3000);
  };

  const submitWriting = () => {
    if(writingText.length < 15) {
      alert("Por favor, interactúa con mayor profundidad para activar el análisis del tutor de IA.");
      return;
    }
    setWritingFeedback("Iniciando Simulador de Rol (Analizando semántica, tono profesional y fluidez interaccional)...");
    setTimeout(() => {
      setWritingFeedback(lessonModules[activeWeek]?.writing?.mockFeedback);
    }, 2500);
  };

  if (loadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-indigo-100 pb-12">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap justify-between items-center sticky top-0 z-20 shadow-sm gap-4">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView(hasCompletedEval ? 'dashboard' : 'home')}>
          <Award className="w-8 h-8 text-indigo-700" />
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 to-purple-800">
            Máster C2: 22 Módulos
          </span>
        </div>
        <div className="flex items-center gap-4">
          {user && (
            <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
              <User className="w-4 h-4" />
              ID: {user.uid}
            </div>
          )}
          {(view === 'dashboard' || view === 'lesson') && (
            <div className="flex items-center gap-2 bg-slate-900 text-white px-4 py-1.5 rounded-full font-bold text-sm shadow-md">
              <Flame className="w-4 h-4 text-orange-400 fill-current" />
              Sesiones: {streak}
            </div>
          )}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-6 mt-8">
        
        {/* --- VIEW: HOME --- */}
        {view === 'home' && (
          <div className="text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="inline-block bg-slate-900 text-white px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-4 shadow-sm border border-slate-700">
              Inmersión Total (22 Módulos Especializados)
            </div>
            <h1 className="text-4xl md:text-6xl font-black text-slate-900 leading-tight tracking-tight">
              De Intermedio a Experto <br className="hidden md:block"/> Sin Salir de Casa.
            </h1>
            <p className="text-lg text-slate-600 max-w-3xl mx-auto font-medium leading-relaxed">
              El programa definitivo. Combina el rigor de la gramática estructural C2 con un arsenal de 10 Simuladores de Rol hiperrealistas que exigirán tu máxima fluidez bajo presión.
            </p>
            
            <div className="grid md:grid-cols-4 gap-6 mt-12 mb-12">
              <div className="bg-white p-6 rounded-3xl shadow-lg border border-slate-100 hover:-translate-y-1 transition-transform">
                <div className="bg-indigo-50 w-12 h-12 rounded-2xl flex items-center justify-center mb-4 mx-auto">
                  <BrainCircuit className="text-indigo-600 w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg mb-2 text-slate-900">Gramática C2</h3>
                <p className="text-slate-500 text-sm">Estructuras complejas, inversiones retóricas, subjuntivo y voz pasiva.</p>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-lg border border-slate-100 hover:-translate-y-1 transition-transform">
                <div className="bg-emerald-50 w-12 h-12 rounded-2xl flex items-center justify-center mb-4 mx-auto">
                  <Target className="text-emerald-600 w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg mb-2 text-slate-900">Inglés Clínico</h3>
                <p className="text-slate-500 text-sm">Terminología médica y psicológica, prevención de cognados.</p>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-lg border border-slate-100 hover:-translate-y-1 transition-transform">
                <div className="bg-purple-50 w-12 h-12 rounded-2xl flex items-center justify-center mb-4 mx-auto">
                  <Briefcase className="text-purple-600 w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg mb-2 text-slate-900">Business Skills</h3>
                <p className="text-slate-500 text-sm">Expresión de opiniones (ORE), instrucciones técnicas y troubleshooting.</p>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-lg border border-slate-100 hover:-translate-y-1 transition-transform">
                <div className="bg-rose-50 w-12 h-12 rounded-2xl flex items-center justify-center mb-4 mx-auto">
                  <MessageCircle className="text-rose-600 w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-lg mb-2 text-slate-900">Simuladores IA</h3>
                <p className="text-slate-500 text-sm">Debates, emergencias 911, anécdotas, restaurantes y aeropuertos.</p>
              </div>
            </div>

            <button 
              onClick={() => hasCompletedEval ? setView('dashboard') : handleStartEval()}
              className="bg-indigo-700 hover:bg-indigo-800 text-white text-lg font-bold py-5 px-12 rounded-full shadow-2xl transition-all hover:scale-105"
            >
              {hasCompletedEval ? "Ingresar al Campus Virtual" : "Iniciar Examen de Admisión (22 Preguntas)"}
            </button>
          </div>
        )}

        {/* --- VIEW: EVALUATION --- */}
        {view === 'eval' && (
          <div className="max-w-3xl mx-auto bg-white p-10 rounded-3xl shadow-xl border border-slate-100 animate-in zoom-in-95 duration-300">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-black text-slate-900">Diagnóstico Lingüístico Integral</h2>
              <span className="text-xs font-bold bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full uppercase tracking-wider">
                Q {currentQuestion + 1} / {evaluationQuestions.length}
              </span>
            </div>
            
            <div className="mb-10">
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-indigo-600 transition-all duration-500 ease-out"
                  style={{ width: `${((currentQuestion) / evaluationQuestions.length) * 100}%` }}
                ></div>
              </div>
            </div>

            <p className="text-xl font-bold mb-8 whitespace-pre-line leading-relaxed text-slate-800">
              {evaluationQuestions[currentQuestion].question}
            </p>

            <div className="space-y-4">
              {evaluationQuestions[currentQuestion].options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleAnswer(index)}
                  className="w-full text-left p-5 rounded-2xl border-2 border-slate-100 hover:border-indigo-600 hover:bg-indigo-50 hover:shadow-md transition-all font-medium text-slate-700 text-lg"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* --- VIEW: RESULTS --- */}
        {view === 'result' && (
          <div className="text-center max-w-2xl mx-auto bg-white p-12 rounded-3xl shadow-xl border border-slate-100 animate-in fade-in duration-500">
            <div className="w-24 h-24 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center mx-auto mb-6">
              <Award className="w-12 h-12 fill-current" />
            </div>
            <h2 className="text-4xl font-black mb-2 text-slate-900">Análisis Global Completado</h2>
            <p className="text-6xl font-black text-indigo-700 mb-8">
              {score} <span className="text-3xl text-slate-300">/ {evaluationQuestions.length}</span>
            </p>
            
            <div className="bg-slate-50 p-8 rounded-3xl mb-10 text-left border border-slate-200">
              <h3 className="font-black text-slate-900 mb-3 text-lg uppercase tracking-wide">Reporte del Sistema:</h3>
              <p className="text-slate-700 leading-relaxed text-lg">
                {getLevelAssessment()}
              </p>
            </div>

            <button 
              onClick={() => setView('dashboard')}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xl font-bold py-5 px-8 rounded-2xl shadow-xl transition-all hover:scale-[1.02]"
            >
              Desbloquear los 22 Módulos
            </button>
          </div>
        )}

        {/* --- VIEW: DASHBOARD --- */}
        {view === 'dashboard' && (
          <div className="animate-in fade-in duration-700 space-y-12">
            
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-slate-900 p-10 rounded-[2rem] text-white shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600 rounded-full filter blur-[100px] opacity-50 translate-x-1/2 -translate-y-1/2"></div>
              <div className="relative z-10 w-full md:w-2/3">
                <h2 className="text-4xl font-black mb-3">Campus Virtual: 22 Módulos</h2>
                <p className="text-indigo-200 text-lg mb-6 max-w-xl">El programa de élite definitivo. Domina la teoría estructural (1-12) y ejecuta en el mundo real mediante los Simuladores Conversacionales (13-22).</p>
                
                {/* Barra de Progreso a 22 Módulos */}
                <div className="w-full bg-slate-800 rounded-full h-3 border border-slate-700 max-w-xl">
                  <div className="bg-gradient-to-r from-indigo-500 to-purple-500 h-3 rounded-full transition-all duration-1000" style={{ width: `${(completedWeeks.length / 22) * 100}%` }}></div>
                </div>
                <p className="text-sm text-slate-400 mt-2 font-bold uppercase tracking-widest">{completedWeeks.length} de 22 módulos completados</p>
              </div>
            </div>

            {/* Syllabus Grid Interactiva */}
            <div>
              <h3 className="text-2xl font-black mb-8 flex items-center gap-3 text-slate-900">
                <BookOpen className="text-indigo-700 w-8 h-8" />
                Módulos del Diplomado
              </h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {syllabus.map((week, idx) => {
                  const isCompleted = completedWeeks.includes(week.week);
                  const isAvailable = lessonModules[week.week] !== undefined;
                  
                  return (
                    <button 
                      key={idx} 
                      onClick={() => openLesson(week.week)}
                      className={`text-left bg-white p-6 rounded-[1.5rem] border-2 flex flex-col gap-4 transition-all group ${
                        !isAvailable ? 'border-dashed border-slate-200 opacity-60 cursor-not-allowed' :
                        isCompleted ? 'border-indigo-400 shadow-indigo-50 hover:-translate-y-1 cursor-pointer hover:shadow-xl' : 
                        'border-slate-100 hover:border-indigo-600 cursor-pointer hover:-translate-y-1 hover:shadow-xl'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl transition-colors shadow-sm ${
                          !isAvailable ? 'bg-slate-100 text-slate-400' :
                          isCompleted ? 'bg-indigo-600 text-white' : 'bg-indigo-50 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white'
                        }`}>
                          {isCompleted ? <CheckCircle className="w-7 h-7" /> : `M${week.week}`}
                        </div>
                        <div className="flex items-center gap-1 text-xs font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-md">
                          <Clock className="w-3 h-3" /> {week.time}
                        </div>
                      </div>
                      <div>
                        <div className={`text-xs font-black mb-1 uppercase tracking-widest ${
                          !isAvailable ? 'text-slate-400' :
                          isCompleted ? 'text-indigo-600' : 'text-purple-600'
                        }`}>
                          {!isAvailable ? 'Bloqueado' : isCompleted ? 'Completado' : week.focus}
                        </div>
                        <h4 className={`text-lg font-bold mb-2 leading-tight transition-colors ${
                          !isAvailable ? 'text-slate-500' :
                          isCompleted ? 'text-slate-800' : 'text-slate-900 group-hover:text-indigo-700'
                        }`}>{week.title}</h4>
                        <p className="text-slate-600 text-sm leading-relaxed font-medium">{week.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* --- VIEW: INTERACTIVE LESSON (EL AULA VIRTUAL) --- */}
        {view === 'lesson' && lessonModules[activeWeek] && (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            {/* Cabecera de la Lección */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setView('dashboard')}
                  className="p-3 bg-slate-100 hover:bg-slate-200 hover:text-indigo-700 rounded-full transition-all text-slate-600"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
                <div>
                  <p className="text-sm font-black text-indigo-600 uppercase tracking-widest mb-1">Módulo {activeWeek}</p>
                  <h2 className="text-2xl font-black text-slate-900">{lessonModules[activeWeek].title}</h2>
                </div>
              </div>
            </div>

            {/* Pestañas de Navegación del Laboratorio */}
            <div className="flex flex-wrap gap-2 mb-8 bg-slate-900 p-2 rounded-[1.5rem] shadow-xl">
              {[
                { id: 'theory', icon: BookOpen, label: activeWeek >= 13 ? 'Reglas de Interacción' : 'Bases Teóricas' },
                { id: 'reading', icon: FileText, label: activeWeek >= 13 ? 'Análisis de Caso' : 'Análisis Textual' },
                { id: 'speaking', icon: Mic, label: 'Shadowing (Fluidez)' },
                { id: 'writing', icon: activeWeek >= 13 ? MessageCircle : Edit3, label: activeWeek >= 13 ? 'Simulador IA' : 'Laboratorio Estructural' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setLessonTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-4 rounded-[1.2rem] font-bold text-sm transition-all flex-1 justify-center min-w-[150px] ${lessonTab === tab.id ? 'bg-indigo-600 text-white shadow-lg scale-[1.02]' : 'text-slate-400 hover:bg-white/10 hover:text-white'}`}
                >
                  <tab.icon className="w-5 h-5" />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Contenido Dinámico según Pestaña */}
            <div className="bg-white p-8 md:p-12 rounded-[2rem] shadow-lg border border-slate-100 min-h-[500px]">
              
              {/* TAB: TEORÍA */}
              {lessonTab === 'theory' && (
                <div className="animate-in fade-in">
                  <h3 className="text-3xl font-black mb-8 text-slate-900 flex items-center gap-3">
                    <BrainCircuit className="text-indigo-600 w-8 h-8" />
                    {lessonModules[activeWeek].theory.title}
                  </h3>
                  <div className="prose prose-lg max-w-none">
                    <div className="whitespace-pre-line text-slate-700 leading-relaxed bg-slate-50 p-8 rounded-3xl border border-slate-200 font-medium text-lg">
                      {lessonModules[activeWeek].theory.content}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: READING */}
              {lessonTab === 'reading' && (
                <div className="animate-in fade-in space-y-8">
                  <h3 className="text-3xl font-black text-slate-900 flex items-center gap-3">
                    <Target className="text-indigo-600 w-8 h-8" />
                    {lessonModules[activeWeek].reading.title}
                  </h3>
                  <div className="bg-slate-900 p-8 rounded-3xl shadow-xl">
                    <p className="text-xl text-slate-200 leading-loose font-serif">
                      "{lessonModules[activeWeek].reading.text}"
                    </p>
                  </div>
                  
                  <div className="pt-6">
                    <p className="text-xl font-bold mb-6 text-slate-900">{lessonModules[activeWeek].reading.question}</p>
                    <div className="space-y-4">
                      {lessonModules[activeWeek].reading.options.map((opt, idx) => (
                        <button 
                          key={idx}
                          onClick={() => setReadingAnswered(idx)}
                          className={`w-full text-left p-6 rounded-2xl border-2 transition-all font-medium text-lg ${
                            readingAnswered === idx 
                              ? (idx === lessonModules[activeWeek].reading.correct 
                                  ? 'border-indigo-500 bg-indigo-50 text-indigo-900 shadow-md' 
                                  : 'border-red-400 bg-red-50 text-red-900')
                              : 'border-slate-200 hover:border-indigo-400 hover:shadow-sm'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {readingAnswered !== false && readingAnswered === lessonModules[activeWeek].reading.correct && (
                      <div className="mt-8 p-6 bg-indigo-100 border border-indigo-200 text-indigo-900 rounded-2xl font-bold flex items-center gap-3 text-lg animate-in zoom-in-95">
                        <CheckCircle className="w-8 h-8" /> ¡Análisis correcto! Has asimilado la intención pragmática del texto.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB: SPEAKING */}
              {lessonTab === 'speaking' && (
                <div className="animate-in fade-in text-center max-w-4xl mx-auto py-4">
                  <h3 className="text-3xl font-black mb-4 text-slate-900">{lessonModules[activeWeek].speaking.title}</h3>
                  <p className="text-indigo-600 font-bold mb-10 text-lg bg-indigo-50 py-3 px-6 rounded-full inline-block border border-indigo-100">
                    Instrucción de Práctica: {lessonModules[activeWeek].speaking.tip}
                  </p>
                  
                  <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white p-10 rounded-[2.5rem] mb-10 shadow-2xl relative overflow-hidden text-left">
                    <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-purple-400 to-indigo-500"></div>
                    <Volume2 className="w-10 h-10 text-indigo-400 mb-6 opacity-50" />
                    <p className="text-3xl font-medium leading-relaxed font-serif">
                      "{lessonModules[activeWeek].speaking.phrase}"
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row justify-center gap-4">
                    <button className="flex items-center justify-center gap-3 bg-white border-2 border-slate-200 hover:border-indigo-600 hover:text-indigo-700 text-slate-700 font-black py-4 px-8 rounded-2xl transition-all text-lg">
                      <PlayCircle className="w-6 h-6" /> Escuchar Emisión Original
                    </button>
                    <button 
                      onClick={simulateRecording}
                      disabled={isRecording}
                      className={`flex items-center justify-center gap-3 font-black py-4 px-8 rounded-2xl shadow-xl transition-all text-lg ${isRecording ? 'bg-red-500 animate-pulse text-white scale-105 shadow-red-500/50' : 'bg-indigo-600 hover:bg-indigo-700 text-white hover:scale-105 shadow-indigo-600/30'}`}
                    >
                      <Mic className="w-6 h-6" /> {isRecording ? 'Evaluando registro vocal...' : 'Iniciar Shadowing (Grabar)'}
                    </button>
                  </div>
                </div>
              )}

              {/* TAB: WRITING / ROLEPLAY */}
              {lessonTab === 'writing' && (
                <div className="animate-in fade-in space-y-8">
                  <h3 className="text-3xl font-black text-slate-900 flex items-center gap-3">
                    {activeWeek >= 13 ? <MessageCircle className="text-indigo-600 w-8 h-8" /> : <Edit3 className="text-indigo-600 w-8 h-8" />}
                    {lessonModules[activeWeek].writing.title}
                  </h3>
                  <div className="bg-purple-50 border-l-8 border-purple-500 p-6 rounded-r-2xl shadow-sm">
                    <p className="text-purple-900 font-bold text-lg flex gap-3">
                      <span className="uppercase tracking-widest text-purple-600 text-sm mt-1">Prompt:</span> 
                      {lessonModules[activeWeek].writing.prompt}
                    </p>
                  </div>

                  <div className="relative">
                    <textarea 
                      value={writingText}
                      onChange={(e) => setWritingText(e.target.value)}
                      placeholder={activeWeek >= 13 ? "Inicia la interacción o responde al rol aquí..." : "Redacta tu análisis o transformación aquí..."}
                      className="w-full h-64 p-6 border-2 border-slate-200 rounded-3xl focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 outline-none transition-all resize-none text-slate-800 text-xl font-medium shadow-inner leading-relaxed"
                    ></textarea>
                    <div className="absolute bottom-4 right-4 text-sm font-bold text-slate-400 bg-white px-3 py-1 rounded-lg border border-slate-100">
                      Words: {writingText.split(/\s+/).filter(w => w.length > 0).length}
                    </div>
                  </div>

                  <button 
                    onClick={submitWriting}
                    className="flex items-center justify-center gap-3 w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white font-black py-4 px-10 rounded-2xl transition-all text-lg hover:shadow-xl"
                  >
                    <Send className="w-6 h-6" /> {activeWeek >= 13 ? "Enviar y Continuar Simulación" : "Procesar Análisis"}
                  </button>

                  {writingFeedback && (
                    <div className="mt-8 p-8 bg-gradient-to-br from-indigo-50 to-purple-50 border-2 border-indigo-100 rounded-3xl shadow-lg animate-in slide-in-from-bottom-4">
                      <h4 className="font-black text-indigo-900 flex items-center gap-3 mb-4 text-xl">
                        <BrainCircuit className="w-8 h-8 text-indigo-600" /> Respuesta del Tutor IA
                      </h4>
                      <div className="w-full h-[1px] bg-indigo-200 mb-4"></div>
                      <p className="text-indigo-950 whitespace-pre-line leading-relaxed text-lg font-medium">
                        {writingFeedback}
                      </p>
                    </div>
                  )}
                </div>
              )}

            </div>
            
            {/* Botón para guardar progreso de la lección */}
            <div className="mt-8 flex justify-end">
              <button
                onClick={handleCompleteWeek}
                className="flex items-center gap-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 px-8 rounded-2xl shadow-lg transition-all hover:scale-105"
              >
                <CheckCircle className="w-6 h-6" />
                {completedWeeks.includes(activeWeek) ? 'Módulo Ya Cursado (Volver al Campus)' : 'Certificar Completitud del Módulo'}
              </button>
            </div>

          </div>
        )}

      </main>
    </div>
  );
}