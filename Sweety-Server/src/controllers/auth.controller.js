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

module.exports = { login, register };
