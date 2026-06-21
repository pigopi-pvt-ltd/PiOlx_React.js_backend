const express = require('express');
const app = express();
const server = app.listen(5000, () => {
  console.log('Listening on', server.address().port);
});
