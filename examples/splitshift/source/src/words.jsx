import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App.jsx';
export const words = (path) => renderToString(<StaticRouter location={path}><App /></StaticRouter>);
