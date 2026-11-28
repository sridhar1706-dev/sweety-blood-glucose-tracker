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

const list = async (req, res, next) => {
  try {
    const result = await readingService.listReadings({
      userId: req.auth.user.id,
      ...req.validatedQuery,
    });

    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const reading = await readingService.getReadingById({
      userId: req.auth.user.id,
      readingId: req.validatedParams.id,
    });

    res.status(200).json({ data: { reading } });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const reading = await readingService.updateReading({
      userId: req.auth.user.id,
      readingId: req.validatedParams.id,
      ...req.validatedBody,
    });

    res.status(200).json({ data: { reading } });
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    await readingService.deleteReading({
      userId: req.auth.user.id,
      readingId: req.validatedParams.id,
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

module.exports = { create, getById, list, remove, update };
