# Speaker Script

## Slide 1 (cover)

[Participante 1] O nosso trabalho trata de acessibilidade em plataformas de IA generativa, tomando como base o estudo comparativo de De Souza, Silveira e Monteiro publicado no IHC 2025. A pergunta que guia a apresentação é direta: ferramentas que milhões de pessoas usam todos os dias realmente funcionam para quem tem alguma deficiência? [clique] Aqui estão os quatro integrantes do grupo, e ao lado já dá para ver a diferença entre uma interface que chega com contraste baixo e o mesmo chat ajustado para o padrão mínimo da WCAG.

## Slide 2 (tema-ihc)

[Participante 1] Esse tema se conecta diretamente com o que vimos ao longo do semestre em IHC: qualidade em uso não é só interface bonita, envolve usabilidade, acessibilidade e inclusão digital. [clique] Na web, a referência prática é a WCAG 2.2, organizada nos quatro princípios POUR — Perceptível, Operável, Compreensível e Robusto — tendo o nível AA como meta comum. Cada ponto no chat ilustrativo mostra onde isso aparece na prática: contraste legível, navegação inteira por teclado com foco visível, textos e links claros e HTML/ARIA que leitores de tela consigam interpretar. [clique] Outro ponto da disciplina é avaliação de interfaces: o artigo usa inspeção automatizada como linha de base rápida e replicável, mas deixando claro que ela não substitui testes manuais nem avaliação com usuários reais.

## Slide 3 (contexto)

[Participante 1] ChatGPT, Microsoft Copilot, Google Gemini e Claude viraram ferramentas do dia a dia para estudar, programar e trabalhar. Na tela aparecem cópias de 2025 dessas quatro páginas guardadas no Internet Archive. [clique] O problema é que, mesmo com essa adoção gigante, poucas auditorias verificam se as próprias interfaces das IAs seguem a WCAG 2.2 — muitas vezes assume-se que tecnologia de ponta já nasce inclusiva. [clique] Quando o feixe de inspeção passa e revela as telas atuais, a literatura mostra que não é bem assim: Acosta-Vargas et al. em 2024 acharam barreiras sérias em 50 aplicações de IA; Sarangam em 2024 mostrou que a maioria dos chatbots ainda não tem suporte nativo adequado a leitores de tela; e Vigo et al. e Brajnik já alertavam que verificadores automáticos têm limites e precisam ser lidos com critério.

## Slide 4 (objetivo)

[Participante 2] Com esse problema em mente, o objetivo do artigo é fazer uma análise comparativa da acessibilidade das quatro plataformas de IA generativa mais populares. [clique] Os autores focaram nas páginas iniciais públicas — o primeiro ponto de contato de qualquer pessoa com ChatGPT, Microsoft Copilot, Google Gemini e Claude — avaliando o quanto elas aderem às diretrizes WCAG 2.1 e 2.2. [clique] Na prática, o estudo busca responder três perguntas: qual é o nível mínimo de conformidade automática de cada ferramenta, em quais princípios POUR e níveis de gravidade as falhas se concentram, e quais ajustes imediatos no front-end resolvem a maior parte dessas barreiras.

## Slide 5 (metodo)

[Participante 2] Para que o estudo fosse objetivo e fácil de replicar, os autores montaram um protocolo padronizado em 8 de junho de 2025. As páginas iniciais públicas dos quatro serviços foram abertas no mesmo ambiente: Google Chrome 125, em desktop, com zoom padrão em 100%. [clique] Sobre cada página foi rodada a extensão Accessibility Insights for Web na versão 2.46, que usa internamente o motor axe-core 4.10 para executar 35 verificações automáticas baseadas na WCAG 2.2. [clique] A partir dos relatórios gerados, foram registradas quatro métricas: o número absoluto de falhas por página, a taxa de conformidade — testes aprovados divididos pelo total analisado —, a distribuição das falhas pelos quatro princípios POUR e a severidade atribuída pelo axe-core, que vai de leve até crítica. Como só foram analisadas páginas públicas sem participantes humanos nem dados pessoais, o estudo ficou isento de comitê de ética.

## Slide 6 (resultados)

[Participante 3] No total, a auditoria gerou 118 verificações somando as quatro plataformas, e aqui temos o resumo direto da Tabela 1 junto com os recortes das barras dos relatórios originais. [clique] O Google Gemini teve o melhor índice, com 92% de conformidade: 24 testes aprovados e apenas 2 falhas em 26 analisados. Depois aparecem o Microsoft Copilot com 79% (27 aprovados e 7 falhas em 34) e o Claude com 77% (24 aprovados e 7 falhas em 31). O ChatGPT ficou por último com 75%, somando 8 falhas em 32 testes. [clique] Mas o número mais importante não é o ranking, e sim a gravidade: todas as quatro plataformas — 100% delas — apresentaram pelo menos uma violação crítica. No conjunto geral, 13% das falhas foram críticas, 54% graves e 33% moderadas, com cerca de 63% concentradas nos princípios Perceptível e Operável.

## Slide 7 (violacoes)

[Participante 3] Saindo dos números e olhando para o que realmente trava quem usa a interface, duas grandes famílias de problemas se repetem entre os serviços. [clique] Na severidade crítica, pela WCAG 2.1.1 de teclado, controles essenciais como o botão de anexar arquivo (#upload-file-btn) e o #system-hint-button no ChatGPT simplesmente não podiam ser alcançados com a tecla Tab, além de ações implementadas em div sem semântica de botão. Para quem navega sem mouse, isso bloqueia tarefas básicas. [clique] No princípio Perceptível, aparece o problema de contraste: o tom de cinza claro #8F8F8F surgiu na barra lateral do ChatGPT, em contadores do Copilot e em rodapés do Gemini. A comparação mostra na prática o quanto 3,07:1 em Chats e 3,23:1 em texto secundário ficam abaixo do mínimo de 4,5:1 — e como o #727272 sugerido pelo axe já resolve. [clique] Por fim, nas falhas graves e moderadas, surgem saltos na ordem de tabulação (focus-guard 28 para 1), botões sem nome acessível para leitores de tela, aria-expanded colocado em div sem papel compatível e links genéricos como Learn more. Até o Gemini, que liderou com 92%, repetiu padrões parecidos, mostrando que design tokens e bibliotecas compartilhadas espalham falhas de forma sistêmica.

## Slide 8 (recomendacoes)

[Participante 4] A parte mais prática do artigo é mostrar que corrigir a maioria dessas falhas não exige mexer no back-end nem nos modelos de IA — são ajustes diretos no front-end. Nos cartões aparecem primeiro evidências de 2025. [clique] Os três problemas principais são exatamente os que vimos: texto secundário em cinza fraco, ícones sem rótulo acessível e elementos interativos feitos em div fora da ordem de tabulação. [clique] Quando o feixe passa, vemos exemplos de como isso fica corrigido hoje e quais são as três ações imediatas propostas pelos autores: trocar o cinza por uma cor com contraste de pelo menos 4,5:1, colocar aria-label ou texto visível em todo botão e ícone, e corrigir a navegação por teclado com botões nativos, foco visível e tabindex 0.

## Slide 9 (conclusao)

[Participante 4] Nas considerações finais, o recado central do estudo é claro. [clique] Alta sofisticação tecnológica não garante inclusão por si só: todas as plataformas líderes falharam em requisitos básicos de contraste e teclado. Ao mesmo tempo, como as correções são pontuais no front-end, colocar verificações automáticas na rotina de desenvolvimento ajuda a evitar regressões desde o início. [clique] Como próximos passos, os autores propõem ir além da automação: fazer testes manuais só com teclado e com leitores de tela como NVDA, JAWS, VoiceOver e TalkBack em fluxos reais; ampliar a auditoria para páginas autenticadas, modais e aplicativos móveis; e cobrir critérios novos da WCAG 2.2, como foco não encoberto, alvo mínimo clicável e autenticação acessível.

## Slide 10 (licoes)

[Participante 4] Olhando para a nossa prática em IHC e desenvolvimento de software, tiramos três lições principais desse trabalho. [clique] Primeiro, pensar em acessibilidade desde o começo — usando HTML semântico, foco visível e rótulos claros — evita bloqueios críticos quase sem custo extra. [clique] Segundo, design tokens amplificam decisões: um único cinza mal calibrado se espalha pelo produto inteiro, mas um token acessível protege todas as telas de uma vez. [clique] E terceiro, automação é piso, não teto: ferramentas como o axe-core pegam regressões rápido, mas só navegar sem mouse e testar com usuários reais revela se a experiência funciona de verdade.

## Slide 11 (referencias)

[Participante 4] Aqui fica a referência completa do artigo em formato ABNT, junto com as principais obras citadas no estudo e os integrantes do grupo. Ficamos à disposição para perguntas.

## Backup · Slide 12 (bk-wcag)

Slide de apoio para perguntas sobre os critérios específicos da WCAG 2.2 mencionados no artigo.

## Backup · Slide 13 (bk-evidencias)

Slide de apoio: exemplos tirados dos relatórios brutos publicados pelos autores. Atenção em perguntas: nesses relatórios a falha automática de contraste aparece no ChatGPT e no Claude; Copilot e Gemini passam na regra color-contrast, embora o texto do artigo cite o cinza #8F8F8F também neles. O relatório do Gemini também não registra falha de rótulo (button-name ou aria-label), apesar de o artigo dizer que ele repete problemas de contraste e rotulagem.
