import { Routes, Route } from 'react-router-dom';
import Landing from './Landing.jsx';
import Shell from './app/Shell.jsx'; import Rota from './app/Rota.jsx'; import Swaps from './app/Swaps.jsx'; import Hours from './app/Hours.jsx';
export default () => <Routes><Route path="/" element={<Landing />} /><Route path="/app" element={<Shell />}><Route path="rota" element={<Rota />} /><Route path="swaps" element={<Swaps />} /><Route path="hours" element={<Hours />} /></Route></Routes>;
