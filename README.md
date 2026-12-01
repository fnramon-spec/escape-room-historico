# Escape Room Histórico — O Arquivo Secreto

Jogo educativo de investigação histórica sobre a Segunda Guerra Mundial (1939–1945).

## Estado do projeto
Versão em integração com Firebase. A autenticação anônima e a estrutura de salas compartilhadas foram implementadas; a configuração das regras do Realtime Database no Console e os testes em dispositivos reais ainda são necessários.

## Como executar
Publique o projeto em um servidor HTTPS (por exemplo, GitHub Pages ou Firebase Hosting). Também é possível executar localmente com um servidor de desenvolvimento, como Live Server. Abrir o arquivo diretamente por `file://` não é recomendado porque o jogo utiliza módulos JavaScript.

## Experiência
- Painel do professor para criar uma sala com código, duração e equipes.
- Entrada dos estudantes por código da sala e seleção de equipe.
- Sincronização em tempo real das respostas e do progresso pelo Firebase Realtime Database.
- Autenticação anônima para evitar cadastro de estudantes.
- Cinco desafios históricos, dicas, pontuação e cronômetro.
- Resposta discursiva enviada como pendente, com aprovação manual no painel do professor.
- Exportação dos resultados em CSV.

## Configuração Firebase
1. Ative o provedor **Authentication → Sign-in method → Anonymous**.
2. Crie o Realtime Database.
3. Copie o conteúdo de `database.rules.json` para a aba **Realtime Database → Rules** e publique as regras.
4. Confira os dados de configuração em `js/firebase.js` antes de publicar o jogo.
5. Publique em HTTPS.

O código usa Firebase Web SDK 13.4.0 por módulos CDN. Não são necessárias dependências npm.

## Estrutura
- `index.html`: interface principal.
- `css/style.css`: identidade visual e responsividade.
- `js/firebase.js`: inicialização do Firebase e autenticação.
- `js/room-service.js`: operações de salas, equipes e sincronização.
- `js/app.js`: interface, desafios, progresso e avaliação.
- `data/missions.js`: conteúdo dos desafios.

## Limitações e próximos passos
- A validação das respostas objetivas ainda acontece no navegador. Para impedir adulteração deliberada das respostas, será necessário migrar a validação para uma Cloud Function ou backend confiável.
- A autenticação anônima identifica um navegador/dispositivo; não equivale a uma conta verificada de professor.
- O modo offline com sincronização posterior, recuperação de salas pelo professor e encerramento administrativo da partida ainda precisam ser desenvolvidos.
- Testar as regras e a experiência em múltiplos dispositivos antes de usar em sala de aula.

## Missão
**O Arquivo Secreto: A Última Mensagem.** Os textos apresentados como documentos de arquivo são materiais didáticos simulados, não documentos históricos autênticos.

## Uso pedagógico
O professor deve contextualizar a atividade e conduzir a discussão final. O jogo é um recurso didático e não substitui a análise crítica de fontes históricas.
