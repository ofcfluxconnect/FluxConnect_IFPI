// Agendar Consulta (4 passos): especialidade, profissional, data e hora, confirmacao.
// Clinica Geral e livre; as outras especialidades pedem encaminhamento valido (Paciente.podeAgendar).
// A consulta fica salva em compartilhado/paciente_dados.js e aparece em Minhas Consultas.

var TOTAL_PASSOS = 4;
var PAGINA_VOLTA = Paciente.url("Consultas/index.html");
var e = Paciente.escapar;
var icone = PacienteUI.icone;

var LOCAIS = {
  ubs: "UBS Centro — Rua Defala Attem, 812",
  hospital: "Hospital Regional — Av. Principal, 1200",
  clinica: "Clínica FluxMed — Rua Defala Attem, 1200"
};

// profissionais de cada especialidade (demonstracao)
var especialidades = {
  "Clínica Geral": { icone: "estetoscopio", profissionais: [
    { nome: "Dr. Carlos Lima", crm: "CRM-PI 112233", local: LOCAIS.clinica },
    { nome: "Dra. Patrícia Neves", crm: "CRM-PI 223344", local: LOCAIS.ubs },
    { nome: "Dr. Eduardo Farias", crm: "CRM-PI 334455", local: LOCAIS.hospital }
  ] },
  "Cardiologia": { icone: "check", profissionais: [
    { nome: "Dra. Ana Paula", crm: "CRM-PI 889900", local: LOCAIS.ubs },
    { nome: "Dr. Paulo Neto", crm: "CRM-PI 778899", local: LOCAIS.ubs }
  ] },
  "Dermatologia": { icone: "pessoa", profissionais: [
    { nome: "Dr. Carlos Mendes", crm: "CRM-PI 991122", local: LOCAIS.ubs },
    { nome: "Dra. Fernanda Rocha", crm: "CRM-PI 992233", local: LOCAIS.ubs }
  ] },
  "Neurologia": { icone: "info", profissionais: [
    { nome: "Dra. Renata Silva", crm: "CRM-PI 553311", local: LOCAIS.ubs }
  ] },
  "Ortopedia": { icone: "reagendar", profissionais: [
    { nome: "Dr. Fábio Almeida", crm: "CRM-PI 664422", local: LOCAIS.ubs },
    { nome: "Dr. Ricardo Alves", crm: "CRM-PI 665533", local: LOCAIS.hospital }
  ] },
  "Ginecologia": { icone: "calendario", profissionais: [
    { nome: "Dra. Mariana Costa", crm: "CRM-PI 441122", local: LOCAIS.ubs }
  ] }
};

var estado = { passo: 1, especialidade: "", profissional: null, data: null, hora: null, enviado: false };

function motivoValido() {
  return document.getElementById("motivoConsulta").value.trim().length > 0;
}

function podeAvancar() {
  if (estado.enviado) return false;
  if (estado.passo === 1) return !!estado.especialidade;
  if (estado.passo === 2) return !!estado.profissional;
  if (estado.passo === 3) return !!(estado.data && estado.hora);
  return motivoValido();
}

function atualizarRodape() {
  document.getElementById("btnProximo").disabled = !podeAvancar();
  document.getElementById("txtProximo").textContent = estado.passo === TOTAL_PASSOS ? "Confirmar agendamento" : "Próximo";
  document.getElementById("txtPasso").textContent = "Passo " + estado.passo + " de " + TOTAL_PASSOS;
}

function mostrarPasso(numero) {
  estado.passo = numero;
  document.querySelectorAll("#stepper li").forEach(function (li) {
    var n = +li.dataset.passo;
    li.classList.toggle("ativo", n === numero);
    li.classList.toggle("concluido", n < numero);
    if (n === numero) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    li.querySelector(".circulo").innerHTML = n < numero
      ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
      : n;
  });
  document.querySelectorAll(".passo").forEach(function (p) {
    p.classList.toggle("ativo", +p.dataset.passo === numero);
  });
  if (numero === 2) desenharProfissionais();
  if (numero === 3) desenharHorarios();
  if (numero === 4) desenharResumo();
  atualizarRodape();
}

// ---------- passo 1 ----------
function desenharEspecialidades() {
  document.getElementById("listaEspecialidades").innerHTML = Object.keys(especialidades).map(function (nome) {
    var livre = Paciente.podeAgendar(nome);
    var sel = nome === estado.especialidade;
    var qtd = especialidades[nome].profissionais.length;
    var selo = nome === Paciente.especialidadeLivre ? "Sem encaminhamento"
      : livre ? "Encaminhamento válido" : "Exige encaminhamento";
    return '<button type="button" class="opcao-card' + (sel ? " selecionada" : "") + '" role="option" aria-selected="' + sel + '" data-esp="' + e(nome) + '"' + (livre ? "" : " disabled") + ">" +
      '<span class="icone-opcao">' + icone(especialidades[nome].icone, 20) + "</span>" +
      '<span class="pessoa-nome">' + e(nome) + "</span>" +
      '<span class="pessoa-sub">' + qtd + (qtd === 1 ? " profissional" : " profissionais") + "</span>" +
      '<span class="selo-enc' + (livre ? " liberado" : "") + '">' + selo + "</span>" +
    "</button>";
  }).join("");
}

// ---------- passo 2 ----------
function desenharProfissionais() {
  document.getElementById("subProfissional").textContent = "Profissionais de " + estado.especialidade + ".";
  document.getElementById("listaProfissionais").innerHTML = especialidades[estado.especialidade].profissionais.map(function (p, i) {
    var sel = estado.profissional && estado.profissional.nome === p.nome;
    return '<li><button type="button" class="opcao' + (sel ? " selecionada" : "") + '" role="option" aria-selected="' + sel + '" data-prof="' + i + '">' +
      '<span class="avatar-pessoa" style="background:#1259c3">' + Paciente.iniciais(p.nome) + "</span>" +
      '<span><span class="pessoa-nome" style="display:block">' + e(p.nome) + "</span>" +
      '<span class="pessoa-sub" style="display:block">' + e(p.crm) + " · " + e(p.local) + "</span></span>" +
      '<svg class="check-opcao" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="8 12.5 11 15.5 16.5 9.5"/></svg>' +
    "</button></li>";
  }).join("");
}

// ---------- passo 3 ----------
function desenharHorarios() {
  var titulo = document.getElementById("tituloHorarios");
  var grade = document.getElementById("gradeHorarios");
  var aviso = document.getElementById("avisoFeriado");
  if (!estado.data) {
    titulo.textContent = "Horários";
    grade.innerHTML = '<p class="sem-horario">Escolha um dia no calendário para ver os horários.</p>';
    aviso.hidden = true;
    return;
  }

  var d = Paciente.lerISO(estado.data);
  titulo.textContent = "Horários para " + d.getDate() + " de " + Paciente.meses[d.getMonth()];
  var feriado = PacienteUI.feriadoDe(estado.data);
  aviso.hidden = !feriado;
  if (feriado) aviso.textContent = descreverFeriado(feriado) + ". Confirme o funcionamento da clínica antes de ir.";

  PacienteUI.horarios(grade, {
    data: estado.data,
    selecionado: estado.hora,
    aoEscolher: function (hora) {
      estado.hora = hora;
      desenharHorarios();
      atualizarRodape();
    }
  });
}

// ---------- passo 4 ----------
function desenharResumo() {
  var p = estado.profissional;
  document.getElementById("resumo").innerHTML =
    "<div><dt>Especialidade</dt><dd>" + e(estado.especialidade) + "</dd></div>" +
    "<div><dt>Profissional</dt><dd>" + e(p.nome) + " · " + e(p.crm) + "</dd></div>" +
    "<div><dt>Data e hora</dt><dd>" + Paciente.dataExtenso(estado.data) + " às " + estado.hora + "</dd></div>" +
    "<div><dt>Local</dt><dd>" + e(p.local) + "</dd></div>";
}

function confirmar() {
  var p = estado.profissional;
  var nova = Paciente.agendarConsulta({
    data: estado.data,
    hora: estado.hora,
    medico: p.nome,
    especialidade: estado.especialidade,
    local: p.local,
    motivoConsulta: document.getElementById("motivoConsulta").value
  });
  if (!nova) {
    PacienteUI.sucesso("Não foi possível agendar", "Confira o motivo da consulta e o encaminhamento da especialidade.");
    return;
  }
  estado.enviado = true;
  atualizarRodape();
  document.getElementById("btnVoltar").disabled = true;
  PacienteUI.sucesso("Agendamento confirmado!", "Consulta com " + p.nome + " em " + Paciente.dataExtenso(estado.data) + " às " + estado.hora + ".",
    function () { window.location.href = PAGINA_VOLTA; });
}

document.addEventListener("DOMContentLoaded", function () {
  desenharEspecialidades();

  document.getElementById("listaEspecialidades").addEventListener("click", function (ev) {
    var botao = ev.target.closest("[data-esp]");
    if (!botao || botao.disabled) return;
    if (estado.especialidade !== botao.dataset.esp) estado.profissional = null; // trocar de especialidade pede novo profissional
    estado.especialidade = botao.dataset.esp;
    desenharEspecialidades();
    atualizarRodape();
  });

  document.getElementById("listaProfissionais").addEventListener("click", function (ev) {
    var botao = ev.target.closest("[data-prof]");
    if (!botao) return;
    estado.profissional = especialidades[estado.especialidade].profissionais[+botao.dataset.prof];
    desenharProfissionais();
    atualizarRodape();
  });

  PacienteUI.calendario(document.getElementById("calendario"), {
    aoEscolher: function (dataISO) {
      estado.data = dataISO;
      estado.hora = null; // trocar o dia pede um novo horario
      desenharHorarios();
      atualizarRodape();
    }
  });

  var motivo = document.getElementById("motivoConsulta");
  motivo.maxLength = Paciente.limiteMotivo;
  document.getElementById("limiteMotivo").textContent = Paciente.limiteMotivo;
  motivo.addEventListener("input", function () {
    document.getElementById("contadorMotivo").textContent = motivo.value.length;
    atualizarRodape();
  });

  document.getElementById("btnVoltar").addEventListener("click", function () {
    if (estado.passo === 1) window.location.href = PAGINA_VOLTA;
    else mostrarPasso(estado.passo - 1);
  });
  document.getElementById("btnProximo").addEventListener("click", function () {
    if (!podeAvancar()) return;
    if (estado.passo === TOTAL_PASSOS) confirmar();
    else mostrarPasso(estado.passo + 1);
  });

  mostrarPasso(1);
});
