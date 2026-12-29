const filter = require("leo-profanity");
const ApiError = require("../utils/ApiError");

// The library covers English. Add Roman Urdu words to this list.
const CUSTOM_WORDS = [];
filter.add(CUSTOM_WORDS);

/**
 * Reject the request when any of the listed body fields contains offensive words.
 * Fields may hold a string or an array of strings.
 * @param {string[]} fields
 */
function blockProfanity(fields) {
  return (req, _res, next) => {
    const badField = fields.find((field) =>
      [req.body?.[field]].flat().some((value) => typeof value === "string" && filter.check(value)),
    );

    if (badField) {
      return next(new ApiError(400, `Please remove offensive language from: ${badField}.`));
    }
    next();
  };
}

module.exports = { blockProfanity };
