// src/middleware/auth.js — Autenticação e autorização

function exigirLogin(req, res, next) {
  if (!req.session.userId) {
    return res.redirect('/');
  }
  next();
}

function exigirPerfil(...perfis) {
  return [
    exigirLogin,
    (req, res, next) => {
      if (!perfis.includes(req.session.perfil)) {
        return res.status(403).render('shared/403.njk');
      }
      next();
    },
  ];
}

// Injeta variáveis de sessão nos templates
function sessionLocals(req, res, next) {
  res.locals.sessionUser = req.session.userId
    ? { id: req.session.userId, nome: req.session.nome, perfil: req.session.perfil }
    : null;
  res.locals.perfil = req.session.perfil || '';
  res.locals.nomeUser = req.session.nome || '';
  next();
}

module.exports = { exigirLogin, exigirPerfil, sessionLocals };
