import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import Incidentes from '@/pages/Incidentes';
import IncidenteDetalle from '@/pages/IncidenteDetalle';
import Mantenedores from '@/pages/Mantenedores';
import Consultas from '@/pages/Consultas';
import TareasActividades from '@/pages/TareasActividades';
import { Toaster } from "@/components/ui/toaster";

function App() {
  return (
    <Router>
      <Helmet>
        <title>Sistema de Gestión de Incidentes</title>
        <meta name="description" content="Sistema completo para la gestión y seguimiento de incidentes de TI" />
      </Helmet>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/incidentes" element={<Incidentes />} />
          <Route path="/incidentes/:id" element={<IncidenteDetalle />} />
          <Route path="/tareas" element={<TareasActividades />} />
          <Route path="/mantenedores" element={<Mantenedores />} />
          <Route path="/consultas" element={<Consultas />} />
        </Routes>
      </Layout>
      <Toaster />
    </Router>
  );
}

export default App;