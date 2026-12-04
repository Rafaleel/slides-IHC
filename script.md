# Speaker Script

## Slide 1 (cover)

[Antone] Olá a todos! Hoje apresentamos nosso tópico especial de Interação Humano-Computador: Acessibilidade em Plataformas de IA Generativa. [clique] Nosso grupo é composto por Antone Bilheri Salbego, Rafael da Silva Moral, Rodrigo Pfeiffer da Silva e Victor Bittencourt da Silva, tomando como referência o artigo de De Souza, Silveira e Monteiro publicado no IHC 2025.

## Slide 2 (tema-ihc)

[Antone] Antes de entrar nos dados do artigo, vale conectar o tema diretamente ao que estudamos ao longo do semestre em IHC. [clique] Na disciplina, vimos que qualidade em uso vai muito além da estética: envolve usabilidade, acessibilidade e inclusão digital, estruturadas na Web pelas diretrizes WCAG 2.2 e seus quatro princípios POUR — Perceptível, Operável, Compreensível e Robusto, tendo o nível AA como alvo prático. [clique] Também estudamos métodos de avaliação de interfaces: o artigo aplica inspeção automatizada como linha de base replicável, reconhecendo que ela complementa — e não substitui — a avaliação manual e com usuários reais.

## Slide 3 (contexto)

[Antone] Qual é o problema que motiva o estudo? Na tela estão as interfaces de hoje; a auditoria é de junho de 2025. Plataformas como ChatGPT, Microsoft Copilot, Google Gemini e Claude tornaram-se ferramentas cotidianas para estudo, trabalho e criação. [clique] Apesar dessa adoção massiva, poucos estudos verificam se essas interfaces atendem à WCAG. [clique] Quando o feixe da inspeção passa, a literatura revela barreiras graves: Acosta-Vargas et al. (2024) encontraram problemas significativos em 50 aplicações de IA; Sarangam (2024) mostrou que a maioria dos chatbots ainda carece de suporte nativo a leitores de tela; e estudos clássicos como Vigo et al. (2013) e Brajnik (2009) alertam para os limites dos verificadores automáticos. Passo agora para o Rafael apresentar o objetivo e o método.

## Slide 4 (objetivo)

[Rafael] Obrigado, Antone! Diante desse cenário, qual foi o objetivo central do artigo de De Souza, Silveira e Monteiro? [clique] O objetivo principal foi analisar comparativamente a acessibilidade das interfaces web iniciais — o primeiro ponto de contato do usuário — das quatro plataformas líderes de IA generativa: ChatGPT, Microsoft Copilot, Google Gemini e Claude, frente às diretrizes WCAG 2.1 e 2.2. [clique] Como objetivos específicos, o estudo buscou quantificar conformidades e violações, mapear a distribuição das falhas por princípio POUR e nível de severidade, e propor boas práticas objetivas de front-end para orientar desenvolvedores.

## Slide 5 (metodo)

[Rafael] Para garantir replicabilidade no curto prazo, os autores definiram um protocolo de avaliação automatizada realizado em 8 de junho de 2025. As páginas iniciais públicas dos quatro serviços foram abertas no Google Chrome 125, em desktop e zoom padrão de 100%. [clique] Cada interface foi auditada com a extensão Accessibility Insights for Web versão 2.46, que executa internamente o motor axe-core 4.10 — rodando 35 testes baseados na WCAG 2.2. [clique] Quatro métricas foram registradas: número absoluto de falhas, taxa de conformidade (testes aprovados divididos pelo total executado), distribuição pelos quatro princípios POUR e classificação de severidade do axe-core (crítica, grave, moderada ou leve). Como não houve participantes humanos e apenas páginas públicas foram analisadas, o estudo ficou isento de comitê de ética. Agora o Rodrigo apresenta os resultados.

## Slide 6 (resultados)

[Rodrigo] Obrigado, Rafael! Vamos aos principais resultados quantitativos das 118 verificações geradas nas quatro plataformas. [clique] Na Tabela 1, o Google Gemini obteve o melhor desempenho, com 92% de conformidade (24 aprovações e apenas 2 falhas). Em seguida vêm o Microsoft Copilot com 79% (27 de 34; 7 falhas) e o Claude com 77% (24 de 31; 7 falhas). O ChatGPT teve o maior número de falhas — 8 em 32 testes — ficando com 75%. [clique] Porém, o dado mais marcante está na severidade: 100% das plataformas apresentaram pelo menos uma violação crítica. No geral, 13% das falhas foram críticas, 54% graves e 33% moderadas — e 63% se concentraram nos princípios Perceptível e Operável.

## Slide 7 (violacoes)

[Rodrigo] Mas o que essas violações significam na prática para quem usa a interface? [clique] No nível crítico, pela WCAG 2.1.1 de teclado, controles essenciais como #upload-file-btn e #system-hint-button no ChatGPT simplesmente não são alcançáveis via tecla Tab, além de controles feitos com div sem semântica de botão. [clique] No princípio Perceptível, o artigo destaca um padrão recorrente: o token de cinza claro #8F8F8F usado na barra lateral do ChatGPT, nos contadores do Copilot e nos rodapés do Gemini. Aqui na tela vemos exatamente o problema: razões de 3,07:1 em Chats e 3,23:1 em texto secundário, abaixo do mínimo de 4,5:1 do nível AA. [clique] Já nas falhas graves e moderadas, aparecem saltos de foco (focus-guard 28 para 1), botões sem nome acessível (button-name), aria-expanded em div sem papel compatível e links genéricos como Learn more. Isso mostra que bibliotecas e design tokens comuns propagam barreiras de forma sistemática. Passo para o Victor.

## Slide 8 (recomendacoes)

[Victor] Obrigado, Rodrigo! As imagens são telas de hoje, não as páginas auditadas. (Se perguntarem: o 3,48:1 do Claude é medição manual do texto de exemplo em 04/12/2026; coincide com o 3,48 de outro elemento no relatório de 2025.) A boa notícia trazida pelo artigo é que a maioria dessas barreiras não exige reescrever o back-end nem os modelos de IA. [clique] Elas estão concentradas na camada de front-end: contraste de texto, ícones sem rótulo e elementos não focáveis. [clique] Ao aplicar três intervenções simples — ajustar o token de cinza para no mínimo 4,5:1, garantir aria-label ou texto visível em todo botão e ícone, e corrigir a ordem de tabulação com foco visível e tabindex 0 — elimina-se a maior parte das violações críticas e graves sem refatoração extensa.

## Slide 9 (conclusao)

[Victor] Chegando às considerações finais do artigo: [clique] Primeiro, sistemas altamente tecnológicos não garantem, por si só, interfaces inclusivas — todas as plataformas líderes violaram critérios básicos da WCAG. A correção é viável no front-end e integrar verificadores automáticos ao ciclo de desenvolvimento evita regressões. [clique] Segundo, os autores apontam três frentes para trabalhos futuros: testes assistivos manuais com leitores de tela (NVDA, JAWS, VoiceOver e TalkBack) em fluxos reais, ampliação do escopo para áreas autenticadas, modais e apps móveis, e cobertura de novos critérios da WCAG 2.2 como foco não encoberto, alvo mínimo e autenticação acessível.

## Slide 10 (licoes)

[Victor] Por fim, quais lições aprendidas nosso grupo leva deste trabalho para a prática de IHC e engenharia de software? [clique] Primeira: acessibilidade precisa entrar no projeto desde o primeiro protótipo — corrigir contraste, foco e semântica no início custa muito menos do que remediar depois. Segunda: design tokens acessíveis multiplicam inclusão em toda a interface, assim como um único token mal calibrado multiplica falhas. [clique] Terceira: ferramentas automáticas como o axe-core são um piso indispensável, mas nunca o teto — testar sem mouse e com leitores de tela é o que revela barreiras reais de interação.

## Slide 11 (referencias)

[Victor] Aqui está a referência principal em formato ABNT, acompanhada das obras-chave citadas no estudo. Muito obrigado pela atenção — ficamos à disposição para perguntas!

## Backup · Slide 12 (bk-wcag)

Slide de apoio para perguntas sobre os critérios específicos da WCAG 2.2 mencionados no artigo.

## Backup · Slide 13 (bk-evidencias)

Slide de apoio: exemplos tirados dos relatórios brutos publicados pelos autores. Atenção em perguntas: nesses relatórios a falha automática de contraste aparece no ChatGPT e no Claude; Copilot e Gemini passam na regra color-contrast, embora o texto do artigo cite o cinza #8F8F8F também neles. O relatório do Gemini também não registra falha de rótulo (button-name ou aria-label), apesar de o artigo dizer que ele repete problemas de contraste e rotulagem.
