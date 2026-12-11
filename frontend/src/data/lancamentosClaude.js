// Lançamentos que o Claude deixa prontos: entram sozinhos no banco quando o
// administrador abre o app (mesmo formato do lançamento por link /importar).
// O id de cada um impede lançar duas vezes.
export const LANCAMENTOS_CLAUDE = [
  {
    "id": "roberta-aumento-carga-2026-11-24",
    "cliente": {
      "nome": "Roberta",
      "endereco": "Rua Capitão Ferreira — Rio de Janeiro/RJ",
      "contato": "Roberta"
    },
    "orcamento": {
      "status": "Aprovado",
      "objeto": "Aumento de carga monofásico 127 V (Light) — adequação do padrão de entrada, novo alimentador até o QDL, QDL com disjuntores, circuito do chuveiro e tomadas da cozinha, com cabos aparentes fixados na madeira do telhado.",
      "escopo": "Aumento de carga monofásico 127 V (Light), com fornecimento de materiais e mão de obra, conforme planta anexa.",
      "descricaoDetalhada": "2.1 Padrão de entrada: disjuntor geral 63 A, cabo 16 mm² até o poste (10 m) e ligação ao aterramento existente.\n2.2 Alimentador poste → QDL: cabo 16 mm² (fase e neutro), 30 m, aparente e fixado na madeira do telhado.\n2.3 QDL: QDL de sobrepor 6 a 8 posições, com os disjuntores dos novos circuitos e remanejamento dos existentes.\n2.4 Circuitos: chuveiro 127 V / 5.500 W em cabinho 10 mm² + disjuntor 50 A; cozinha em cabinho 6 mm² + disjuntor 20 A + 3 tomadas 20 A; testes finais e medição de tensão.",
      "itens": [
        {
          "descricao": "Cabo flexível 16 mm² — fase + neutro (T2: poste → QDL)",
          "tipo": "Material",
          "qtd": 35,
          "unidade": "m",
          "valorUnit": 11.5
        },
        {
          "descricao": "Cabo flexível 16 mm² (T1: padrão → poste)",
          "tipo": "Material",
          "qtd": 15,
          "unidade": "m",
          "valorUnit": 19.9
        },
        {
          "descricao": "Cabinho flexível 750 V 10 mm² (chuveiro)",
          "tipo": "Material",
          "qtd": 20,
          "unidade": "m",
          "valorUnit": 13
        },
        {
          "descricao": "Cabinho flexível 750 V 6 mm² — preto, azul e verde (cozinha, 3 × 5 m)",
          "tipo": "Material",
          "qtd": 15,
          "unidade": "m",
          "valorUnit": 7.5
        },
        {
          "descricao": "Conector de derivação 16 mm²",
          "tipo": "Material",
          "qtd": 6,
          "unidade": "pç",
          "valorUnit": 9.9
        },
        {
          "descricao": "Disjuntor geral 1P 63 A (padrão de entrada)",
          "tipo": "Material",
          "qtd": 1,
          "unidade": "pç",
          "valorUnit": 55
        },
        {
          "descricao": "Disjuntor DIN 1P 50 A (chuveiro)",
          "tipo": "Material",
          "qtd": 1,
          "unidade": "pç",
          "valorUnit": 32
        },
        {
          "descricao": "Disjuntor DIN 1P 20 A (cozinha)",
          "tipo": "Material",
          "qtd": 1,
          "unidade": "pç",
          "valorUnit": 18
        },
        {
          "descricao": "QDL de sobrepor 6 a 8 posições (DIN) c/ barramentos de neutro e terra",
          "tipo": "Material",
          "qtd": 1,
          "unidade": "pç",
          "valorUnit": 75
        },
        {
          "descricao": "Tomadas 2P+T 20 A c/ caixa de sobrepor (cozinha)",
          "tipo": "Material",
          "qtd": 3,
          "unidade": "pç",
          "valorUnit": 35
        },
        {
          "descricao": "Chuveiro elétrico Lorenzetti Advanced Multitemperatura 127 V / 5.500 W (ou similar)",
          "tipo": "Material",
          "qtd": 1,
          "unidade": "pç",
          "valorUnit": 189.9
        },
        {
          "descricao": "Mão de obra completa (global): adequação do padrão de entrada e lançamento T1; lançamento T2 fixado na estrutura de madeira do telhado; montagem do QDL e remanejamento dos circuitos existentes; circuitos do chuveiro e da cozinha; instalação do chuveiro e das 3 tomadas; testes finais; pedido de aumento de carga na Light e emissão de TRT",
          "tipo": "Mão de Obra",
          "qtd": 1,
          "unidade": "vb",
          "valorUnit": 1000
        }
      ],
      "validadeDias": 15,
      "prazoExecucao": "2 a 3 dias úteis após a aprovação e a chegada dos materiais",
      "condicoesPagamento": "50% na aprovação (compra de materiais) e 50% na conclusão — PIX, transferência ou cartão (acréscimo da operadora)",
      "garantia": "90 dias para a mão de obra; materiais conforme garantia do fabricante.",
      "naoInclusos": "DR e DPS (excluídos por opção do cliente), taxas e serviços da concessionária, obras de alvenaria/forro/telhado, troca do poste particular, pintura e eletrodomésticos.",
      "observacoes": "Por opção do cliente: circuitos em cabinho 750 V aparente e proteção somente por disjuntores, sem DR e sem DPS (NBR 5410 exige eletroduto para cabinho 750 V e DR 30 mA em banheiro e cozinha). Alimentador em 16 mm²: queda de tensão estimada no chuveiro 5,7% em plena carga. Emissão de TRT (CFT/CRT-RJ). Proposta original: Drive › RBS Engenharia › Clientes e Projetos › AUMENTO DE CARGA ROBERTA.",
      "requerArt": false
    }
  },
  {
    "v": 1,
    "id": "denise-20261123",
    "cliente": {
      "nome": "Denise Chachamovitz Leão de Salles",
      "endereco": "Rua Barão de Itambi, 61 / apto 801 – Botafogo, Rio de Janeiro/RJ – CEP 22231-000",
      "telefone": "(21) 98522-8022",
      "contato": "juliana.teixeira@vpbg.com.br"
    },
    "equipamentos": [
      {
        "nome": "Split Hi-Wall 12.000 BTU/h",
        "tipo": "Split Hi-Wall",
        "capacidade": "12.000 BTU/h",
        "quantidade": 3,
        "periodicidade": "Semestral"
      }
    ],
    "orcamento": {
      "objeto": "Manutenção corretiva com laudo técnico – 3 Splits Hi-Wall 12.000 BTU/h",
      "porEquipamento": true,
      "itens": [
        {
          "descricao": "Manutenção corretiva com diagnóstico e laudo técnico",
          "tipo": "Mão de Obra",
          "valorUnit": 350
        }
      ],
      "escopo": "Diagnóstico, manutenção corretiva e emissão de laudo técnico por equipamento.",
      "prazoExecucao": "Segunda-feira, 30/11/2026, pela manhã",
      "condicoesPagamento": "À vista, via PIX ou transferência",
      "validadeDias": 15,
      "garantia": "90 dias para os serviços executados.",
      "naoInclusos": "Peças e materiais (capacitor, placa, gás refrigerante etc.), orçados à parte após o diagnóstico, se necessário.",
      "observacoes": "CPF: 256.201.318-23 • E-mail: juliana.teixeira@vpbg.com.br • Laudo emitido pelo responsável técnico, CRT-RJ 08482058711.",
      "status": "Aprovado"
    },
    "agendamento": {
      "titulo": "Manutenção corretiva c/ laudo – 3 Splits 12.000",
      "data": "2026-11-30",
      "hora": "08:00",
      "horaFim": "12:00",
      "valor": 1050,
      "jaNoGoogle": true,
      "descricao": "Proposta Nº 2026/1123-01. Peças à parte."
    }
  },
  {
    "v": 1,
    "id": "sorveteria-herois-20261128",
    "cliente": {
      "nome": "Açaí & Sorveteria dos Heróis",
      "edificio": "Ana Lúcia Souza",
      "endereco": "Rua Buarque de Macedo, 83 – Flamengo, Rio de Janeiro/RJ",
      "contato": "Ana Lúcia Souza"
    },
    "equipamentos": [
      {
        "nome": "Split Hi-Wall 24.000 BTU/h",
        "tipo": "Split Hi-Wall",
        "capacidade": "24.000 BTU/h",
        "quantidade": 1,
        "periodicidade": "Mensal"
      }
    ],
    "orcamento": {
      "status": "Aprovado",
      "objeto": "Instalação de ar-condicionado Split Hi-Wall 24.000 BTU/h no salão da loja",
      "escopo": "Mão de obra especializada para instalação de um Split Hi-Wall 24.000 BTU/h (Proposta Nº 2026/1128-02 – R2).",
      "descricaoDetalhada": "Fixação da evaporadora (placa nivelada) e da condensadora em suporte com ventilação livre; interligação frigorífica em cobre com isolamento, cabo de interligação e dreno; flangeamento e teste de estanqueidade; vácuo com bomba e vacuômetro; conexão ao circuito dedicado com verificação do disjuntor (NBR 5410); start-up e testes (tensão, corrente, temperatura de insuflamento e dreno).",
      "itens": [
        {
          "descricao": "Instalação de Split Hi-Wall 24.000 BTU/h (mão de obra completa, conforme escopo)",
          "tipo": "Mão de Obra",
          "qtd": 1,
          "unidade": "vb",
          "valorUnit": 850
        }
      ],
      "validadeDias": 15,
      "prazoExecucao": "1 dia (instalação executada em 28/11/2026)",
      "condicoesPagamento": "50% na aprovação e 50% na conclusão (PIX ou transferência)",
      "garantia": "90 dias sobre a mão de obra executada; equipamento conforme garantia do fabricante.",
      "naoInclusos": "Equipamento e materiais de instalação (cobre, isolamento, cabo, dreno, suporte); retirada do Piso-Teto 36.000 BTU/h existente (serviço à parte, valor a combinar); recomposição de forro/alvenaria/gesso/pintura; adequação ou novo circuito elétrico; descarte do equipamento retirado.",
      "observacoes": "Proposta Nº 2026/1128-02 (R2). Cliente autorizou uso do nome e imagens da loja nas redes da RBS. Recomendada implantação de PMOC (Lei 13.589/2018) por ser estabelecimento comercial. TRT junto ao CRT-RJ mediante solicitação. Arquivos: Drive › RBS Engenharia › Clientes e Projetos › SORVETERIA DOS HERÓIS - ANA LÚCIA SOUZA (Flamengo).",
      "requerArt": false
    }
  },
  {
    "v": 1,
    "id": "beatriz-vazamento-20261127",
    "cliente": {
      "nome": "Beatriz",
      "endereco": "Rua Julieta Niemeyer, casa 217 — Rio de Janeiro/RJ",
      "contato": "Beatriz"
    },
    "equipamentos": [
      {
        "nome": "Split",
        "tipo": "Split Hi-Wall",
        "capacidade": "",
        "quantidade": 2,
        "periodicidade": "Semestral"
      }
    ],
    "orcamento": {
      "status": "Aprovado",
      "objeto": "Retirada de 2 (dois) equipamentos Split e testes de estanqueidade com nitrogênio (linhas frigorígenas, condensadoras e evaporadoras) para localização de vazamento",
      "escopo": "Diagnóstico de vazamento de fluido refrigerante em 2 aparelhos Split, com retirada dos equipamentos e pressurização com N₂ por trechos isolados, para identificar o componente com vazamento: linha de alta (líquido), linha de baixa (sucção), condensadora ou evaporadora. Orçamento Nº RBS-2026-1127-01.",
      "descricaoDetalhada": "2.1 Retirada dos 2 equipamentos: desligamento e isolamento elétrico; recolhimento do fluido remanescente sem descarte na atmosfera; desconexão de linhas, interligação e dreno; retirada e acondicionamento no local.\n2.2 Pressurização das 2 linhas frigorígenas: tamponamento e teste separado das linhas de alta e baixa com N₂ seco (regulador e manômetro), estabilização e acompanhamento de queda de pressão.\n2.3 Pressurização das 2 condensadoras e 2 evaporadoras separadamente, com inspeção por detector eletrônico de vazamento.\n2.4 Laudo de diagnóstico por equipamento, com resultado de cada trecho, ponto do vazamento, fotos e recomendação de reparo.",
      "itens": [
        {
          "descricao": "Retirada de Split com recolhimento do fluido remanescente",
          "tipo": "Mão de Obra",
          "qtd": 2,
          "unidade": "un",
          "valorUnit": 200
        },
        {
          "descricao": "Pressurização com N₂ da linha frigorígena (alta e baixa separadamente)",
          "tipo": "Mão de Obra",
          "qtd": 2,
          "unidade": "un",
          "valorUnit": 150
        },
        {
          "descricao": "Pressurização com N₂ da condensadora (isolada) e localização do vazamento",
          "tipo": "Mão de Obra",
          "qtd": 2,
          "unidade": "un",
          "valorUnit": 100
        },
        {
          "descricao": "Pressurização com N₂ da evaporadora (isolada) e localização do vazamento",
          "tipo": "Mão de Obra",
          "qtd": 2,
          "unidade": "un",
          "valorUnit": 100
        },
        {
          "descricao": "Laudo técnico de diagnóstico com registro fotográfico",
          "tipo": "Mão de Obra",
          "qtd": 1,
          "unidade": "vb",
          "valorUnit": 50
        },
        {
          "descricao": "Nitrogênio (N₂) seco para os testes dos 2 equipamentos",
          "tipo": "Material",
          "qtd": 1,
          "unidade": "vb",
          "valorUnit": 150
        },
        {
          "descricao": "Tampões e porcas flare para isolamento dos trechos",
          "tipo": "Material",
          "qtd": 1,
          "unidade": "vb",
          "valorUnit": 50
        }
      ],
      "validadeDias": 15,
      "prazoExecucao": "1 a 2 dias úteis, conforme agendamento",
      "condicoesPagamento": "À vista via PIX ao término do serviço, ou cartão (taxas da operadora por conta do cliente)",
      "garantia": "90 dias sobre os serviços executados (CDC, art. 26).",
      "naoInclusos": "Reparo do vazamento (solda, troca de flange, válvula ou serpentina), reinstalação dos equipamentos, vácuo, carga de fluido refrigerante, peças e serviços de alvenaria — orçados à parte após o laudo.",
      "observacoes": "Orçamento Nº RBS-2026-1127-01 (27/11/2026). TRT/ART (CRT-RJ/CFT) sob consulta.",
      "requerArt": false
    }
  },
  {
    "v": 1,
    "id": "marilene-corretiva-20261211",
    "cliente": {
      "nome": "Ana Marilene",
      "endereco": "Morro Dois Irmãos, nº 131 – Freguesia, Rio de Janeiro/RJ",
      "contato": "Sr.ª Ana Marilene"
    },
    "equipamentos": [
      {
        "nome": "Split Hi-Wall Inverter Equation EQTI18FR4-02 (R-410A, 220 V)",
        "tipo": "Split Hi-Wall",
        "capacidade": "18.000 BTU/h",
        "quantidade": 1,
        "periodicidade": "Semestral"
      }
    ],
    "orcamento": {
      "status": "Aprovado",
      "objeto": "Manutenção corretiva em ar-condicionado Split Hi-Wall Inverter Equation 18.000 BTU/h",
      "escopo": "Diagnóstico e manutenção corretiva do Split Hi-Wall Equation, com aferição de pressões do circuito frigorífico e medição de temperatura de insuflamento. Orçamento Nº RBS-2026-1211-01.",
      "descricaoDetalhada": "2.1 Inspeção visual da evaporadora e da condensadora (fixação, isolamento térmico das linhas, conexões e válvulas de serviço).\n2.2 Instalação de manifold na válvula de serviço da linha de sucção e aferição da pressão de trabalho do fluido refrigerante.\n2.3 Medição da temperatura de insuflamento com termômetro digital, com o equipamento em operação.\n2.4 Verificação do funcionamento após o serviço e orientação ao cliente.",
      "itens": [
        {
          "descricao": "Manutenção corretiva em Split Hi-Wall Equation (diagnóstico, aferição de pressões com manifold e medição de temperatura de insuflamento)",
          "tipo": "Mão de Obra",
          "qtd": 1,
          "unidade": "vb",
          "valorUnit": 350
        }
      ],
      "validadeDias": 15,
      "prazoExecucao": "Serviço executado em 11/12/2026",
      "condicoesPagamento": "À vista via PIX ou transferência ao término do serviço",
      "garantia": "90 dias sobre os serviços executados (CDC, art. 26).",
      "naoInclusos": "Peças e materiais (capacitor, placa, fluido refrigerante, isolamento etc.), orçados à parte, se necessário.",
      "observacoes": "Orçamento Nº RBS-2026-1211-01 (11/12/2026). Fotos do serviço: Drive › RBS Engenharia › Clientes e Projetos › MARILENE – Freguesia.",
      "requerArt": false
    },
    "agendamento": {
      "titulo": "Manutenção preventiva semestral – Split Equation 18.000",
      "data": "2027-06-11",
      "hora": "09:00",
      "horaFim": "11:00",
      "valor": 0,
      "jaNoGoogle": true,
      "descricao": "Próxima preventiva (6 meses após a corretiva de 11/12/2026). Verificar carga de gás, condensadora, isolamento e filtros. Valor a confirmar."
    }
  }
];
