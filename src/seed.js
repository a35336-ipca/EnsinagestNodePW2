// src/seed.js — Dados iniciais de demonstração
require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const { Utilizador, Curso, UC, Plano } = require('./models');

async function seed() {
  await connectDB();

  console.log('🌱 A inserir dados de demonstração...');

  // Limpar coleções
  await Promise.all([
    Utilizador.deleteMany({}),
    Curso.deleteMany({}),
    UC.deleteMany({}),
    Plano.deleteMany({}),
  ]);

  // Password hash (Demo1234)
  const hash = await bcrypt.hash('Demo1234', 12);

  // Utilizadores
  await Utilizador.insertMany([
    { nome: 'Gestor Pedagógico',  email: 'gestor@ensinagest.pt',     passwordHash: hash, perfil: 'gestor' },
    { nome: 'Funcionário SA',     email: 'funcionario@ensinagest.pt', passwordHash: hash, perfil: 'funcionario' },
    { nome: 'Ana Silva',          email: 'aluno@ensinagest.pt',       passwordHash: hash, perfil: 'aluno' },
  ]);

  // Cursos
  const [ei, dm, ge] = await Curso.insertMany([
    { nome: 'Engenharia Informática', descricao: 'Licenciatura em Engenharia Informática' },
    { nome: 'Design Multimédia',      descricao: 'Licenciatura em Design e Multimédia' },
    { nome: 'Gestão de Empresas',     descricao: 'Licenciatura em Gestão de Empresas' },
  ]);

  // Unidades Curriculares
  const [pw1, pw2, bd1, so1, md1, di1] = await UC.insertMany([
    { nome: 'Programação Web I',    codigo: 'PW1', creditos: 6 },
    { nome: 'Programação Web II',   codigo: 'PW2', creditos: 6 },
    { nome: 'Base de Dados',        codigo: 'BD1', creditos: 6 },
    { nome: 'Sistemas Operativos',  codigo: 'SO1', creditos: 6 },
    { nome: 'Matemática Discreta',  codigo: 'MD1', creditos: 6 },
    { nome: 'Design de Interfaces', codigo: 'DI1', creditos: 6 },
  ]);

  // Plano de Estudos
  await Plano.insertMany([
    { cursoId: ei._id, ucId: pw1._id, ano: 1, semestre: 1 },
    { cursoId: ei._id, ucId: pw2._id, ano: 1, semestre: 2 },
    { cursoId: ei._id, ucId: bd1._id, ano: 1, semestre: 1 },
    { cursoId: ei._id, ucId: so1._id, ano: 2, semestre: 1 },
    { cursoId: ei._id, ucId: md1._id, ano: 1, semestre: 2 },
    { cursoId: dm._id, ucId: di1._id, ano: 1, semestre: 1 },
    { cursoId: dm._id, ucId: pw1._id, ano: 1, semestre: 2 },
    { cursoId: dm._id, ucId: pw2._id, ano: 2, semestre: 1 },
  ]);

  console.log('✅ Seed concluído!');
  console.log('   Contas de demonstração (password: Demo1234):');
  console.log('   - gestor@ensinagest.pt');
  console.log('   - funcionario@ensinagest.pt');
  console.log('   - aluno@ensinagest.pt');
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });
