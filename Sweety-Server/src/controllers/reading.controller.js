const readingService = require('../services/reading.service');

const create = async (req, res, next) => {
  try {
    const reading = await readingService.createReading({
      userId: req.auth.user.id,
      ...req.validatedBody,
    });

    res.status(201).json({
      data: { reading },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { create };
