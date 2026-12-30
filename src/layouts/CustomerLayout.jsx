import { Outlet } from 'react-router-dom';
import { Footer } from '../components/customer/Footer';
import { Navbar } from '../components/customer/Navbar';

export function CustomerLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
