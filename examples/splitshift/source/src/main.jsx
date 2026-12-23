import { createRoot, hydrateRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import './theme.css';
import App from './App.jsx';
const root = document.getElementById('root'), app = <MemoryRouter initialEntries={[root.dataset.at]}><App /></MemoryRouter>;
// As a sample it is two files that open from any folder, so each says where it starts. The build writes the landing page's words into
// sample.html (scripts/words.mjs); app.html starts empty.
if (root.firstChild) hydrateRoot(root, app); else createRoot(root).render(app);
