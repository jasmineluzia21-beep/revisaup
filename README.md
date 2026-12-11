# RevisaÍ

# CRIE UM JOGO DE REVISÃO MÉDICA GAMIFICADO — ROTA DO CICLO CLÍNICO

Desenvolva um jogo interativo de revisão de Medicina, inspirado em jogos RPG educacionais, com visual agradável, intuitivo e funcionamento em computador e celular.

O jogador é um estudante de Medicina que precisa dominar os conhecimentos fundamentais para ingressar no ciclo clínico.

## 1. FUNCIONAMENTO

A IA deverá gerar questões de múltipla escolha, situações-problema e casos clínicos progressivos.

Cada questão deve apresentar quatro alternativas. Após a resposta:

- Se acertar, ganhar pontos e experiência (XP).
- Se errar, explicar por que a resposta está incorreta, apresentar a alternativa correta e ensinar o mecanismo por trás da resposta.
- Registrar os assuntos em que o jogador apresenta dificuldade.
- Reapresentar questões semelhantes posteriormente, até consolidar o aprendizado.
- Aumentar ou diminuir a dificuldade conforme o desempenho.

As explicações devem ser didáticas, objetivas e fundamentadas em livros médicos, diretrizes e protocolos atualizados.

## 2. SISTEMA DE PONTUAÇÃO

- Questão correta: +10 pontos.
- Acerto consecutivo: bônus de experiência.
- Caso clínico resolvido: +30 pontos.
- Missão concluída: recompensa especial.
- Revisão de um assunto anteriormente errado: bônus de recuperação.

Criar níveis de experiência, conquistas, medalhas e evolução do jogador.

Não retirar pontos por erros. O objetivo é estimular a aprendizagem.

## 3. MAPA DO JOGO

Criar um pequeno universo médico com locais desbloqueáveis:

- UBS: atendimento, anamnese e condições prevalentes.
- Hospital: casos clínicos e raciocínio diagnóstico.
- Laboratório: interpretação de exames.
- Farmácia: farmacologia e mecanismos de ação.
- Biblioteca: desafios teóricos e revisão de fundamentos.
- Emergência: casos integrados com maior dificuldade.

Cada local deverá apresentar missões e desafios específicos.

## 4. CONTEÚDOS PRIORITÁRIOS

Concentrar a maior parte das questões nos assuntos mais frequentes e importantes para a formação médica:

**Clínica médica e doenças prevalentes:**
- Diabetes mellitus tipo 2 (DM2).
- Hipertensão arterial sistêmica (HAS).
- DPOC.
- Asma.
- Dislipidemia.
- Obesidade e síndrome metabólica.
- Doença renal crônica.
- Insuficiência cardíaca.
- Doença arterial coronariana e infarto.
- Acidente vascular cerebral.
- Pneumonia.
- Tuberculose.
- Anemias.
- Hipotireoidismo e hipertireoidismo.
- Infecção urinária.
- Sepse.
- Gastrite e doença ulcerosa péptica.
- Doença do refluxo gastroesofágico.

**Saúde da mulher e da criança:**
- Pré-natal.
- Diabetes gestacional.
- Pré-eclâmpsia.
- Parto e puerpério.
- Puericultura.
- Crescimento e desenvolvimento.
- Aleitamento materno.
- Imunização.
- Doenças prevalentes da infância.

**Fundamentos que precisam ser integrados:**
- Anatomia e fisiologia.
- Bioquímica e metabolismo.
- Imunologia.
- Microbiologia e parasitologia.
- Patologia e fisiopatologia.
- Farmacologia.
- Epidemiologia.
- Semiologia.
- Interpretação de exames laboratoriais.

Não cobrar apenas diagnósticos e tratamentos. Cobrar principalmente os mecanismos fisiológicos, fisiopatológicos e farmacológicos que explicam cada doença.

## 5. CASOS CLÍNICOS

Criar pacientes fictícios com:
- Idade e contexto clínico.
- Queixa principal.
- História da doença atual.
- Antecedentes relevantes.
- Sinais vitais.
- Exame físico.
- Exames laboratoriais, quando necessários.

O jogador deverá responder perguntas sobre hipóteses diagnósticas, fisiopatologia, interpretação dos exames e princípios gerais de manejo.

Apresentar os casos progressivamente, liberando novas informações conforme o jogador responde.

## 6. INTELIGÊNCIA ARTIFICIAL COMO PROFESSOR

A IA deverá funcionar como um professor particular de Medicina.

Ao errar uma questão, explicar:
1. Qual era o conceito avaliado.
2. Por que a resposta escolhida estava incorreta.
3. Qual é a resposta correta.
4. Qual mecanismo explica a resposta.
5. O que precisa ser memorizado.
6. Como esse conhecimento aparece na prática médica.

Manter um relatório dos pontos fracos do jogador e criar revisões personalizadas.

## 7. PAINEL DE DESEMPENHO

Apresentar:
- Pontuação total.
- Nível atual.
- Quantidade de questões respondidas.
- Taxa de acertos.
- Assuntos dominados.
- Assuntos que precisam de revisão.
- Sequência de acertos.
- Histórico de evolução.

## 8. REFERÊNCIAS CIENTÍFICAS

Fundamentar as questões e explicações em:
- Ministério da Saúde e PCDTs.
- Diretrizes das sociedades médicas brasileiras.
- OMS e OPAS.
- PubMed.
- Guyton, Robbins, Katzung, Harrison e demais livros-texto pertinentes.

Priorizar protocolos brasileiros vigentes quando aplicáveis. Indicar a fonte e a data de atualização de cada conteúdo. Não inventar recomendações ou referências.

## 9. DESIGN

Criar uma interface semelhante a um jogo RPG educacional, com:
- Mapa interativo.
- Personagem do jogador.
- Locais desbloqueáveis.
- Missões.
- Barra de experiência.
- Moedas e recompensas.
- Cartões de questões.
- Animações discretas de acerto e evolução.
- Painel de progresso.

Usar identidade visual agradável, organizada e intuitiva, sem excesso de informações na tela.

## OBJETIVO PRINCIPAL

Criar uma experiência em que cada sessão de jogo represente uma oportunidade de revisar Medicina, consolidar os fundamentos do ciclo básico e desenvolver raciocínio clínico.

O jogo deverá priorizar a aprendizagem e a explicação dos erros, não apenas a competição por pontuação.

Começar com uma missão introdutória sobre Diabetes Mellitus tipo 2 e, posteriormente, liberar os demais conteúdos progressivamente.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://revisaup.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8426fbc0-4000-4d93-a32d-574976eea02c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
