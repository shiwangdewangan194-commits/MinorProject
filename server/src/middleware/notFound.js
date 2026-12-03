function notFound(req, res) {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: `API endpoint '${req.method} ${req.originalUrl}' not found.`,
  });
}

module.exports = notFound;
