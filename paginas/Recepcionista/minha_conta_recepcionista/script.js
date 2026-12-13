// Minha Conta da recepcao: mostra os dados do cadastro da recepcionista logada.
// Os dados vem de compartilhado/perfil_recepcao.js (PerfilRecepcao).

var PAGINA_LOGIN = "../../tela_login/fluxconnect_login_enxuto/index.html";
var CPF_MASCARADO = "***.***.***-**";
var meses = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

var cpfVisivel = false;
var cpfCompleto = "";

// "1996-03-14" -> "14/03/1996"
function formatarData(iso) {
  if (!iso) return "—";
  var p = iso.split("-");
  return p[2] + "/" + p[1] + "/" + p[0];
}

// "2023-02-06" -> "fevereiro de 2023"
function mesAno(iso) {
  if (!iso) return "—";
  var p = iso.split("-");
  return meses[Number(p[1]) - 1] + " de " + p[0];
}

function preencher(id, valor) {
  document.getElementById(id).textContent = valor || "—";
}

function mostrarCpf() {
  var botao = document.getElementById("btnMostrarCpf");
  preencher("dadoCpf", cpfVisivel ? cpfCompleto : CPF_MASCARADO);
  botao.textContent = cpfVisivel ? "Ocultar" : "Mostrar";
  botao.setAttribute("aria-pressed", cpfVisivel);
  botao.setAttribute("aria-label", cpfVisivel ? "Ocultar CPF" : "Mostrar CPF");
}

function montar(p) {
  var end = p.endereco || {};

  // cabecalho
  PerfilEdicao.desenharAvatar(document.getElementById("contaAvatar"), p.foto, PerfilRecepcao.iniciais(p.nomeCompleto || p.nome));
  preencher("contaNome", p.nome);
  preencher("contaEmail", p.email);
  preencher("contaCargo", p.cargo);
  preencher("contaMatricula", "Matrícula " + p.matricula);
  preencher("contaDesde", mesAno(p.admissao));

  // dados pessoais
  preencher("dadoNome", p.nomeCompleto);
  cpfCompleto = p.cpf;
  mostrarCpf();
  preencher("dadoNascimento", formatarData(p.nascimento));
  preencher("dadoSexo", p.sexo);

  // contato
  preencher("dadoCelular", p.celular);
  preencher("dadoEmail", p.email);
  preencher("dadoRamal", p.ramal);

  // dados profissionais
  preencher("dadoUnidade", p.unidade);
  preencher("dadoTurno", p.turno);

  // endereco
  preencher("dadoRua", end.rua);
  preencher("dadoNumero", end.numero);
  preencher("dadoBairro", end.bairro);
  preencher("dadoCidade", end.cidade && end.uf ? end.cidade + " - " + end.uf : end.cidade);
  preencher("dadoEstado", end.estado);
  preencher("dadoCep", end.cep);
}

function configurarCpf() {
  document.getElementById("btnMostrarCpf").addEventListener("click", function () {
    cpfVisivel = !cpfVisivel;
    mostrarCpf();
  });
}

// janela "Editar dados": pessoais, contato, endereco e foto (CPF, cargo e vinculo ficam bloqueados)
function configurarEdicao() {
  document.getElementById("btnEditar").addEventListener("click", function () {
    var p = PerfilRecepcao.dados();
    var e = p.endereco || {};
    PerfilEdicao.abrir({
      titulo: "Editar dados",
      sub: "Atualize suas informações e a foto do perfil.",
      iniciais: PerfilRecepcao.iniciais(p.nomeCompleto || p.nome),
      foto: p.foto,
      campos: [
        { id: "nomeCompleto", rotulo: "Nome completo", valor: p.nomeCompleto, largo: true, obrigatorio: true, maxlength: 80 },
        { id: "nome", rotulo: "Nome de exibição", valor: p.nome, obrigatorio: true, maxlength: 30, dica: "Aparece no menu lateral." },
        { id: "cpf", rotulo: "CPF", valor: p.cpf, bloqueado: true },
        { id: "nascimento", rotulo: "Data de nascimento", tipo: "date", valor: p.nascimento },
        { id: "sexo", rotulo: "Sexo", tipo: "select", valor: p.sexo, opcoes: ["Feminino", "Masculino", "Outro", "Prefiro não informar"] },
        { id: "celular", rotulo: "Celular (WhatsApp)", tipo: "tel", valor: p.celular, mascara: "telefone", maxlength: 15, obrigatorio: true },
        { id: "email", rotulo: "E-mail", tipo: "email", valor: p.email, obrigatorio: true, maxlength: 80 },
        { id: "ramal", rotulo: "Ramal da recepção", valor: p.ramal, mascara: "numero", maxlength: 8 },
        { id: "rua", rotulo: "Rua", valor: e.rua, maxlength: 80 },
        { id: "numero", rotulo: "Número", valor: e.numero, maxlength: 8 },
        { id: "bairro", rotulo: "Bairro", valor: e.bairro, maxlength: 60 },
        { id: "cidade", rotulo: "Cidade", valor: e.cidade, maxlength: 60 },
        { id: "uf", rotulo: "UF", valor: e.uf, maxlength: 2 },
        { id: "estado", rotulo: "Estado", valor: e.estado, maxlength: 40 },
        { id: "cep", rotulo: "CEP", valor: e.cep, mascara: "cep", maxlength: 9 }
      ],
      aoSalvar: function (v, foto) {
        var novos = {
          nomeCompleto: v.nomeCompleto, nome: v.nome, nascimento: v.nascimento, sexo: v.sexo,
          celular: v.celular, email: v.email, ramal: v.ramal,
          endereco: { rua: v.rua, numero: v.numero, bairro: v.bairro, cidade: v.cidade, uf: v.uf.toUpperCase(), estado: v.estado, cep: v.cep }
        };
        if (foto !== undefined) novos.foto = foto;
        if (!PerfilRecepcao.salvar(novos)) return "Não foi possível salvar: a foto é grande demais para o navegador. Tente outra imagem.";
        FluxConfirmacao.sucesso("Dados atualizados com sucesso!");
      }
    });
  });
}

// confirmacao antes de sair da conta
function configurarSair() {
  var modal = document.getElementById("modalSair");
  var btnSair = document.getElementById("btnSair");
  var btnCancelar = document.getElementById("btnCancelarSair");

  function abrir() {
    modal.classList.add("visivel");
    btnCancelar.focus();
  }

  function fechar() {
    if (!modal.classList.contains("visivel")) return;
    modal.classList.remove("visivel");
    btnSair.focus();
  }

  btnSair.addEventListener("click", abrir);
  btnCancelar.addEventListener("click", fechar);

  // fecha ao clicar fora da caixa ou apertar ESC
  modal.addEventListener("click", function (e) {
    if (e.target === modal) fechar();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") fechar();
  });

  document.getElementById("btnConfirmarSair").addEventListener("click", function () {
    ["perfil", "nomeUsuario", "emailUsuario"].forEach(function (k) { sessionStorage.removeItem(k); });
    window.location.href = PAGINA_LOGIN;
  });
}

document.addEventListener("DOMContentLoaded", function () {
  configurarCpf();
  configurarEdicao();
  configurarSair();
  PerfilRecepcao.aoAtualizar(montar); // refaz a tela se o perfil mudar em outra aba
});
