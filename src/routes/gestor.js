// src/routes/gestor.js
const express = require('express');
const { exigirPerfil } = require('../middleware/auth');
const { Curso, UC, Plano, Ficha, Matricula } = require('../models');
const router = express.Router();

const guard = exigirPerfil('gestor');

// Dashboard
router.get('/dashboard', guard, async (req, res) => {
  const cursos    = await Curso.countDocuments({ ativo: true });
  const ucs       = await UC.countDocuments({ ativo: true });
  const fichasPend  = await Ficha.countDocuments({ estado: 'submetida' });
  const fichasAprov = await Ficha.countDocuments({ estado: 'aprovada' });
  res.render('gestor/dashboard.njk', { pageTitle: 'Dashboard', cursos, ucs, fichasPend, fichasAprov });
});

// ── Cursos ──────────────────────────────────────────────────

router.get('/cursos', guard, async (req, res) => {
  const cursos = await Curso.find().sort({ ativo: -1, nome: 1 });
  res.render('gestor/cursos.njk', { pageTitle: 'Gestão de Cursos', cursos, msg: req.query.msg || null, erro: null });
});

router.post('/cursos', guard, async (req, res) => {
  const { acao, id, nome, descricao } = req.body;
  try {
    if (acao === 'criar') {
      if (!nome) return res.redirect('/gestor/cursos?erro=nome');
      await Curso.create({ nome: nome.trim(), descricao: descricao?.trim() || '' });
    } else if (acao === 'editar') {
      if (!nome) return res.redirect('/gestor/cursos?erro=nome');
      await Curso.findByIdAndUpdate(id, { nome: nome.trim(), descricao: descricao?.trim() || '' });
    } else if (acao === 'desativar') {
      await Curso.findByIdAndUpdate(id, { ativo: false });
    } else if (acao === 'ativar') {
      await Curso.findByIdAndUpdate(id, { ativo: true });
    }
    res.redirect('/gestor/cursos?msg=ok');
  } catch (e) {
    res.redirect('/gestor/cursos?erro=geral');
  }
});

// ── Unidades Curriculares ────────────────────────────────────

router.get('/ucs', guard, async (req, res) => {
  const ucs = await UC.find().sort({ ativo: -1, nome: 1 });
  res.render('gestor/ucs.njk', { pageTitle: 'Unidades Curriculares', ucs, msg: req.query.msg || null, erro: req.query.erro || null });
});

router.post('/ucs', guard, async (req, res) => {
  const { acao, id, nome, codigo, creditos } = req.body;
  try {
    if (acao === 'criar') {
      if (!nome || !codigo) return res.redirect('/gestor/ucs?erro=campos');
      await UC.create({ nome: nome.trim(), codigo: codigo.trim().toUpperCase(), creditos: creditos !== '' ? parseFloat(creditos) : null });
    } else if (acao === 'editar') {
      if (!nome || !codigo) return res.redirect('/gestor/ucs?erro=campos');
      await UC.findByIdAndUpdate(id, { nome: nome.trim(), codigo: codigo.trim().toUpperCase(), creditos: creditos !== '' ? parseFloat(creditos) : null });
    } else if (acao === 'desativar') {
      await UC.findByIdAndUpdate(id, { ativo: false });
    } else if (acao === 'ativar') {
      await UC.findByIdAndUpdate(id, { ativo: true });
    }
    res.redirect('/gestor/ucs?msg=ok');
  } catch (e) {
    if (e.code === 11000) return res.redirect('/gestor/ucs?erro=codigo_duplicado');
    res.redirect('/gestor/ucs?erro=geral');
  }
});

// ── Plano de Estudos ─────────────────────────────────────────

router.get('/plano', guard, async (req, res) => {
  const cursos = await Curso.find({ ativo: true }).sort('nome');
  const ucs    = await UC.find({ ativo: true }).sort('nome');
  const cursoId = req.query.curso || (cursos[0]?._id.toString() || null);

  let plano = [];
  let cursoNome = '';
  if (cursoId) {
    plano = await Plano.find({ cursoId })
      .populate('ucId', 'nome codigo creditos')
      .sort({ ano: 1, semestre: 1 });
    const c = cursos.find(c => c._id.toString() === cursoId);
    cursoNome = c?.nome || '';
  }

  // Agrupar por ano/semestre
  const grupos = {};
  for (const p of plano) {
    if (!grupos[p.ano]) grupos[p.ano] = {};
    if (!grupos[p.ano][p.semestre]) grupos[p.ano][p.semestre] = [];
    grupos[p.ano][p.semestre].push(p);
  }

  res.render('gestor/plano.njk', {
    pageTitle: 'Planos de Estudo', cursos, ucs, cursoId, cursoNome, grupos,
    msg: req.query.msg || null, erro: req.query.erro || null,
  });
});

router.post('/plano', guard, async (req, res) => {
  const { acao, curso_id, uc_id, ano, semestre, plano_id } = req.body;
  if (acao === 'adicionar') {
    if (!curso_id || !uc_id || !ano || !semestre) return res.redirect(`/gestor/plano?curso=${curso_id}&erro=campos`);
    try {
      await Plano.create({ cursoId: curso_id, ucId: uc_id, ano: parseInt(ano), semestre: parseInt(semestre) });
      res.redirect(`/gestor/plano?curso=${curso_id}&msg=ok`);
    } catch (e) {
      if (e.code === 11000) return res.redirect(`/gestor/plano?curso=${curso_id}&erro=duplicado`);
      throw e;
    }
  } else if (acao === 'remover') {
    const plano = await Plano.findByIdAndDelete(plano_id);
    res.redirect(`/gestor/plano?curso=${plano?.cursoId || curso_id}&msg=ok`);
  }
});

// ── Fichas de Aluno ──────────────────────────────────────────

router.get('/fichas', guard, async (req, res) => {
  const filtro = ['submetida', 'aprovada', 'rejeitada', 'todos'].includes(req.query.estado) ? req.query.estado : 'submetida';
  const query  = filtro !== 'todos' ? { estado: filtro } : {};
  const fichas = await Ficha.find(query)
    .populate('utilizadorId', 'nome email')
    .populate('cursoId', 'nome')
    .populate('validadoPor', 'nome')
    .sort({ atualizadoEm: -1 });
  res.render('gestor/fichas.njk', {
    pageTitle: 'Fichas de Aluno', fichas, filtro, msg: req.query.msg || null,
  });
});

router.post('/fichas', guard, async (req, res) => {
  const { ficha_id, acao, observacoes } = req.body;
  if (ficha_id && ['aprovada', 'rejeitada'].includes(acao)) {
    await Ficha.findByIdAndUpdate(ficha_id, {
      estado: acao,
      observacoes: observacoes || null,
      validadoPor: req.session.userId,
      validadoEm:  new Date(),
    });
  }
  res.redirect('/gestor/fichas?msg=ok');
});

module.exports = router;
