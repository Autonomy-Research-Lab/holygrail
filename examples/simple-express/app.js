import express from 'express';
// Intentionally a minimal vulnerable app for scanner testing
const app = express();

app.get('/healthz', (req, res) => res.send('ok'));

app.get('/admin', (req, res) => {
  // no auth here (intentional for sample)
  res.send('admin area');
});

app.get('/users', async (req, res) => {
  // Simulate N+1: this is just sample code
  const users = [{ id: 1 }, { id: 2 }];
  const out = [];
  for (const u of users) {
    // pretend DB call per user
    const details = await Promise.resolve({ id: u.id, name: `User${u.id}` });
    out.push(details);
  }
  res.json(out);
});

app.listen(3000, () => console.log('Example app listening on 3000'));
