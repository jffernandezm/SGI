import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { Plus, Search, Filter, Eye, Calendar, User, AlertTriangle, ChevronsRight, ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIncidents } from '@/context/IncidentContext';
import NuevoIncidenteModal from '@/components/NuevoIncidenteModal';

const Incidentes = () => {
  const { incidentes, loading, estadosIncidente, recursos, empresas, etapas } = useIncidents();
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEstadoNombre, setFilterEstadoNombre] = useState('');
  const [filterEstadoGeneral, setFilterEstadoGeneral] = useState('');
  const [filterPrioridad, setFilterPrioridad] = useState('');
  const [filterRecurso, setFilterRecurso] = useState('');
  const [filterEtapa, setFilterEtapa] = useState('');
  const [showNuevoModal, setShowNuevoModal] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'descending' });

  useEffect(() => {
    if (location.state?.filter) {
      const { estadoNombre, estadoGeneral, recurso, etapa } = location.state.filter;
      setFilterEstadoNombre(estadoNombre || '');
      setFilterEstadoGeneral(estadoGeneral || '');
      setFilterRecurso(recurso || '');
      setFilterEtapa(etapa || '');
    }
  }, [location.state]);

  const uniqueEstados = useMemo(() => {
    const estadosMap = new Map();
    estadosIncidente.forEach(estado => {
      if (!estadosMap.has(estado.nombre)) {
        estadosMap.set(estado.nombre, estado);
      }
    });
    return Array.from(estadosMap.values()).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [estadosIncidente]);
  
  const recursosEntersoft = useMemo(() => {
    const entesoftId = empresas.find(e => e.nombre === 'Entersoft')?.id;
    if (!entesoftId) return [];
    return recursos.filter(r => r.empresa_id === entesoftId).sort((a,b) => a.nombre.localeCompare(b.nombre));
  }, [recursos, empresas]);

  const sortedEtapas = useMemo(() => {
    return [...etapas].sort((a, b) => a.orden - b.orden);
  }, [etapas]);

  const isOverdue = (fechaCompromiso, estadoGeneral) => {
    if (!fechaCompromiso || estadoGeneral === 'Cerrado') return false;
    return new Date(fechaCompromiso) < new Date();
  };

  const incidentesFiltradosYOrdenados = useMemo(() => {
    let filtrados = incidentes.filter(incidente => {
      const matchSearch = incidente.numero.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         incidente.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (incidente.sistema && incidente.sistema.toLowerCase().includes(searchTerm.toLowerCase()));
      
      let matchEstado = true;
      if (filterEstadoNombre) {
        if (filterEstadoNombre === 'vencidos') matchEstado = isOverdue(incidente.fecha_compromiso, incidente.estado_general);
        else matchEstado = incidente.estado === filterEstadoNombre;
      }

      const matchEstadoGeneral = !filterEstadoGeneral || incidente.estado_general === filterEstadoGeneral;
      const matchPrioridad = !filterPrioridad || incidente.prioridad === filterPrioridad;
      const matchRecurso = !filterRecurso || incidente.asignado_a_id === filterRecurso;
      const matchEtapa = !filterEtapa || incidente.etapa_id === filterEtapa;
      
      return matchSearch && matchEstado && matchEstadoGeneral && matchPrioridad && matchRecurso && matchEtapa;
    });

    if (sortConfig.key !== null) {
      filtrados.sort((a, b) => {
        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];

        if (sortConfig.key === 'dias') {
            aValue = getDaysFromCreation(a.fecha_creacion);
            bValue = getDaysFromCreation(b.fecha_creacion);
        }

        if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
        return 0;
      });
    }

    return filtrados;
  }, [incidentes, searchTerm, filterEstadoNombre, filterEstadoGeneral, filterPrioridad, filterRecurso, filterEtapa, sortConfig]);

  const requestSort = (key) => {
    let direction = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const getDaysFromCreation = (fechaCreacion) => {
    if (!fechaCreacion) return 0;
    const now = new Date();
    const created = new Date(fechaCreacion);
    return Math.floor((now - created) / (1000 * 60 * 60 * 24));
  };

  const clearFilters = () => {
    setSearchTerm('');
    setFilterEstadoNombre('');
    setFilterEstadoGeneral('');
    setFilterPrioridad('');
    setFilterRecurso('');
    setFilterEtapa('');
  };

  const SortableHeader = ({ label, sortKey }) => (
    <th className="text-left py-4 px-6 text-gray-500 font-medium text-sm cursor-pointer" onClick={() => requestSort(sortKey)}>
        <div className="flex items-center">
            {label}
            <ArrowUpDown className="w-4 h-4 ml-2" />
        </div>
    </th>
  );

  return (
    <>
      <Helmet>
        <title>Incidentes - Sistema de Gestión de Incidentes</title>
        <meta name="description" content="Gestión completa de incidentes de TI con seguimiento detallado" />
      </Helmet>

      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div><h1 className="text-3xl font-bold gradient-text mb-2">Incidentes</h1><p className="text-gray-500">Gestión y seguimiento de incidentes de TI</p></div>
          <Button onClick={() => setShowNuevoModal(true)} className="bg-blue-600 hover:bg-blue-700 text-white"><Plus className="w-4 h-4 mr-2" />Nuevo Incidente</Button>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-4">
            <select value={filterEstadoGeneral} onChange={(e) => setFilterEstadoGeneral(e.target.value)} className="px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg">
              <option value="">Estado General</option>
              <option value="Abierto">Abierto</option>
              <option value="Cerrado">Cerrado</option>
            </select>
            <select value={filterRecurso} onChange={(e) => setFilterRecurso(e.target.value)} className="px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg">
              <option value="">Todos los recursos</option>
              {recursosEntersoft.map(recurso => (<option key={recurso.id} value={recurso.id}>{recurso.nombre}</option>))}
            </select>
            <select value={filterEtapa} onChange={(e) => setFilterEtapa(e.target.value)} className="px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg">
              <option value="">Todas las etapas</option>
              {sortedEtapas.map(etapa => (<option key={etapa.id} value={etapa.id}>{etapa.nombre}</option>))}
            </select>
            <select value={filterEstadoNombre} onChange={(e) => setFilterEstadoNombre(e.target.value)} className="px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg">
              <option value="">Todos los estados</option>
              <option value="vencidos">Vencidos</option>
              {uniqueEstados.map(estado => (<option key={estado.id} value={estado.nombre}>{estado.nombre}</option>))}
            </select>
            <select value={filterPrioridad} onChange={(e) => setFilterPrioridad(e.target.value)} className="px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg">
              <option value="">Todas las prioridades</option>
              <option value="Alta">Alta</option>
              <option value="Media">Media</option>
              <option value="Baja">Baja</option>
            </select>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input type="text" placeholder="Buscar por número, título o sistema..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"/>
            </div>
            <Button onClick={clearFilters} variant="outline"><Filter className="w-4 h-4 mr-2" />Limpiar Filtros</Button>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            {loading ? (<div className="text-center py-12 text-gray-600">Cargando incidentes...</div>) : (
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-4 px-6 text-gray-500 font-medium text-sm">Acciones</th>
                    <SortableHeader label="Número" sortKey="numero" />
                    <SortableHeader label="Título" sortKey="titulo" />
                    <SortableHeader label="Etapa / Estado" sortKey="etapa" />
                    <SortableHeader label="Prioridad" sortKey="prioridad" />
                    <SortableHeader label="Asignado" sortKey="asignadoA" />
                    <SortableHeader label="Días" sortKey="dias" />
                    <SortableHeader label="Paso Prod." sortKey="fecha_programada_produccion" />
                    <SortableHeader label="Compromiso" sortKey="fecha_compromiso" />
                  </tr>
                </thead>
                <tbody>
                  {incidentesFiltradosYOrdenados.map((incidente, index) => (
                    <motion.tr key={incidente.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: index * 0.05 }} className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
                      <td className="py-4 px-6"><Link to={`/incidentes/${incidente.id}`} className="inline-flex items-center space-x-1 text-blue-600 hover:text-blue-500 transition-colors"><Eye className="w-4 h-4" /><span>Ver</span></Link></td>
                      <td className="py-4 px-6"><span className="text-blue-600 font-medium">{incidente.numero}</span></td>
                      <td className="py-4 px-6"><div className="max-w-xs"><p className="text-gray-900 font-medium truncate">{incidente.titulo}</p><p className="text-gray-500 text-sm truncate">{incidente.sistema}</p></div></td>
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-2">
                            <span className="font-semibold text-gray-700">{incidente.etapa}</span>
                            <ChevronsRight className="w-4 h-4 text-gray-400" />
                            <span className="status-badge" style={{ backgroundColor: `${incidente.estadoColor}1A`, color: incidente.estadoColor }}>
                                {incidente.estado}
                            </span>
                        </div>
                      </td>
                      <td className="py-4 px-6"><span className={`status-badge priority-${incidente.prioridad?.toLowerCase()}`}>{incidente.prioridad}</span></td>
                      <td className="py-4 px-6"><div className="flex items-center space-x-2"><User className="w-4 h-4 text-gray-400" /><span className="text-gray-600">{incidente.asignadoA || '-'}</span></div></td>
                      <td className="py-4 px-6"><div className="flex items-center space-x-2"><Calendar className="w-4 h-4 text-gray-400" /><span className="text-gray-600">{getDaysFromCreation(incidente.fecha_creacion)}</span></div></td>
                      <td className="py-4 px-6">{formatDate(incidente.fecha_programada_produccion)}</td>
                      <td className="py-4 px-6"><div className={`flex items-center space-x-2 ${isOverdue(incidente.fecha_compromiso, incidente.estado_general) ? 'text-red-500' : 'text-gray-600'}`}>{isOverdue(incidente.fecha_compromiso, incidente.estado_general) && (<AlertTriangle className="w-4 h-4" />)}<span>{formatDate(incidente.fecha_compromiso)}</span></div></td>
                      </motion.tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          {!loading && incidentesFiltradosYOrdenados.length === 0 && (
            <div className="text-center py-12"><AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" /><p className="text-gray-500 text-lg">No se encontraron incidentes</p><p className="text-gray-400 text-sm">Intenta ajustar los filtros de búsqueda</p></div>
          )}
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }} className="bg-white p-4 rounded-xl border border-gray-200"><p className="text-gray-500 text-sm">Mostrando {incidentesFiltradosYOrdenados.length} de {incidentes.length} incidentes</p></motion.div>
      </div>
      <NuevoIncidenteModal isOpen={showNuevoModal} onClose={() => setShowNuevoModal(false)} />
    </>
  );
};

export default Incidentes;