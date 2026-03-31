import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AssetProvider } from './context/AssetContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Assets from './pages/Assets';
import Services from './pages/Services';
import Reports from './pages/Reports';
import FAQ from './pages/FAQ';
import Contact from './pages/Contact';
import Dashboard from './pages/Dashboard';
import Maintenance from './pages/Maintenance';

function App() {
  return (
    <AssetProvider>
      <Router>
        <div className="min-h-screen bg-background text-primary selection:bg-blue-500/30">
          <Navbar />
          <main>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/assets" element={<Assets />} />
              <Route path="/services" element={<Services />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/faq" element={<FAQ />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/maintenance" element={<Maintenance />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
    </AssetProvider>
  );
}

export default App;
