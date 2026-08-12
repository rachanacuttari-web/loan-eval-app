/**
 * ML Scoring — PLACEHOLDER
 * -----------------------------------
 * This is not a trained model. It exists so the API shape for a future
 * ML-based scorer is in place before you have labeled historical data.
 *
 * When you're ready to train a real model:
 *   1. Export rows from `applications` (see db.js) once you have enough
 *      labeled outcomes (did the loan actually default or get repaid?).
 *   2. Train a classifier (logistic regression / gradient boosting is a
 *      sane start for tabular credit data) offline, in Python or similar.
 *   3. Serve it behind an endpoint (e.g. a small FastAPI/Flask service,
 *      or ONNX Runtime in Node) and replace the body of `scoreWithML`
 *      below with a call to that endpoint.
 *   4. Keep the rules engine running alongside it — comparing rule-based
 *      vs ML decisions on the same applications is the easiest way to
 *      catch a model that's drifted or learned something you didn't intend.
 */

function scoreWithML(application) {
  return {
    modelVersion: "placeholder-v0",
    trained: false,
    probabilityOfDefault: null,
    message:
      "No ML model is trained yet. This endpoint is a stand-in for where a " +
      "real model's prediction would go once you have labeled historical " +
      "loan outcomes to train on. Use the rule-based /api/evaluate endpoint " +
      "for actual decisions in the meantime.",
  };
}

module.exports = { scoreWithML };
