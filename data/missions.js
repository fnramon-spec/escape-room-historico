export const mission = {
  title: "O Arquivo Secreto: A Última Mensagem",
  durationMinutes: 40,
  challenges: [
    {
      id: 1, title: "O início da guerra", category: "1939 · EUROPA", type: "choice",
      intro: "Um telegrama chegou à central de inteligência. A equipe precisa identificar o acontecimento que marcou o início da Segunda Guerra Mundial na Europa.",
      evidenceTitle: "DOCUMENTO 01 · RELATÓRIO DE FRONTEIRA",
      evidence: "“Na madrugada de 1º de setembro de 1939, forças alemãs atravessaram a fronteira polonesa. Dois dias depois, Reino Unido e França declararam guerra à Alemanha.”",
      note: "Documento didático simulado, elaborado para esta atividade.",
      question: "Qual acontecimento é descrito no relatório?",
      options: ["A invasão da Polônia pela Alemanha.", "O ataque japonês a Pearl Harbor.", "O desembarque aliado na Normandia.", "A rendição alemã em Berlim."],
      answer: 0,
      hints: ["Observe a data: setembro de 1939.", "O país invadido foi a Polônia."]
    },
    {
      id: 2, title: "A operação decisiva", category: "1944 · NORMANDIA", type: "choice",
      intro: "Uma fotografia aérea mostra embarcações e tropas atravessando o Canal da Mancha. Descubra a operação registrada.",
      evidenceTitle: "DOCUMENTO 02 · NOTA OPERACIONAL",
      evidence: "“Em 6 de junho de 1944, forças aliadas desembarcaram nas praias da Normandia, no norte da França, abrindo uma frente de combate no oeste europeu ocupado pela Alemanha nazista.”",
      note: "Texto didático simulado; a data e o acontecimento são históricos.",
      question: "Como ficou conhecido o desembarque aliado de 6 de junho de 1944?",
      options: ["Operação Barbarossa.", "Dia D (desembarques da Normandia).", "Batalha da Inglaterra.", "Operação Leão-Marinho."],
      answer: 1,
      hints: ["A operação ocorreu no litoral francês.", "O nome mais conhecido é Dia D."]
    },
    {
      id: 3, title: "Marcas da guerra", category: "1939–1945 · SOCIEDADE", type: "match",
      intro: "O arquivo contém quatro registros sobre os impactos da guerra. Relacione cada situação à consequência histórica correspondente.",
      evidenceTitle: "DOCUMENTO 03 · QUADRO DE IMPACTOS",
      evidence: "“Cidades foram destruídas; indústrias passaram a produzir armamentos; milhões de pessoas foram deslocadas; populações foram perseguidas pelo regime nazista.”",
      note: "Síntese didática de processos históricos reais.",
      question: "Selecione a consequência correta para cada situação.",
      pairs: [
        ["Destruição de cidades e infraestrutura", "Devastação material"],
        ["Fábricas convertidas para produzir armamentos", "Economia de guerra"],
        ["Famílias obrigadas a deixar suas casas", "Deslocamento populacional"],
        ["Perseguição sistemática de judeus e outros grupos", "Holocausto e genocídio nazista"]
      ],
      options: ["Devastação material", "Economia de guerra", "Deslocamento populacional", "Holocausto e genocídio nazista"],
      answer: [0,1,2,3],
      hints: ["Pense na diferença entre danos materiais, produção industrial e consequências humanas.", "O genocídio promovido pelo regime nazista ficou conhecido como Holocausto."]
    },
    {
      id: 4, title: "O código cronológico", category: "1939–1945 · CRONOLOGIA", type: "choice",
      intro: "Três cartões foram encontrados fora de ordem. Organize os acontecimentos do mais antigo para o mais recente e descubra o código.",
      evidenceTitle: "DOCUMENTO 04 · CARTÕES DE DATA",
      evidence: "CARTÃO 1 — Desembarque aliado na Normandia (1944).\nCARTÃO 2 — Rendição alemã (1945).\nCARTÃO 3 — Invasão da Polônia (1939).",
      note: "Os cartões são uma representação didática.",
      question: "Qual sequência numérica coloca os cartões em ordem cronológica?",
      options: ["1 – 2 – 3", "2 – 3 – 1", "3 – 1 – 2", "3 – 2 – 1"],
      answer: 2,
      hints: ["Comece pelo acontecimento de 1939.", "A sequência correta é invasão da Polônia, Dia D e rendição alemã."]
    },
    {
      id: 5, title: "A última mensagem", category: "ANÁLISE · INTERPRETAÇÃO", type: "text",
      intro: "A última mensagem não contém uma senha. Ela exige uma interpretação histórica. A equipe deve demonstrar por que a guerra não ficou restrita a um único país ou continente.",
      evidenceTitle: "DOCUMENTO 05 · MENSAGEM INTERCEPTADA",
      evidence: "“O conflito atravessou fronteiras e oceanos. Mobilizou soldados, trabalhadores, indústrias e populações civis. Seus efeitos foram sentidos muito além dos campos de batalha.”",
      note: "Mensagem ficcional criada para a missão.",
      question: "Explique por que a Segunda Guerra Mundial pode ser considerada um conflito global. Apresente pelo menos dois elementos históricos em sua resposta.",
      rubric: "A resposta deve mencionar pelo menos dois elementos, como frentes de combate em diferentes regiões/continentes, participação de vários países, mobilização econômica e industrial, impactos sobre civis ou consequências políticas e territoriais.",
      hints: ["Pense em onde ocorreram os combates e quais países participaram.", "Considere também a mobilização da economia e os impactos sobre a população civil."]
    }
  ]
};
