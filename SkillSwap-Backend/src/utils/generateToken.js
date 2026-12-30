const jwt = require("jsonwebtoken");
const { env } = require("../config/env");

/**
 * Sign a JWT token for the authenticated student.
 * @param {string} studentId
 * @returns {string}
 */
function generateToken(studentId) {
  return jwt.sign({ id: studentId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

module.exports = generateToken;
