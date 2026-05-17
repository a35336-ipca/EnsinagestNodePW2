// src/routes/auth.js — Login e Logout
const express = require('express');
const bcrypt = require('bcryptjs');
const { Utilizador } = require('../models');
const router = express.Router();

// GET / — Página de login
router.get('/', (req, res) => {
  if (req.session.userId) {
    return res.redirect(`/${req.session.perfil}/dashboard`);
  }
  res.render('login.njk', { erro: null, expired: req.query.expired });
});

// POST / — Processar login
router.post('/', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.render('login.njk', { erro: 'Preencha todos os campos.', expired: null });
  }
  try {
    const user = await Utilizador.findOne({ email: email.trim().toLowerCase(), ativo: true });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.render('login.njk', { erro: 'Credenciais inválidas. Tente novamente.', expired: null });
    }
    // Regenerar sessão
    req.session.regenerate((err) => {
      if (err) return res.render('login.njk', { erro: 'Erro interno. Tente novamente.', expired: null });
      req.session.userId = user._id.toString();
      req.session.nome   = user.nome;
      req.session.perfil = user.perfil;
      req.session.lastActivity = Date.now();
      res.redirect(`/${user.perfil}/dashboard`);
    });
  } catch (e) {
    console.error(e);
    res.render('login.njk', { erro: 'Erro interno.', expired: null });
  }
});

// GET /logout
router.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

module.exports = router;
