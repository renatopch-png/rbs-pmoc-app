# Modelo de Reels RBS aprovado pelo Renato (09/12/2026)

Vídeo realista gerado no Canva (create-video, engine **h3max**, 9:16, 768p, 15 s) em **2 partes** contínuas (30 s),
com o **mesmo técnico RBS** falando para a câmera com sotaque carioca, depois montado pelo GitHub Action
(`.github/workflows/montar-reels.yml`) com textos na tela, selo RBS e cartão final de 4 s → ~34 s.

Exemplos aprovados: `reels/2026-12-faltou-luz-casa-ligada.mp4` e `reels/2026-12-camara-fria-parou.mp4`.
O Renato NÃO gostou de: personagem desenhado 2D, voz sintética, texto animado sem pessoa, e do tema
"instalação de placas solares" (já usado). Nunca repetir um tema já publicado.

## Personagem (usar sempre igual, reference_images role presenter, kind generate)
image_prompt:
"Full-body phone photo of an ordinary Brazilian man, about 35, medium-brown skin, short dark hair and short beard,
wearing a plain navy-blue polo shirt with no lettering or logos, grey work trousers, black work boots and grey work
gloves, standing relaxed on a residential sidewalk in front of a white house, whole figure and feet in frame, natural
daylight, no text anywhere."
preserve_details: pele morena média, cabelo curto escuro e barba curta (~35 anos); polo azul-marinho lisa; calça cinza;
botas pretas; luvas cinza. Em telhado/altura: capacete branco e cinto de segurança (descrever na continuity).

## Estrutura do roteiro (cada parte = 4 cenas, ~40 palavras no máximo, até 3 palavras/s)
- Parte 1: 0–3 s GANCHO com o problema do cliente (pergunta curta) · 3–8 s o técnico investiga/mede ·
  8–12 s encontra a causa / começa a solução · 12–15 s imagem de resultado SEM fala.
- Parte 2: 0–4 s prova de que resolveu · 4–8 s cuidado técnico/norma · 8–12 s convite
  ("... Chama a RBS no WhatsApp!") · 12–15 s imagem final SEM fala (reação, joinha, vista ampla).
- Um só lugar por vídeo (mesmo cenário nas 2 partes), só o técnico em cena, sem letreiros/logos/marcas,
  trilha original, sem preços, percentuais de economia ou depoimentos inventados. Conteúdo tecnicamente correto
  (NBR 5410, NBR 16690, Lei 13.589/2018 PMOC, Lei 14.300, Light).

## Textos na tela (make_job.py)
6 legendas curtas (1–2 linhas, até ~26 caracteres por linha), uma por cena falada: c1–c3 parte 1, c4–c6 parte 2.
A 1ª é o gancho em MAIÚSCULAS com destaque. Cartão final: end_title (frase de impacto) + end_sub (serviço).

## Assuntos (marcar no doc da fila quando usar; acrescentar novos quando faltar)
Já usados: Faltou luz, casa ligada (solar híbrido) · Câmara fria parou (refrigeração) · Split na sorveteria · Instalação de placas.
Próximos, alternando os serviços:
1. Disjuntor desarmando (elétrica: quadro antigo → quadro novo com DR e DPS, circuito exclusivo, NBR 5410)
2. Ar pingando na sala (climatização: dreno entupido → desentupir, higienizar com bolsa coletora)
3. Conta da Light alta (solar on-grid: créditos de energia, medidor bidirecional, homologação na Light)
4. Ar não gela mais (vazamento de gás: teste com nitrogênio, vácuo, carga pelo peso)
5. PMOC na academia/clínica (Lei 13.589/2018: plano, registros, filtros, qualidade do ar)
6. Tomada esquentando (elétrica: fio subdimensionado, troca de cabo e tomada 20 A, aperto de conexões)
7. Balcão refrigerado do mercado (refrigeração: temperatura instável, limpeza do condensador, ajuste do controlador)
8. Placas solares sujas (manutenção solar: inspeção, limpeza correta, conferência do inversor, sem prometer %)
9. Split fazendo barulho (climatização: suporte solto, coxins, ventilador desbalanceado)
10. Aumento de carga na Light (elétrica: padrão novo, ramal, disjuntor geral, projeto e ART)
11. Inversor solar em alarme (solar: diagnóstico, isolação, reset correto, sistema gerando de novo)
12. VRF no escritório (climatização comercial: várias salas, controle individual, manutenção preventiva)
