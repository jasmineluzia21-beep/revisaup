import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";

const sourceSchema = {
  type: "object",
  additionalProperties: false,
  required: ["sourceId", "section", "quote", "supports"],
  properties: {
    sourceId: { type: "string" },
    section: { type: "string" },
    quote: { type: "string" },
    supports: { type: "string" },
  },
} as const;

const questionSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "topic",
    "subtopic",
    "stem",
    "options",
    "correctIndex",
    "optionNotes",
    "explanation",
    "sources",
    "discipline",
    "difficulty",
    "objective",
    "category",
    "context",
  ],
  properties: {
    discipline: { type: "string" },
    difficulty: { type: "integer" },
    objective: { type: "string" },
    category: { type: "string", enum: ["fundamental", "clinical"] },
    context: { type: "string" },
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
      items: sourceSchema,
    },
  },
} as const;

const caseSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "title",
    "patient",
    "chiefComplaint",
    "hpi",
    "history",
    "vitals",
    "exam",
    "labs",
    "steps",
  ],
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
- sources: apenas documentos originais fornecidos neste pedido, com sourceId e trecho literal. Nunca invente diretriz, recomendação, número, página ou referência. Se o documento não sustentar o conceito, não complete com suposições.
- Informe discipline, difficulty, objective, category (fundamental ou clinical) e context (SUS, hospitalar ou internacional). Pacientes fictícios exclusivamente educacionais, sem substituir supervisão profissional.
- Seja objetivo: enunciado de até 90 palavras, explicações curtas e claras.`;

function difficultyText(d: number): string {
  return d <= 1
    ? "básica (ciclo básico)"
    : d === 2
      ? "intermediária"
      : "avançada (integração de conceitos)";
}

function extractText(res: unknown): string {
  const r = res as {
    output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
  };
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
    text: {
      format: {
        type: "json_schema",
        name,
        schema: schema as Record<string, unknown>,
        strict: true,
      },
    },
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
  const avoid = i.avoid.length
    ? `\nNão repita estes enunciados recentes: ${i.avoid.slice(-6).join(" | ")}`
    : "";
  return `Cenário: ${i.focus}. Assunto: ${i.topic}. Dificuldade: ${difficultyText(i.difficulty)}.${review}${avoid}`;
}

export async function makeQuestion(i: GenInput) {
  const { groundedGeneration } = await import("./science/generation.server");
  return groundedGeneration(
    `${baseContext(i)}\nGere UMA questão de múltipla escolha (pode ser situação-problema curta).`,
    "question",
    questionSchema,
    i.topic,
    ask,
  );
}

const COMPLEX_CASE = `Gere UM caso clínico COMPLEXO de emergência, integrado e de alta dificuldade, com paciente fictício que tem pelo menos 2 comorbidades relevantes que interagem com o quadro agudo (ex.: DM2 + DRC, IC + DPOC, gestante com hipertensão). Preencha patient, queixa principal, HDA, antecedentes (com medicações em uso), sinais vitais com instabilidade, exame físico e labs ("Aguardando resultados" se ainda não houver). Crie exatamente 5 steps, cada um com uma pergunta sobre MECANISMO:
1) avaliação inicial/prioridade (ABCDE, gravidade) e o mecanismo fisiológico da instabilidade;
2) hipótese diagnóstica principal frente aos diferenciais;
3) interpretação de exames liberados (gasometria, eletrólitos, ECG, imagem) e a fisiopatologia que os explica;
4) uma complicação ou reviravolta na evolução (piora, efeito adverso de fármaco, interação com a comorbidade) e seu mecanismo;
5) princípios do manejo e mecanismo de ação do tratamento, considerando as comorbidades.
newInfo do step 1 deve ser string vazia; nos demais, descreva as novas informações liberadas (resultados, evolução horas depois, resposta ao tratamento).`;

export async function makeCase(i: GenInput) {
  const { groundedGeneration } = await import("./science/generation.server");
  if (i.complex)
    return groundedGeneration(
      `${baseContext(i)}\n${COMPLEX_CASE}`,
      "clinical_case",
      caseSchema,
      i.topic,
      ask,
    );
  return groundedGeneration(
    `${baseContext(i)}\nGere UM caso clínico progressivo com paciente fictício: patient (idade, sexo, contexto), queixa principal, HDA, antecedentes, sinais vitais, exame físico e labs ("Não solicitados ainda" se não houver). Crie exatamente 3 steps: 1) hipótese diagnóstica, 2) fisiopatologia/interpretação de exame, 3) princípios gerais de manejo e mecanismo do tratamento. newInfo do step 1 deve ser string vazia; nos demais, novas informações liberadas (ex.: resultado de exames, evolução).`,
    "clinical_case",
    caseSchema,
    i.topic,
    ask,
  );
}

export function friendlyError(e: unknown): string {
  if (
    e instanceof Error &&
    e.message === "Não encontrei fundamentação documental suficiente para validar esta questão."
  )
    return e.message;
  if (e instanceof GatewayError) {
    console.error("AI gateway error", e.code, e.httpStatus);
    if (e.httpStatus === 429)
      return "Muitos pedidos ao professor agora. Aguarde alguns segundos e tente de novo.";
    if (e.httpStatus === 402)
      return "Os créditos de IA acabaram. Adicione créditos para continuar.";
  } else {
    console.error(e);
  }
  return "O professor não conseguiu preparar a questão. Tente novamente.";
}

const reviewSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "summary", "sections", "memorize", "sources"],
  properties: {
    title: { type: "string" },
    summary: { type: "string" },
    sections: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["heading", "body"],
        properties: { heading: { type: "string" }, body: { type: "string" } },
      },
    },
    memorize: { type: "array", items: { type: "string" } },
    sources: {
      type: "array",
      items: sourceSchema,
    },
  },
} as const;

export async function makeReview(topic: string) {
  const { groundedGeneration } = await import("./science/generation.server");
  return groundedGeneration(
    `Escreva uma PÁGINA DE REVISÃO detalhada sobre "${topic}" para estudante que vai entrar no ciclo clínico. Ignore o limite de tamanho das questões: aqui as explicações devem ser completas (cada seção com 120-250 palavras, parágrafos separados por \\n).
summary: 2-3 frases com a ideia central.
sections, nesta ordem (adapte o título se o assunto for um fundamento ou exame):
1) "Fisiologia normal" – como o sistema funciona normalmente;
2) "Fisiopatologia" – a cadeia de mecanismos que leva à doença/alteração, passo a passo;
3) "Manifestações explicadas pelo mecanismo" – cada sinal/sintoma ligado à sua causa;
4) "Exames e o porquê das alterações" – critérios atuais apenas se você tiver certeza;
5) "Farmacologia: mecanismos de ação" – classes principais, alvo e efeito adverso por mecanismo;
6) "Na prática clínica" – como isso aparece no atendimento.
memorize: 4-6 pontos curtos.
sources: somente os documentos fornecidos, indicando sourceId, Página N e seção real, trecho literal e parte da explicação sustentada. Não invente referências e não extrapole o que os documentos sustentam.`,
    "review_page",
    reviewSchema,
    topic,
    ask,
  );
}
