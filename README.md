# Escape Room Histórico — O Arquivo Secreto

Jogo educativo de investigação histórica sobre a Segunda Guerra Mundial (1939–1945).

## Estado do projeto
Primeira estrutura funcional em desenvolvimento. Esta versão roda localmente em um navegador e salva o progresso no próprio dispositivo. A sincronização entre dispositivos e o modo offline com sincronização em rede serão etapas posteriores.

## Como executar
Abra `index.html` em um navegador moderno. Para melhor compatibilidade com módulos JavaScript, execute por um servidor local simples (por exemplo, a extensão Live Server do VS Code).

## Experiência
- Painel do professor para criar uma sala, definir equipes e acompanhar resultados neste dispositivo.
- Área dos estudantes para escolher uma equipe, consultar os documentos e responder aos desafios.
- Cinco desafios históricos, dicas, pontuação e cronômetro de 40 minutos.
- Salvamento local automático e possibilidade de reiniciar a missão.

## Missão
**O Arquivo Secreto: A Última Mensagem.** As equipes investigam pistas relacionadas à Segunda Guerra Mundial. Os textos apresentados como documentos de arquivo são materiais didáticos simulados, não documentos históricos autênticos.

## Estrutura
- `index.html`: interface principal.
- `css/style.css`: identidade visual e responsividade.
- `js/app.js`: navegação, estado, equipes e pontuação.
- `data/missions.js`: desafios, respostas e dicas.

## Próximas etapas
1. Refinar a experiência em celular e no projetor.
2. Implementar sincronização multi-dispositivo com Firebase.
3. Implementar modo PWA e cache offline.
4. Validar a experiência em sala de aula e revisar dificuldade/acessibilidade.

## Uso pedagógico
O professor deve contextualizar a atividade e conduzir a discussão final. O jogo é um recurso didático e não substitui a análise crítica de fontes históricas.
