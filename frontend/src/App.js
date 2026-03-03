// src/App.js
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import './styles/main.css';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="*"
                element={
                  <div className="not-found">
                    <span className="not-found-code">404</span>
                    <p>This page doesn't exist.</p>
                    <a href="/" className="btn btn-primary">Back to events</a>
                  </div>
                }
              />
            </Routes>
          </main>
          <footer className="footer">
            <div className="container">
              <span>Sydney Events</span>
              <span className="footer-dot">·</span>
              <span>Scraped & updated hourly</span>
              <span className="footer-dot">·</span>
              <span>© {new Date().getFullYear()}</span>
            </div>
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
