// src/routes/funcionario.js
const express = require('express');
const { exigirPerfil } = require('../middleware/auth');
const { Matricula, Pauta, UC, Plano, Avaliacao, Utilizador } = require('../models');
const router = express.Router();

const guard = exigirPerfil('funcionario');

// Dashboard
router.get('/dashboard', guard, async (req, res) => {
  const pendentes = await Matricula.countDocuments({ estado: 'pendente' });
  const aprovados = await Matricula.countDocuments({ estado: 'aprovado' });
  const pautas = await Pauta.countDocuments();
  res.render('funcionario/dashboard.njk', { pageTitle: 'Dashboard', pendentes, aprovados, pautas });
});

// Matrículas — GET
router.get('/matriculas', guard, async (req, res) => {
  const filtro = ['pendente', 'aprovado', 'rejeitado', 'todos'].includes(req.query.estado) ? req.query.estado : 'pendente';
  const query = filtro !== 'todos' ? { estado: filtro } : {};
  const pedidos = await Matricula.find(query)
    .populate('cursoId', 'nome')
    .populate('utilizadorId', 'nome email')
    .populate('decididoPor', 'nome')
    .sort({ criadoEm: -1 });
  res.render('funcionario/matriculas.njk', { pageTitle: 'Pedidos de Matrícula', pedidos, filtro, msg: null, erro: null });
});

// Matrículas — POST (decisão)
router.post('/matriculas', guard, async (req, res) => {
  const { pedido_id, acao, observacoes } = req.body;
  if (pedido_id && ['aprovado', 'rejeitado'].includes(acao)) {
    await Matricula.findByIdAndUpdate(pedido_id, {
      estado: acao,
      observacoes: observacoes || null,
      decididoPor: req.session.userId,
      decididoEm: new Date(),
    });
  }
  res.redirect('/funcionario/matriculas?estado=pendente&msg=ok');
});

// Pautas — GET
router.get('/pautas', guard, async (req, res) => {
  const msg = req.query.msg === 'ok' ? 'Operação realizada com sucesso.' : null;
  const ucs = await UC.find({ ativo: true }).sort('nome');
  const pautas = await Pauta.find()
    .populate('ucId', 'nome codigo')
    .populate('criadoPor', 'nome')
    .sort({ criadoEm: -1 });

  // Adicionar contagem de alunos
  const pautasComContagem = await Promise.all(pautas.map(async (p) => {
    const total = await Avaliacao.countDocuments({ pautaId: p._id });
    return { ...p.toObject(), totalAlunos: total };
  }));

  let pautaDetalhe = null;
  let avaliacoes = [];
  if (req.query.pauta) {
    pautaDetalhe = await Pauta.findById(req.query.pauta).populate('ucId', 'nome codigo');
    if (pautaDetalhe) {
      avaliacoes = await Avaliacao.find({ pautaId: req.query.pauta })
        .populate('alunoId', 'nome')
        .sort({ 'alunoId.nome': 1 });
    }
  }

  res.render('funcionario/pautas.njk', {
    pageTitle: 'Pautas de Avaliação', ucs, pautas: pautasComContagem,
    pautaDetalhe, avaliacoes, msg, erro: null,
  });
});

// Pautas — POST criar
router.post('/pautas/criar', guard, async (req, res) => {
  const { uc_id, ano_letivo, epoca } = req.body;
  if (!uc_id || !ano_letivo || !['Normal', 'Recurso', 'Especial'].includes(epoca)) {
    return res.redirect('/funcionario/pautas?erro=campos');
  }
  try {
    const pauta = await Pauta.create({ ucId: uc_id, anoLetivo: ano_letivo, epoca, criadoPor: req.session.userId });

    // Popular com alunos matriculados nesta UC (via plano de estudos)
    const planosUC = await Plano.find({ ucId: uc_id }).select('cursoId');
    const cursosUC = planosUC.map(p => p.cursoId);
    const matriculasAprovadasIds = await Matricula.find({
      cursoId: { $in: cursosUC }, anoLetivo: ano_letivo, estado: 'aprovado',
    }).distinct('utilizadorId');

    await Promise.all(matriculasAprovadasIds.map(alunoId =>
      Avaliacao.findOneAndUpdate(
        { pautaId: pauta._id, alunoId },
        { pautaId: pauta._id, alunoId },
        { upsert: true, new: true }
      )
    ));
    res.redirect('/funcionario/pautas?msg=ok');
  } catch (e) {
    if (e.code === 11000) return res.redirect('/funcionario/pautas?erro=duplicado');
    throw e;
  }
});

// Pautas — POST notas
router.post('/pautas/notas', guard, async (req, res) => {
  const { pauta_id } = req.body;
  const updates = [];
  for (const [key, value] of Object.entries(req.body)) {
    if (key.startsWith('nota_')) {
      const alunoId = key.replace('nota_', '');
      const nota = value === '' ? null : parseFloat(value);
      updates.push(
        Avaliacao.findOneAndUpdate(
          { pautaId: pauta_id, alunoId },
          { notaFinal: nota, editadoPor: req.session.userId, editadoEm: new Date() }
        )
      );
    }
  }
  await Promise.all(updates);
  res.redirect(`/funcionario/pautas?pauta=${pauta_id}&msg=ok`);
});

module.exports = router;
