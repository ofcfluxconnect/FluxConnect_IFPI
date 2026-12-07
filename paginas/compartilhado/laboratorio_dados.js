// Dados da visao do bioquimico / laboratorio (demonstracao). Precisa de pacientes_profissional.js,
// profissional_dados.js, perfil_bioquimico.js e enfermagem_dados.js (as coletas viram amostras).
//
// O caminho de uma amostra segue as tres fases do exame de analises clinicas (RDC Anvisa 978/2025):
//   pre-analitica  -> "a-receber"  (coletada pela enfermagem) -> recebida e conferida, ou rejeitada (recoleta)
//   analitica      -> "em-analise" (recebida)                 -> resultado lancado
//   pos-analitica  -> "a-liberar"  (resultado em conferencia)  -> "liberado" (laudo assinado)
//
//   Laboratorio.amostras()                       -> todas as amostras, com paciente, exame e status
//   Laboratorio.obter(chave)
//   Laboratorio.receber(chave)                   -> confere e recebe a amostra
//   Laboratorio.rejeitar(chave, motivo, obs)     -> rejeita; a enfermagem ve o pedido de recoleta
//   Laboratorio.salvarResultado(chave, dados)    -> { valores: { idAnalito: "13,8" }, conclusao }
//   Laboratorio.liberar(chave, critico)          -> assina o laudo; critico = { avisado: "Dr. ...", } quando ha valor critico
//   Laboratorio.retificar(chave, motivo)         -> reabre um laudo liberado para correcao
//   Laboratorio.exame(nome)                      -> ficha do exame (setor, material, metodo, analitos)
//   Laboratorio.classificar(analito, texto, sexo)-> "normal" | "baixo" | "alto" | "critico-baixo" | "critico-alto" | "" (vazio)
//   Laboratorio.referencia(analito, sexo)        -> "12,0 – 16,0"
//   Laboratorio.ehLaboratorial(nomeDoExame)      -> false para exames de imagem, ECG etc.
//
// O que o laboratorio faz fica salvo no navegador (localStorage, chave "fluxconnect_laboratorio"):
//   itens[chave] = { recebimento, rejeicao, resultado, liberacao: { ..., laudo }, retificacoes }
// A chave de um exame pedido na consulta e "<id do paciente>|<data ISO do pedido>|<nome do exame>",
// a mesma usada pela enfermagem na coleta. E por ela que as outras visoes acompanham o exame:
//   medico      -> Resultados e Laudos e a aba Exames do prontuario (profissional_dados.js, pacientes_profissional.js)
//   enfermagem  -> amostra rejeitada volta para a lista de coletas como recoleta (enfermagem_dados.js)
//   recepcao    -> Gestao de Exames mostra a etapa e o laudo liberado (recepcao_dados.js)
//   paciente    -> Meus Exames recebe o laudo liberado, pelo CPF (paciente_dados.js)
// O laudo liberado e guardado pronto (texto final), como um documento que nao muda mais.

(function () {
  var CHAVE = "fluxconnect_laboratorio";
  var NOME_LAB = "Laboratório FluxLab";

  // ---------- catalogo de exames ----------
  // ref = [minimo, maximo] (null = sem limite) ou { F: [...], M: [...] } quando muda com o sexo.
  // crit = [abaixo de, acima de]: valores criticos, que exigem aviso imediato ao solicitante.
  // casas = casas decimais do resultado. tipo "texto" = resultado descritivo (sem faixa numerica).
  var catalogo = {
    "Hemograma Completo": { setor: "Hematologia", material: "Sangue total (EDTA)", tubo: "Tampa roxa", metodo: "Impedância e citometria de fluxo", analitos: [
      { id: "hb", nome: "Hemoglobina", un: "g/dL", casas: 1, ref: { F: [12, 16], M: [13.5, 17.5] }, crit: [7, 20] },
      { id: "ht", nome: "Hematócrito", un: "%", casas: 1, ref: { F: [36, 46], M: [41, 53] }, crit: [20, 60] },
      { id: "leuc", nome: "Leucócitos", un: "/mm³", casas: 0, ref: [4000, 11000], crit: [2000, 30000] },
      { id: "plaq", nome: "Plaquetas", un: "/mm³", casas: 0, ref: [150000, 450000], crit: [20000, 1000000] }
    ] },
    "Glicemia em Jejum": { setor: "Bioquímica", material: "Plasma (fluoreto)", tubo: "Tampa cinza", metodo: "Enzimático (hexoquinase)", analitos: [
      { id: "glic", nome: "Glicose", un: "mg/dL", casas: 0, ref: [70, 99], crit: [40, 450] }
    ] },
    "Hemoglobina Glicada (HbA1c)": { setor: "Bioquímica", material: "Sangue total (EDTA)", tubo: "Tampa roxa", metodo: "Cromatografia líquida (HPLC)", analitos: [
      { id: "hba1c", nome: "HbA1c", un: "%", casas: 1, ref: [null, 5.6] }
    ] },
    "Colesterol Total e Frações": { setor: "Bioquímica", material: "Soro", tubo: "Tampa amarela (gel)", metodo: "Enzimático colorimétrico", analitos: [
      { id: "ct", nome: "Colesterol total", un: "mg/dL", casas: 0, ref: [null, 189] },
      { id: "hdl", nome: "HDL", un: "mg/dL", casas: 0, ref: [41, null] },
      { id: "ldl", nome: "LDL", un: "mg/dL", casas: 0, ref: [null, 129] },
      { id: "tg", nome: "Triglicerídeos", un: "mg/dL", casas: 0, ref: [null, 149] }
    ] },
    "Triglicerídeos": { setor: "Bioquímica", material: "Soro", tubo: "Tampa amarela (gel)", metodo: "Enzimático colorimétrico", analitos: [
      { id: "tg", nome: "Triglicerídeos", un: "mg/dL", casas: 0, ref: [null, 149] }
    ] },
    "TSH e T4 Livre": { setor: "Hormônios", material: "Soro", tubo: "Tampa amarela (gel)", metodo: "Quimioluminescência", analitos: [
      { id: "tsh", nome: "TSH", un: "µUI/mL", casas: 2, ref: [0.4, 4] },
      { id: "t4l", nome: "T4 livre", un: "ng/dL", casas: 2, ref: [0.8, 1.8] }
    ] },
    "Creatinina": { setor: "Bioquímica", material: "Soro", tubo: "Tampa amarela (gel)", metodo: "Jaffé cinético", analitos: [
      { id: "creat", nome: "Creatinina", un: "mg/dL", casas: 2, ref: { F: [0.6, 1.1], M: [0.7, 1.3] }, crit: [null, 5] }
    ] },
    "Ureia": { setor: "Bioquímica", material: "Soro", tubo: "Tampa amarela (gel)", metodo: "Enzimático UV", analitos: [
      { id: "ureia", nome: "Ureia", un: "mg/dL", casas: 0, ref: [15, 45], crit: [null, 200] }
    ] },
    "Potássio": { setor: "Bioquímica", material: "Soro", tubo: "Tampa amarela (gel)", metodo: "Eletrodo íon-seletivo", analitos: [
      { id: "k", nome: "Potássio", un: "mEq/L", casas: 1, ref: [3.5, 5.1], crit: [2.8, 6.2] }
    ] },
    "TGO / TGP": { setor: "Bioquímica", material: "Soro", tubo: "Tampa amarela (gel)", metodo: "Cinético UV", analitos: [
      { id: "tgo", nome: "TGO (AST)", un: "U/L", casas: 0, ref: [null, 40] },
      { id: "tgp", nome: "TGP (ALT)", un: "U/L", casas: 0, ref: [null, 41] }
    ] },
    "Proteína C Reativa (PCR)": { setor: "Imunologia", material: "Soro", tubo: "Tampa amarela (gel)", metodo: "Imunoturbidimetria", analitos: [
      { id: "pcr", nome: "Proteína C reativa", un: "mg/L", casas: 1, ref: [null, 5] }
    ] },
    "VHS": { setor: "Hematologia", material: "Sangue total (EDTA)", tubo: "Tampa roxa", metodo: "Westergren", analitos: [
      { id: "vhs", nome: "VHS (1ª hora)", un: "mm/h", casas: 0, ref: { F: [null, 20], M: [null, 15] } }
    ] },
    "Vitamina D (25-OH)": { setor: "Hormônios", material: "Soro", tubo: "Tampa amarela (gel)", metodo: "Quimioluminescência", analitos: [
      { id: "vitd", nome: "25-hidroxivitamina D", un: "ng/mL", casas: 1, ref: [20, 60] }
    ] },
    "Vitamina B12": { setor: "Hormônios", material: "Soro", tubo: "Tampa amarela (gel)", metodo: "Quimioluminescência", analitos: [
      { id: "b12", nome: "Vitamina B12", un: "pg/mL", casas: 0, ref: [200, 900] }
    ] },
    "Ferritina": { setor: "Bioquímica", material: "Soro", tubo: "Tampa amarela (gel)", metodo: "Quimioluminescência", analitos: [
      { id: "ferr", nome: "Ferritina", un: "ng/mL", casas: 0, ref: { F: [15, 150], M: [30, 400] } }
    ] },
    "PSA Total": { setor: "Hormônios", material: "Soro", tubo: "Tampa amarela (gel)", metodo: "Quimioluminescência", analitos: [
      { id: "psa", nome: "PSA total", un: "ng/mL", casas: 2, ref: [null, 4] }
    ] },
    "Beta-HCG": { setor: "Hormônios", material: "Soro", tubo: "Tampa amarela (gel)", metodo: "Quimioluminescência", analitos: [
      { id: "bhcg", nome: "Beta-HCG quantitativo", un: "mUI/mL", casas: 1, ref: [null, 5] }
    ] },
    "Urina Tipo 1": { setor: "Uroanálise", material: "Urina (jato médio)", tubo: "Frasco estéril", metodo: "Tira reagente e sedimentoscopia", analitos: [
      { id: "aspecto", nome: "Aspecto", tipo: "texto", refTexto: "Límpido" },
      { id: "nitrito", nome: "Nitrito", tipo: "texto", refTexto: "Negativo" },
      { id: "leucu", nome: "Leucócitos", un: "/campo", casas: 0, ref: [null, 5] },
      { id: "hemu", nome: "Hemácias", un: "/campo", casas: 0, ref: [null, 3] }
    ] },
    "Urocultura": { setor: "Microbiologia", material: "Urina (jato médio)", tubo: "Frasco estéril", metodo: "Cultura em meio cromogênico", analitos: [
      { id: "cultura", nome: "Cultura", tipo: "texto", refTexto: "Sem crescimento bacteriano" }
    ] }
  };

  // motivos de rejeicao de amostra (criterios da fase pre-analitica)
  var motivosRejeicao = [
    "Amostra hemolisada",
    "Amostra coagulada",
    "Volume insuficiente",
    "Tubo ou frasco inadequado para o exame",
    "Identificação ausente ou divergente",
    "Amostra lipêmica",
    "Tempo ou temperatura de transporte fora do padrão",
    "Preparo do paciente inadequado (ex.: jejum)"
  ];

  // itens conferidos ao receber a amostra
  var conferencias = [
    "Identificação do tubo confere com o pedido (nome e prontuário)",
    "Tubo ou frasco correto para o exame",
    "Volume suficiente",
    "Sem hemólise, coágulo ou lipemia visível"
  ];

  // amostras de exemplo (alem das coletas registradas pela enfermagem).
  // "minutos" = ha quanto tempo foi coletada. "inicial" = situacao em que a amostra comeca.
  var amostrasBase = [
    { id: "lb-1", pacienteId: "00124", exame: "Hemograma Completo", medico: "Dr. Carlos Lima", indicacao: "Cefaleia frequente; investigar anemia.", minutos: 25 },
    { id: "lb-2", pacienteId: "00089", exame: "Creatinina", medico: "Dr. Carlos Lima", indicacao: "Hipertensão em uso de losartana; função renal.", minutos: 40 },
    { id: "lb-3", pacienteId: "00088", exame: "Potássio", medico: "Dr. Carlos Lima", indicacao: "Fraqueza e câimbras.", minutos: 55, urgente: true,
      inicial: { recebimento: { minutos: 45 } } },
    { id: "lb-4", pacienteId: "00451", exame: "Colesterol Total e Frações", medico: "Dr. Carlos Lima", indicacao: "Controle de dislipidemia.", minutos: 90,
      inicial: { recebimento: { minutos: 80 } } },
    { id: "lb-5", pacienteId: "00402", exame: "Glicemia em Jejum", medico: "Dr. Carlos Lima", indicacao: "Controle de diabetes tipo 2.", minutos: 130,
      inicial: { recebimento: { minutos: 120 }, resultado: { minutos: 30, valores: { glic: "182" }, conclusao: "Glicose acima do valor de referência." } } },
    { id: "lb-6", pacienteId: "00201", exame: "Hemograma Completo", medico: "Dr. Carlos Lima", indicacao: "Avaliação de rotina.", minutos: 170,
      inicial: { rejeicao: { minutos: 150, motivo: "Amostra hemolisada", observacao: "Hemólise intensa após a centrifugação." } } },
    { id: "lb-7", pacienteId: "00317", exame: "TSH e T4 Livre", medico: "Dr. Carlos Lima", indicacao: "Cansaço e ganho de peso.", minutos: 1500,
      inicial: { recebimento: { minutos: 1480 }, resultado: { minutos: 1400, valores: { tsh: "2,10", t4l: "1,20" }, conclusao: "Função tireoidiana dentro dos valores de referência." },
        liberacao: { minutos: 1380 } } }
  ];

  // ---------- armazenamento ----------
  function ler() {
    var salvo = {};
    try { salvo = JSON.parse(localStorage.getItem(CHAVE) || "{}") || {}; } catch (e) { salvo = {}; }
    return { itens: salvo.itens || {} };
  }

  function gravar(estado) {
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch (e) {}
  }

  // ---------- auxiliares ----------
  function perfil() {
    return window.PerfilBioquimico ? PerfilBioquimico.obter() : { nome: "Laboratório", crm: "" };
  }

  function haMinutos(minutos) {
    return new Date(Date.now() - minutos * 60000);
  }

  function hora(data) {
    var d = new Date(data);
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  function ehHoje(data) {
    return new Date(data).toDateString() === new Date().toDateString();
  }

  // "há 35 min", "há 2 h", "há 3 dias"
  function tempoDesde(data) {
    var min = Math.max(0, Math.round((Date.now() - new Date(data)) / 60000));
    if (min < 60) return "há " + min + " min";
    if (min < 1440) return "há " + Math.round(min / 60) + " h";
    var dias = Math.round(min / 1440);
    return "há " + dias + (dias === 1 ? " dia" : " dias");
  }

  function pacienteOuVazio(id) {
    return PacientesProfissional.obter(id) || { id: id, nome: "Paciente", cpf: "", cor: "#64748b", idade: "", sexo: "", alergias: [], condicoes: [], exames: [] };
  }

  function exame(nome) {
    return catalogo[nome] || null;
  }

  function ehLaboratorial(nome) {
    return !!catalogo[nome];
  }

  // ---------- numeros e faixas de referencia ----------
  // "13,8" -> 13.8 ; "6.900" -> 6900 (em resultado sem casas decimais o ponto separa milhares)
  function numero(texto, analito) {
    var t = String(texto == null ? "" : texto).replace(/\s/g, "");
    if (!t) return NaN;
    if (t.indexOf(",") !== -1) t = t.replace(/\./g, "").replace(",", ".");
    else if (analito && analito.casas === 0) t = t.replace(/\./g, "");
    return /^-?\d+(\.\d+)?$/.test(t) ? parseFloat(t) : NaN;
  }

  function formatar(valor, casas) {
    return Number(valor).toLocaleString("pt-BR", { minimumFractionDigits: casas || 0, maximumFractionDigits: casas || 0 });
  }

  function faixa(analito, sexo) {
    var ref = analito.ref;
    if (!ref) return [null, null];
    if (Array.isArray(ref)) return ref;
    return ref[sexo === "Masculino" ? "M" : "F"] || [null, null];
  }

  function referencia(analito, sexo) {
    if (analito.tipo === "texto") return analito.refTexto || "—";
    var f = faixa(analito, sexo);
    var min = f[0], max = f[1];
    if (min != null && max != null) return formatar(min, analito.casas) + " – " + formatar(max, analito.casas);
    if (max != null) return "até " + formatar(max, analito.casas);
    if (min != null) return "a partir de " + formatar(min, analito.casas);
    return "—";
  }

  function classificar(analito, texto, sexo) {
    if (String(texto == null ? "" : texto).trim() === "") return "";
    if (analito.tipo === "texto") return "normal";
    var v = numero(texto, analito);
    if (isNaN(v)) return "invalido";
    var crit = analito.crit || [null, null];
    if (crit[0] != null && v < crit[0]) return "critico-baixo";
    if (crit[1] != null && v > crit[1]) return "critico-alto";
    var f = faixa(analito, sexo);
    if (f[0] != null && v < f[0]) return "baixo";
    if (f[1] != null && v > f[1]) return "alto";
    return "normal";
  }

  var rotulosSituacao = {
    "normal": "Normal", "baixo": "Abaixo", "alto": "Acima", "critico-baixo": "Crítico baixo", "critico-alto": "Crítico alto", "invalido": "Valor inválido"
  };

  // situacao de cada analito de um resultado: [{ analito, texto, situacao }]
  function avaliar(nomeExame, valores, sexo) {
    var ficha = exame(nomeExame);
    if (!ficha) return [];
    return ficha.analitos.map(function (a) {
      var texto = (valores || {})[a.id] || "";
      return { analito: a, texto: texto, situacao: classificar(a, texto, sexo) };
    });
  }

  function temCritico(linhas) {
    return linhas.some(function (l) { return l.situacao.indexOf("critico") === 0; });
  }

  function temAlterado(linhas) {
    return linhas.some(function (l) { return l.situacao && l.situacao !== "normal"; });
  }

  // frase pronta a partir dos resultados (o bioquimico pode editar)
  function sugerirConclusao(linhas) {
    var fora = linhas.filter(function (l) { return l.situacao && l.situacao !== "normal" && l.situacao !== "invalido"; });
    if (!fora.length) return "Resultados dentro dos valores de referência.";
    return fora.map(function (l) {
      var texto = { "baixo": "abaixo do valor de referência", "alto": "acima do valor de referência",
        "critico-baixo": "em nível crítico (baixo)", "critico-alto": "em nível crítico (alto)" }[l.situacao];
      return l.analito.nome + " " + texto;
    }).join("; ") + ". Correlacionar com o quadro clínico.";
  }

  // ---------- laudo ----------
  // Texto final do laudo, com o que a RDC 978/2025 pede: paciente, solicitante, material, datas de
  // coleta e de liberacao, resultado com unidade, valores de referencia, metodo e quem liberou.
  function montarLaudo(a, registro) {
    var ficha = exame(a.exame);
    var linhas = avaliar(a.exame, registro.resultado.valores, a.paciente.sexo);
    var lib = registro.liberacao;
    return {
      id: "lab-" + a.chave,
      chave: a.chave,
      pacienteId: a.paciente.id,
      pacienteNome: a.paciente.nome,
      pacienteCpf: a.paciente.cpf, // o portal do paciente acha os proprios laudos pelo CPF
      exame: a.exame,
      categoria: ficha.setor,
      lab: NOME_LAB,
      material: ficha.material,
      metodo: ficha.metodo,
      solicitante: a.medico,
      coleta: new Date(a.coleta.data).toISOString(),
      data: new Date(lib.data).toISOString(),
      hora: hora(lib.data),
      // [nome, resultado com unidade, referencia, fora da referencia?]
      parametros: linhas.map(function (l) {
        var an = l.analito;
        var valor = an.tipo === "texto" ? l.texto : formatar(numero(l.texto, an), an.casas) + " " + an.un;
        return [an.nome, valor, referencia(an, a.paciente.sexo) + (an.un && an.tipo !== "texto" ? " " + an.un : ""), l.situacao !== "normal"];
      }),
      conclusao: registro.resultado.conclusao || "",
      critico: temCritico(linhas),
      alterado: temAlterado(linhas),
      liberadoPor: lib.autor,
      registro: lib.registro || "",
      avisoCritico: lib.critico || null,
      retificado: (registro.retificacoes || []).length > 0
    };
  }

  // ---------- amostras ----------
  // transforma "minutos atras" das amostras de exemplo em datas
  function inicialDe(base) {
    var ini = base.inicial || {};
    var r = {};
    var bio = perfil();
    if (ini.recebimento) r.recebimento = { data: haMinutos(ini.recebimento.minutos).toISOString(), autor: bio.nome };
    if (ini.rejeicao) r.rejeicao = { data: haMinutos(ini.rejeicao.minutos).toISOString(), autor: bio.nome, motivo: ini.rejeicao.motivo, observacao: ini.rejeicao.observacao || "" };
    if (ini.resultado) r.resultado = { data: haMinutos(ini.resultado.minutos).toISOString(), autor: bio.nome, valores: ini.resultado.valores, conclusao: ini.resultado.conclusao };
    if (ini.liberacao) r.liberacao = { data: haMinutos(ini.liberacao.minutos).toISOString(), autor: bio.nome, registro: bio.crm };
    return r;
  }

  function statusDe(registro, coleta) {
    if (registro.rejeicao && new Date(registro.rejeicao.data) >= new Date(coleta.data)) return "rejeitada";
    if (registro.liberacao) return "liberado";
    if (registro.resultado) return "a-liberar";
    if (registro.recebimento) return "em-analise";
    return "a-receber";
  }

  function amostras() {
    var estado = ler();
    var lista = [];

    function incluir(dados, inicial) {
      var ficha = exame(dados.exame);
      if (!ficha) return; // exame de imagem, ECG etc.: nao passa pelo laboratorio
      var registro = estado.itens[dados.chave] || inicial || {};
      var a = Object.assign({}, dados, { ficha: ficha, registro: registro });
      a.status = statusDe(registro, a.coleta);
      a.linhas = registro.resultado ? avaliar(a.exame, registro.resultado.valores, a.paciente.sexo) : [];
      a.critico = temCritico(a.linhas);
      a.laudo = a.status === "liberado" ? (registro.liberacao.laudo || montarLaudo(a, registro)) : null;
      lista.push(a);
    }

    // coletas registradas pela enfermagem
    if (window.Enfermagem) {
      Enfermagem.coletas().forEach(function (c) {
        var feita = c.coleta || c.coletaAnterior; // coletaAnterior: amostra rejeitada aguardando recoleta
        if (!feita) return;
        incluir({ chave: c.chave, paciente: c.paciente, exame: c.exame, medico: c.medico, indicacao: c.indicacao, urgente: false,
          coleta: { data: feita.data, autor: feita.autor, observacao: feita.observacao || "" } });
      });
    }

    amostrasBase.forEach(function (b) {
      incluir({ chave: b.id, paciente: pacienteOuVazio(b.pacienteId), exame: b.exame, medico: b.medico, indicacao: b.indicacao, urgente: !!b.urgente,
        coleta: { data: haMinutos(b.minutos).toISOString(), autor: "Enf. Juliana Martins", observacao: "" } }, inicialDe(b));
    });

    // urgentes primeiro; depois, a amostra coletada ha mais tempo
    return lista.sort(function (a, b) { return (b.urgente - a.urgente) || (new Date(a.coleta.data) - new Date(b.coleta.data)); });
  }

  function obter(chave) {
    return amostras().find(function (a) { return a.chave === chave; }) || null;
  }

  // altera o registro salvo de uma amostra (partindo da situacao inicial, se for de exemplo)
  function alterar(chave, mudar) {
    var a = obter(chave);
    if (!a) return null;
    var estado = ler();
    var registro = JSON.parse(JSON.stringify(a.registro));
    mudar(registro, a);
    estado.itens[chave] = registro;
    gravar(estado);
    return obter(chave);
  }

  function receber(chave) {
    return alterar(chave, function (r) {
      delete r.rejeicao;
      r.recebimento = { data: new Date().toISOString(), autor: perfil().nome };
    });
  }

  function rejeitar(chave, motivo, observacao) {
    return alterar(chave, function (r) {
      delete r.recebimento;
      delete r.resultado;
      r.rejeicao = { data: new Date().toISOString(), autor: perfil().nome, motivo: motivo, observacao: observacao || "" };
    });
  }

  function salvarResultado(chave, dados) {
    return alterar(chave, function (r) {
      r.resultado = { data: new Date().toISOString(), autor: perfil().nome, valores: dados.valores, conclusao: dados.conclusao || "" };
    });
  }

  function liberar(chave, critico) {
    return alterar(chave, function (r, a) {
      var bio = perfil();
      r.liberacao = { data: new Date().toISOString(), autor: bio.nome, registro: bio.crm, critico: critico || null };
      r.liberacao.laudo = montarLaudo(a, r);
    });
  }

  // laudo liberado so muda por retificacao, com o motivo registrado
  function retificar(chave, motivo) {
    return alterar(chave, function (r) {
      r.retificacoes = (r.retificacoes || []).concat([{ data: new Date().toISOString(), autor: perfil().nome, motivo: motivo }]);
      delete r.liberacao;
    });
  }

  // resultado anterior do mesmo exame no prontuario (para comparar)
  function anterior(a) {
    var achado = (a.paciente.exames || []).find(function (x) {
      return !x.pedido && x.nome.toLowerCase().indexOf(a.exame.toLowerCase().split(" ")[0]) !== -1;
    });
    return achado ? { data: achado.data, texto: achado.resultado } : null;
  }

  // ---------- notificacoes do sininho (compartilhado/notificacoes.js) ----------
  window.FluxNotificacoesDinamicas = window.FluxNotificacoesDinamicas || {};
  window.FluxNotificacoesDinamicas.bioquimico = function () {
    var lista = [];
    var hoje = new Date().toDateString();
    var todas = amostras();
    var url = Profissional.url;

    var criticos = todas.filter(function (a) { return a.status === "a-liberar" && a.critico; });
    if (criticos.length) {
      lista.push({ id: "bio-critico-" + criticos[0].chave, tipo: "alerta", urgente: true, titulo: "Valor crítico aguardando liberação",
        texto: criticos[0].exame + " de " + criticos[0].paciente.nome + " tem valor crítico. Comunique o solicitante e libere o laudo.",
        minutos: 4, link: url("analise_bioquimico/index.html") + "?id=" + encodeURIComponent(criticos[0].chave), acao: "Conferir resultado" });
    }

    var urgentes = todas.filter(function (a) { return a.urgente && (a.status === "a-receber" || a.status === "em-analise"); });
    if (urgentes.length) {
      lista.push({ id: "bio-urgente-" + urgentes[0].chave, tipo: "alerta", urgente: true, titulo: "Exame urgente",
        texto: urgentes[0].exame + " de " + urgentes[0].paciente.nome + " foi pedido com urgência.",
        minutos: 10, link: url("tela_principal_bioquimico/index.html"), acao: "Ver amostra" });
    }

    var aReceber = todas.filter(function (a) { return a.status === "a-receber"; });
    if (aReceber.length) {
      lista.push({ id: "bio-receber-" + hoje + "-" + aReceber.length, tipo: "checkin", titulo: "Amostras a receber",
        texto: aReceber.length + (aReceber.length === 1 ? " amostra coletada aguarda" : " amostras coletadas aguardam") + " conferência e recebimento.",
        minutos: 12, link: url("tela_principal_bioquimico/index.html"), acao: "Abrir amostras" });
    }

    var aLiberar = todas.filter(function (a) { return a.status === "a-liberar"; });
    if (aLiberar.length) {
      lista.push({ id: "bio-liberar-" + hoje + "-" + aLiberar.length, tipo: "laudo", titulo: "Resultados aguardando liberação",
        texto: aLiberar.length + (aLiberar.length === 1 ? " resultado aguarda" : " resultados aguardam") + " conferência e assinatura.",
        minutos: 35, link: url("analise_bioquimico/index.html"), acao: "Ver análises" });
    }

    lista.push({ id: "bio-cq", tipo: "agendamento", titulo: "Controle interno de qualidade",
      texto: "Os controles de hoje dos equipamentos de bioquímica e hematologia ficaram dentro dos limites.", minutos: 240, lida: true });
    return lista;
  };

  window.Laboratorio = {
    NOME: NOME_LAB,
    amostras: amostras,
    obter: obter,
    receber: receber,
    rejeitar: rejeitar,
    salvarResultado: salvarResultado,
    liberar: liberar,
    retificar: retificar,
    exame: exame,
    ehLaboratorial: ehLaboratorial,
    classificar: classificar,
    avaliar: avaliar,
    temCritico: temCritico,
    referencia: referencia,
    sugerirConclusao: sugerirConclusao,
    anterior: anterior,
    rotulosSituacao: rotulosSituacao,
    motivosRejeicao: motivosRejeicao,
    conferencias: conferencias,
    hora: hora,
    ehHoje: ehHoje,
    tempoDesde: tempoDesde
  };
})();
