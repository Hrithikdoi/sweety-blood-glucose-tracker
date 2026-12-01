import app from './app.js';
import { initSchema } from './db.js';

await initSchema(); // creates tables if they do not exist
app.listen(process.env.PORT || 4000, () => console.log(`Sweety API on :${process.env.PORT || 4000}`));
