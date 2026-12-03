import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";

const questionSchema = {
  type: "object",
  additionalProperties: false,
  required: ["topic", "subtopic", "stem", "options", "correctIndex", "optionNotes", "explanation", "sources"],
  properties: {
    topic: { type: "string" },
    subtopic: { type: "string" },
    stem: { type: "string" },
    options: { type: "array", items: { type: "string" } },
    correctIndex: { type: "integer" },
    optionNotes: { type: "array", items: { type: "string" } },
    explanation: {
      type: "object",
      additionalProperties: false,
      required: ["concept", "whyWrong", "correctAnswer", "mechanism", "memorize", "practice"],
      properties: {
        concept: { type: "string" },
        whyWrong: { type: "string" },
        correctAnswer: { type: "string" },
        mechanism: { type: "string" },
        memorize: { type: "string" },
        practice: { type: "string" },
      },
    },
    sources: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "updated"],
        properties: { name: { type: "string" }, updated: { type: "string" } },
      },
    },
  },
} as const;

const caseSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "patient", "chiefComplaint", "hpi", "history", "vitals", "exam", "labs", "steps"],
  properties: {
    title: { type: "string" },
    patient: { type: "string" },
    chiefComplaint: { type: "string" },
    hpi: { type: "string" },
    history: { type: "string" },
    vitals: { type: "string" },
    exam: { type: "string" },
    labs: { type: "string" },
    steps: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["newInfo", "question"],
        properties: { newInfo: { type: "string" }, question: questionSchema },
      },
    },
  },
} as const;

const TEACHER = `Você é um professor particular de Medicina criando conteúdo para um jogo de revisão em português do Brasil, para estudantes que vão entrar no ciclo clínico.
Regras:
- Cobre principalmente MECANISMOS fisiológicos, fisiopatológicos e farmacológicos, não apenas diagnóstico e tratamento.
- Exatamente 4 alternativas plausíveis, uma única correta. Varie a posição da correta (correctIndex de 0 a 3).
- optionNotes: uma nota curta por alternativa, dizendo por que está certa ou errada.
- explanation: concept (conceito avaliado), whyWrong (por que as erradas estão erradas), correctAnswer, mechanism (mecanismo detalhado e didático), memorize (o que memorizar, em 1-3 frases), practice (como aparece na prática).
- Priorize protocolos brasileiros vigentes (Ministério da Saúde, PCDTs, Cadernos de Atenção Básica, PNI, sociedades brasileiras como SBD, SBC, SBPT, SBEM, SBN, FEBRASGO, SBP), depois OMS/OPAS e livros-texto (Guyton, Robbins, Katzung, Harrison, Porto).
- sources: 1 a 3 fontes REAIS que você conhece com segurança, com o ano/edição em "updated" (ex.: "Diretrizes da SBD, 2024", "Guyton & Hall, 14ª ed., 2021"). Nunca invente diretriz, recomendação, número ou referência. Se não tiver certeza de um valor numérico, não o use.
- Seja objetivo: enunciado de até 90 palavras, explicações curtas e claras.`;

function difficultyText(d: number): string {
  return d <= 1 ? "básica (ciclo básico)" : d === 2 ? "intermediária" : "avançada (integração de conceitos)";
}

function extractText(res: unknown): string {
  const r = res as { output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }> };
  let out = "";
  for (const item of r.output ?? []) {
    if (item.type !== "message") continue;
    for (const c of item.content ?? []) if (c.type === "output_text" && c.text) out += c.text;
  }
  return out;
}

async function ask(prompt: string, name: string, schema: object): Promise<unknown> {
  const res = await generateResponse({
    model: "openai/gpt-6.1-terra",
    instructions: TEACHER,
    input: prompt,
    text: { format: { type: "json_schema", name, schema: schema as Record<string, unknown>, strict: true } },
  });
  return JSON.parse(extractText(res));
}

export interface GenInput {
  focus: string;
  topic: string;
  difficulty: number;
  reviewOf: string;
  avoid: string[];
  complex?: boolean | undefined;
}

function baseContext(i: GenInput): string {
  const review = i.reviewOf
    ? `\nEste é um item de REVISÃO: o aluno errou antes sobre "${i.reviewOf}". Crie uma questão semelhante sobre esse mesmo conceito, com outro enunciado.`
    : "";
  const avoid = i.avoid.length ? `\nNão repita estes enunciados recentes: ${i.avoid.slice(-6).join(" | ")}` : "";
  return `Cenário: ${i.focus}. Assunto: ${i.topic}. Dificuldade: ${difficultyText(i.difficulty)}.${review}${avoid}`;
}

export async function makeQuestion(i: GenInput) {
  return ask(`${baseContext(i)}\nGere UMA questão de múltipla escolha (pode ser situação-problema curta).`, "question", questionSchema);
}

const COMPLEX_CASE = `Gere UM caso clínico COMPLEXO de emergência, integrado e de alta dificuldade, com paciente fictício que tem pelo menos 2 comorbidades relevantes que interagem com o quadro agudo (ex.: DM2 + DRC, IC + DPOC, gestante com hipertensão). Preencha patient, queixa principal, HDA, antecedentes (com medicações em uso), sinais vitais com instabilidade, exame físico e labs ("Aguardando resultados" se ainda não houver). Crie exatamente 5 steps, cada um com uma pergunta sobre MECANISMO:
1) avaliação inicial/prioridade (ABCDE, gravidade) e o mecanismo fisiológico da instabilidade;
2) hipótese diagnóstica principal frente aos diferenciais;
3) interpretação de exames liberados (gasometria, eletrólitos, ECG, imagem) e a fisiopatologia que os explica;
4) uma complicação ou reviravolta na evolução (piora, efeito adverso de fármaco, interação com a comorbidade) e seu mecanismo;
5) princípios do manejo e mecanismo de ação do tratamento, considerando as comorbidades.
newInfo do step 1 deve ser string vazia; nos demais, descreva as novas informações liberadas (resultados, evolução horas depois, resposta ao tratamento).`;

export async function makeCase(i: GenInput) {
  if (i.complex) return ask(`${baseContext(i)}\n${COMPLEX_CASE}`, "clinical_case", caseSchema);
  return ask(
    `${baseContext(i)}\nGere UM caso clínico progressivo com paciente fictício: patient (idade, sexo, contexto), queixa principal, HDA, antecedentes, sinais vitais, exame físico e labs ("Não solicitados ainda" se não houver). Crie exatamente 3 steps: 1) hipótese diagnóstica, 2) fisiopatologia/interpretação de exame, 3) princípios gerais de manejo e mecanismo do tratamento. newInfo do step 1 deve ser string vazia; nos demais, novas informações liberadas (ex.: resultado de exames, evolução).`,
    "clinical_case",
    caseSchema,
  );
}

export function friendlyError(e: unknown): string {
  if (e instanceof GatewayError) {
    console.error("AI gateway error", e.code, e.httpStatus);
    if (e.httpStatus === 429) return "Muitos pedidos ao professor agora. Aguarde alguns segundos e tente de novo.";
    if (e.httpStatus === 402) return "Os créditos de IA acabaram. Adicione créditos para continuar.";
  } else {
    console.error(e);
  }
  return "O professor não conseguiu preparar a questão. Tente novamente.";
}
