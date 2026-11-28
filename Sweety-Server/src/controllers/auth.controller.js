const authService = require('../services/auth.service');

const register = async (req, res, next) => {
  try {
    const user = await authService.registerUser(req.validatedBody);

    res.status(201).json({
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const authentication = await authService.loginUser(req.validatedBody);

    res.status(200).json({
      data: authentication,
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logoutUser({
      sessionId: req.auth.sessionId,
      userId: req.auth.user.id,
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

const me = (req, res) => {
  res.status(200).json({
    data: { user: req.auth.user },
  });
};

module.exports = { login, logout, me, register };
