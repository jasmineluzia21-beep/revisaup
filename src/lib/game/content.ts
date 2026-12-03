import type { LocationId } from "./types";

export interface LocationInfo {
  id: LocationId;
  name: string;
  tagline: string;
  focus: string;
  topics: string[];
  caseAt: number | null;
  /** Generates a longer integrated case (5 stages, comorbidities, twist). */
  complexCase?: boolean;
}

export const LOCATIONS: LocationInfo[] = [
  {
    id: "ubs",
    name: "UBS",
    tagline: "Atendimento, anamnese e condições prevalentes",
    focus: "atenção primária, anamnese, rastreamento e manejo de doenças crônicas prevalentes",
    topics: [
      "Diabetes mellitus tipo 2", "Hipertensão arterial sistêmica", "Dislipidemia",
      "Obesidade e síndrome metabólica", "Asma", "DPOC", "Hipotireoidismo e hipertireoidismo",
      "Pré-natal", "Puericultura e crescimento", "Imunização", "Aleitamento materno",
      "Infecção urinária", "Doença do refluxo gastroesofágico",
    ],
    caseAt: null,
  },
  {
    id: "biblioteca",
    name: "Biblioteca",
    tagline: "Fundamentos do ciclo básico e revisão",
    focus: "fundamentos do ciclo básico aplicados às doenças prevalentes",
    topics: [
      "Anatomia e fisiologia", "Bioquímica e metabolismo", "Imunologia",
      "Microbiologia e parasitologia", "Patologia e fisiopatologia", "Farmacologia geral",
      "Epidemiologia", "Semiologia",
    ],
    caseAt: null,
  },
  {
    id: "laboratorio",
    name: "Laboratório",
    tagline: "Interpretação de exames",
    focus: "interpretação de exames laboratoriais e do mecanismo por trás de cada alteração",
    topics: [
      "Anemias e hemograma", "Glicemia, HbA1c e TOTG", "Perfil lipídico", "Função renal e eletrólitos",
      "Função tireoidiana", "Urina tipo 1 e urocultura", "Gasometria arterial", "Marcadores cardíacos",
    ],
    caseAt: null,
  },
  {
    id: "farmacia",
    name: "Farmácia",
    tagline: "Farmacologia e mecanismos de ação",
    focus: "farmacologia: mecanismos de ação, efeitos adversos e interações",
    topics: [
      "Antidiabéticos e insulinas", "Anti-hipertensivos", "Estatinas e hipolipemiantes",
      "Broncodilatadores e corticoides inalatórios", "Antimicrobianos", "Inibidores da bomba de prótons",
      "Levotiroxina e antitireoidianos", "Tuberculostáticos", "Antiagregantes e anticoagulantes",
    ],
    caseAt: null,
  },
  {
    id: "hospital",
    name: "Hospital",
    tagline: "Casos clínicos e raciocínio diagnóstico",
    focus: "raciocínio diagnóstico em pacientes internados",
    topics: [
      "Insuficiência cardíaca", "Doença arterial coronariana e infarto", "Acidente vascular cerebral",
      "Pneumonia", "Tuberculose", "Doença renal crônica", "Pré-eclâmpsia", "Diabetes gestacional",
      "Parto e puerpério", "Gastrite e doença ulcerosa péptica", "Anemias",
    ],
    caseAt: 2,
  },
  {
    id: "emergencia",
    name: "Emergência",
    tagline: "Casos integrados de maior dificuldade",
    focus: "casos integrados de emergência com maior dificuldade",
    topics: [
      "Sepse", "Infarto agudo do miocárdio", "AVC agudo", "Crise de asma", "Exacerbação de DPOC",
      "Cetoacidose diabética", "Pré-eclâmpsia grave e eclâmpsia", "Doenças prevalentes da infância",
      "Insuficiência cardíaca descompensada",
    ],
    caseAt: 1,
    complexCase: true,
  },
];

export const MISSION_LENGTH = 5;
export const INTRO_TOPIC = "Diabetes mellitus tipo 2";

export function getLocation(id: string): LocationInfo | undefined {
  return LOCATIONS.find((l) => l.id === id);
}

export function topicSlug(topic: string): string {
  return topic.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Every topic of the map, grouped by location, for the review pages. */
export function topicBySlug(slug: string): { topic: string; location: LocationInfo } | undefined {
  for (const location of LOCATIONS) {
    const topic = location.topics.find((t) => topicSlug(t) === slug);
    if (topic) return { topic, location };
  }
  return undefined;
}
