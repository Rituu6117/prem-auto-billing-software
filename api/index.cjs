const { createApiApp } = require("./_app.cjs");

const app = createApiApp();

function handler(req, res) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      res.removeListener("finish", onDone);
      res.removeListener("close", onDone);
      res.removeListener("error", onError);
    };
    const onDone = () => {
      cleanup();
      resolve();
    };
    const onError = (err) => {
      cleanup();
      reject(err);
    };

    res.once("finish", onDone);
    res.once("close", onDone);
    res.once("error", onError);

    try {
      app(req, res);
    } catch (err) {
      cleanup();
      reject(err);
    }
  });
}

module.exports = handler;
module.exports.config = {
  api: {
    bodyParser: false,
  },
};
