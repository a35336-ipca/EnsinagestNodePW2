// server.js — Ponto de entrada da aplicação EnsinaGest
require('dotenv').config();

const express     = require('express');
const path        = require('path');
const session     = require('express-session');
const MongoStore  = require('connect-mongo');
const nunjucks    = require('nunjucks');
const connectDB   = require('./config/db');
const { sessionLocals } = require('./src/middleware/auth');

// Rotas
const authRouter        = require('./src/routes/auth');
const alunoRouter       = require('./src/routes/aluno');
const funcionarioRouter = require('./src/routes/funcionario');
const gestorRouter      = require('./src/routes/gestor');

const app = express();

// ── Ligar ao MongoDB ──────────────────────────────────────────
connectDB();

// ── Nunjucks ──────────────────────────────────────────────────
const env = nunjucks.configure(path.join(__dirname, 'src/views'), {
  autoescape: true,
  express: app,
  watch: process.env.NODE_ENV === 'development',
});

// Filtro de formatação de data
env.addFilter('dateFmt', (val) => {
  if (!val) return '—';
  const d = new Date(val);
  if (isNaN(d)) return String(val);
  return d.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' });
});

// Filtro capitalize
env.addFilter('capitalize', (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
});

app.set('view engine', 'njk');

// ── Middlewares ───────────────────────────────────────────────
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Sessão com MongoDB Store
app.use(session({
  secret: process.env.SESSION_SECRET || 'ensinagest_secret',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI || 'mongodb://localhost:27017/ensinagest',
    ttl: parseInt(process.env.SESSION_LIFETIME || '3600000') / 1000,
  }),
  cookie: {
    maxAge: parseInt(process.env.SESSION_LIFETIME || '3600000'),
    httpOnly: true,
    sameSite: 'lax',
  },
}));

// Variáveis de sessão disponíveis nos templates
app.use(sessionLocals);

// ── Rotas ─────────────────────────────────────────────────────
app.use('/',            authRouter);
app.use('/aluno',       alunoRouter);
app.use('/funcionario', funcionarioRouter);
app.use('/gestor',      gestorRouter);

// ── 404 ───────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).send('<h2>404 — Página não encontrada</h2><a href="/">Voltar ao início</a>');
});

// ── Error handler ─────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('<h2>Erro interno do servidor</h2><pre>' + (process.env.NODE_ENV === 'development' ? err.stack : '') + '</pre>');
});

// ── Iniciar servidor ──────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 EnsinaGest a correr em http://localhost:${PORT}`);
  console.log(`   Ambiente: ${process.env.NODE_ENV || 'development'}`);
});
