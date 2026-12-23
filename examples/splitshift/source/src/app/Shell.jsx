import { NavLink, Outlet } from 'react-router-dom';
import { CalendarDays, ArrowLeftRight, PoundSterling, Users, Settings } from 'lucide-react';
export default () => <div className="shell"><nav className="side"><div className="row" style={{ padding: '0 12px 18px' }}><img src="logo.svg" width="26" alt="" /><b>Splitshift</b></div>
  <NavLink to="/app/rota"><CalendarDays size={18} />Rota</NavLink><NavLink to="/app/swaps"><ArrowLeftRight size={18} />Swaps <span className="badge open">1</span></NavLink><NavLink to="/app/hours"><PoundSterling size={18} />Hours and wages</NavLink><a href="#"><Users size={18} />Team</a><a href="#"><Settings size={18} />Settings</a></nav><main className="main"><Outlet /></main></div>;
