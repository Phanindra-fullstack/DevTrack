const Counter = require('../models/Counter');

// Atomically increments a per-prefix sequence (e.g., "DTK" -> "DTK-1", "DTK-2")
async function getNextKey(prefix) {
  const normalizedPrefix = String(prefix).toUpperCase().trim();
  const counter = await Counter.findByIdAndUpdate(
    normalizedPrefix,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `${normalizedPrefix}-${counter.seq}`;
}

module.exports = { getNextKey };
