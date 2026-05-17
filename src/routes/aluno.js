// src/routes/aluno.js
const express = require('express');
const { exigirPerfil } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { Ficha, Curso, Matricula } = require('../models');
const router = express.Router();

const guard = exigirPerfil('aluno');

// Dashboard
router.get('/dashboard', guard, async (req, res) => {
  const uid = req.session.userId;
  const ficha = await Ficha.findOne({ utilizadorId: uid }).select('estado');
  const totalPedidos = await Matricula.countDocuments({ utilizadorId: uid });
  const aprovados = await Matricula.countDocuments({ utilizadorId: uid, estado: 'aprovado' });
  res.render('aluno/dashboard.njk', {
    pageTitle: 'Dashboard', ficha, totalPedidos, aprovados,
  });
});

// Ficha — GET
router.get('/ficha', guard, async (req, res) => {
  const uid = req.session.userId;
  const ficha = await Ficha.findOne({ utilizadorId: uid }).populate('cursoId');
  const cursos = await Curso.find({ ativo: true }).sort('nome');
  const podeEditar = !ficha || ['rascunho', 'rejeitada'].includes(ficha.estado);
  res.render('aluno/ficha.njk', { pageTitle: 'Ficha de Aluno', ficha, cursos, podeEditar, msg: null, erro: null });
});

// Ficha — POST (guardar/submeter)
router.post('/ficha', guard, (req, res, next) => {
  upload.single('foto')(req, res, (err) => {
    if (err) {
      req.uploadErro = err.message;
    }
    next();
  });
}, async (req, res) => {
  const uid = req.session.userId;
  let ficha = await Ficha.findOne({ utilizadorId: uid });
  const cursos = await Curso.find({ ativo: true }).sort('nome');
  const podeEditar = !ficha || ['rascunho', 'rejeitada'].includes(ficha.estado);

  if (!podeEditar) {
    return res.render('aluno/ficha.njk', { pageTitle: 'Ficha de Aluno', ficha, cursos, podeEditar, msg: null, erro: null });
  }

  if (req.uploadErro) {
    return res.render('aluno/ficha.njk', { pageTitle: 'Ficha de Aluno', ficha, cursos, podeEditar, msg: null, erro: req.uploadErro });
  }

  const { nome_completo, data_nascimento, nif, telefone, morada, curso_id, acao } = req.body;
  if (!nome_completo || !curso_id) {
    return res.render('aluno/ficha.njk', { pageTitle: 'Ficha de Aluno', ficha, cursos, podeEditar, msg: null, erro: 'Nome completo e curso são obrigatórios.' });
  }

  const fotoPath = req.file ? `uploads/fotos/${req.file.filename}` : (ficha?.foto || null);
  const estado = acao === 'submeter' ? 'submetida' : 'rascunho';

  if (!ficha) {
    ficha = new Ficha({
      utilizadorId: uid, nomeCompleto: nome_completo,
      dataNascimento: data_nascimento || null, nif, telefone, morada,
      foto: fotoPath, cursoId: curso_id, estado,
    });
  } else {
    ficha.nomeCompleto = nome_completo;
    ficha.dataNascimento = data_nascimento || null;
    ficha.nif = nif; ficha.telefone = telefone; ficha.morada = morada;
    if (fotoPath) ficha.foto = fotoPath;
    ficha.cursoId = curso_id; ficha.estado = estado; ficha.observacoes = null;
  }
  await ficha.save();
  ficha = await Ficha.findOne({ utilizadorId: uid }).populate('cursoId');
  const novoEditar = ['rascunho', 'rejeitada'].includes(ficha.estado);
  const msg = estado === 'submetida' ? 'Ficha submetida com sucesso!' : 'Rascunho guardado.';
  res.render('aluno/ficha.njk', { pageTitle: 'Ficha de Aluno', ficha, cursos, podeEditar: novoEditar, msg, erro: null });
});

// Matrícula — GET
router.get('/matricula', guard, async (req, res) => {
  const uid = req.session.userId;
  const fichaAprovada = await Ficha.findOne({ utilizadorId: uid, estado: 'aprovada' });
  const cursos = await Curso.find({ ativo: true }).sort('nome');
  res.render('aluno/matricula.njk', { pageTitle: 'Pedido de Matrícula', fichaAprovada, cursos, msg: null, erro: null });
});

// Matrícula — POST
router.post('/matricula', guard, async (req, res) => {
  const uid = req.session.userId;
  const fichaAprovada = await Ficha.findOne({ utilizadorId: uid, estado: 'aprovada' });
  const cursos = await Curso.find({ ativo: true }).sort('nome');

  if (!fichaAprovada) {
    return res.render('aluno/matricula.njk', { pageTitle: 'Pedido de Matrícula', fichaAprovada, cursos, msg: null, erro: 'Precisa de ter a ficha de aluno aprovada.' });
  }

  const { curso_id, ano_letivo } = req.body;
  if (!curso_id || !ano_letivo) {
    return res.render('aluno/matricula.njk', { pageTitle: 'Pedido de Matrícula', fichaAprovada, cursos, msg: null, erro: 'Selecione o curso e o ano letivo.' });
  }

  const dup = await Matricula.findOne({ utilizadorId: uid, cursoId: curso_id, anoLetivo: ano_letivo, estado: { $ne: 'rejeitado' } });
  if (dup) {
    return res.render('aluno/matricula.njk', { pageTitle: 'Pedido de Matrícula', fichaAprovada, cursos, msg: null, erro: 'Já existe um pedido ativo para este curso e ano letivo.' });
  }

  await Matricula.create({ utilizadorId: uid, cursoId: curso_id, anoLetivo: ano_letivo });
  res.render('aluno/matricula.njk', { pageTitle: 'Pedido de Matrícula', fichaAprovada, cursos, msg: 'Pedido de matrícula submetido com sucesso!', erro: null });
});

// Estado dos Pedidos
router.get('/estado', guard, async (req, res) => {
  const uid = req.session.userId;
  const pedidos = await Matricula.find({ utilizadorId: uid })
    .populate('cursoId', 'nome')
    .populate('decididoPor', 'nome')
    .sort({ criadoEm: -1 });
  res.render('aluno/estado.njk', { pageTitle: 'Estado dos Pedidos', pedidos });
});

module.exports = router;
