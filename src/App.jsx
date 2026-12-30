import { ToastContainer } from './components/common/ToastContainer';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { AppRouter } from './routes/AppRouter';

export function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <AppRouter />
        <ToastContainer />
      </StoreProvider>
    </AuthProvider>
  );
}

export default App;
