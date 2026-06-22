const validateSchema = (schema) => (req, res, next) => {
  try {
    schema.parse(req.body);
    next();
  } catch (error) {
    if (error.errors) {
      return res.status(400).json({ error: error.errors.map(e => e.message).join(', ') });
    }
    return res.status(400).json({ error: error.message || 'Invalid request data' });
  }
};

module.exports = validateSchema;
