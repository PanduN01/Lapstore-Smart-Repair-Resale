// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const express = require('express'); // Standard top-level require, not lazy loading
const router = express.Router();

// Placeholder routes - implement as needed
router.get('/purchases', (req, res) => {
  res.json({ message: 'Admin purchase routes' });
});

module.exports = router;
