// src/models/index.js — Todos os modelos Mongoose
const mongoose = require('mongoose');
const { Schema } = mongoose;

// ──────────────────────────────────────────────
// Utilizador
// ──────────────────────────────────────────────
const utilizadorSchema = new Schema({
  nome:          { type: String, required: true },
  email:         { type: String, required: true, unique: true, lowercase: true },
  passwordHash:  { type: String, required: true },
  perfil:        { type: String, enum: ['aluno', 'funcionario', 'gestor'], required: true },
  ativo:         { type: Boolean, default: true },
  criadoEm:     { type: Date, default: Date.now },
});
const Utilizador = mongoose.model('Utilizador', utilizadorSchema);

// ──────────────────────────────────────────────
// Curso
// ──────────────────────────────────────────────
const cursoSchema = new Schema({
  nome:      { type: String, required: true },
  descricao: { type: String, default: '' },
  ativo:     { type: Boolean, default: true },
  criadoEm:  { type: Date, default: Date.now },
});
const Curso = mongoose.model('Curso', cursoSchema);

// ──────────────────────────────────────────────
// Unidade Curricular
// ──────────────────────────────────────────────
const ucSchema = new Schema({
  nome:     { type: String, required: true },
  codigo:   { type: String, required: true, unique: true, uppercase: true },
  creditos: { type: Number, default: null },
  ativo:    { type: Boolean, default: true },
});
const UC = mongoose.model('UC', ucSchema);

// ──────────────────────────────────────────────
// Plano de Estudos
// ──────────────────────────────────────────────
const planoSchema = new Schema({
  cursoId:   { type: Schema.Types.ObjectId, ref: 'Curso', required: true },
  ucId:      { type: Schema.Types.ObjectId, ref: 'UC', required: true },
  ano:       { type: Number, required: true, min: 1, max: 4 },
  semestre:  { type: Number, required: true, min: 1, max: 2 },
});
planoSchema.index({ cursoId: 1, ucId: 1, ano: 1, semestre: 1 }, { unique: true });
const Plano = mongoose.model('Plano', planoSchema);

// ──────────────────────────────────────────────
// Ficha do Aluno
// ──────────────────────────────────────────────
const fichaSchema = new Schema({
  utilizadorId:    { type: Schema.Types.ObjectId, ref: 'Utilizador', required: true, unique: true },
  nomeCompleto:    { type: String, required: true },
  dataNascimento:  { type: Date, default: null },
  nif:             { type: String, default: '' },
  telefone:        { type: String, default: '' },
  morada:          { type: String, default: '' },
  foto:            { type: String, default: null },
  cursoId:         { type: Schema.Types.ObjectId, ref: 'Curso', default: null },
  estado:          { type: String, enum: ['rascunho', 'submetida', 'aprovada', 'rejeitada'], default: 'rascunho' },
  observacoes:     { type: String, default: null },
  validadoPor:     { type: Schema.Types.ObjectId, ref: 'Utilizador', default: null },
  validadoEm:      { type: Date, default: null },
  atualizadoEm:    { type: Date, default: Date.now },
});
fichaSchema.pre('save', function (next) { this.atualizadoEm = new Date(); next(); });
const Ficha = mongoose.model('Ficha', fichaSchema);

// ──────────────────────────────────────────────
// Pedido de Matrícula
// ──────────────────────────────────────────────
const matriculaSchema = new Schema({
  utilizadorId:  { type: Schema.Types.ObjectId, ref: 'Utilizador', required: true },
  cursoId:       { type: Schema.Types.ObjectId, ref: 'Curso', required: true },
  anoLetivo:     { type: String, required: true },
  estado:        { type: String, enum: ['pendente', 'aprovado', 'rejeitado'], default: 'pendente' },
  observacoes:   { type: String, default: null },
  decididoPor:   { type: Schema.Types.ObjectId, ref: 'Utilizador', default: null },
  decididoEm:    { type: Date, default: null },
  criadoEm:      { type: Date, default: Date.now },
});
const Matricula = mongoose.model('Matricula', matriculaSchema);

// ──────────────────────────────────────────────
// Pauta
// ──────────────────────────────────────────────
const pautaSchema = new Schema({
  ucId:      { type: Schema.Types.ObjectId, ref: 'UC', required: true },
  anoLetivo: { type: String, required: true },
  epoca:     { type: String, enum: ['Normal', 'Recurso', 'Especial'], required: true },
  criadoPor: { type: Schema.Types.ObjectId, ref: 'Utilizador', required: true },
  criadoEm:  { type: Date, default: Date.now },
});
pautaSchema.index({ ucId: 1, anoLetivo: 1, epoca: 1 }, { unique: true });
const Pauta = mongoose.model('Pauta', pautaSchema);

// ──────────────────────────────────────────────
// Avaliação
// ──────────────────────────────────────────────
const avaliacaoSchema = new Schema({
  pautaId:    { type: Schema.Types.ObjectId, ref: 'Pauta', required: true },
  alunoId:    { type: Schema.Types.ObjectId, ref: 'Utilizador', required: true },
  notaFinal:  { type: Number, default: null, min: 0, max: 20 },
  editadoPor: { type: Schema.Types.ObjectId, ref: 'Utilizador', default: null },
  editadoEm:  { type: Date, default: null },
});
avaliacaoSchema.index({ pautaId: 1, alunoId: 1 }, { unique: true });
const Avaliacao = mongoose.model('Avaliacao', avaliacaoSchema);

module.exports = { Utilizador, Curso, UC, Plano, Ficha, Matricula, Pauta, Avaliacao };
