const express = require('express');
const next = require('next');
const path = require('path');
const http = require('http');

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = express();
  server.use(express.json());
  
  server.use('/images', express.static(path.join(__dirname, 'images')));
  server.use('/lib', express.static(path.join(__dirname, 'lib')));
  
  const API_HOST = 'localhost';
  const API_PORT = 3001;

  function proxyJson(req, res, pathname, method = 'GET', bodyObj) {
    const bodyStr = bodyObj ? JSON.stringify(bodyObj) : undefined;
    const options = {
      host: API_HOST,
      port: API_PORT,
      path: pathname,
      method,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        ...(bodyStr ? { 'Content-Length': Buffer.byteLength(bodyStr) } : {})
      }
    };
    const proxyReq = http.request(options, proxyRes => {
      let data = '';
      proxyRes.on('data', chunk => (data += chunk));
      proxyRes.on('end', () => {
        res.status(proxyRes.statusCode || 500);
        const contentType = proxyRes.headers['content-type'] || '';
        if (contentType.includes('application/json')) {
          try { res.json(JSON.parse(data)); } catch { res.send(data); }
        } else {
          res.setHeader('Content-Type', contentType || 'text/plain');
          res.send(data);
        }
      });
    });
    proxyReq.on('error', () => res.status(502).json({ error: 'Bad gateway to mock API' }));
    if (bodyStr) proxyReq.write(bodyStr);
    proxyReq.end();
  }

  server.post('/login', (req, res) => proxyJson(req, res, '/login', 'POST', req.body));
  server.post('/logout', (req, res) => proxyJson(req, res, '/logout', 'POST', req.body));
  server.get('/games', (req, res) => proxyJson(req, res, '/games', 'GET'));
  server.get('/categories', (req, res) => proxyJson(req, res, '/categories', 'GET'));

  server.all('*', (req, res) => handle(req, res));

  const port = process.env.PORT || 3000;
  server.listen(port, err => {
    if (err) throw err;
    console.log(`> Ready on http://localhost:${port}`);
  });
});
