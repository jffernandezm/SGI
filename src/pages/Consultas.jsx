import React, { useState, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Eye, Filter, AlertTriangle, ArrowUpDown, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIncidents } from '@/context/IncidentContext';

const Consultas = () => {
    const { incidentes, loading, sistemas, recursos, etapas, estadosIncidente, tiposRequerimiento, empresas } = useIncidents();
    const [filters, setFilters] = useState({
        estado_id: '',
        estado_general: '',
        etapa_id: '',
        recurso_id: '',
        tipo_requerimiento_id: '',
        fecha_desde: '',
        fecha_hasta: '',
    });
    const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'descending' });

    const recursosEntersoft = useMemo(() => {
        const entesoftId = empresas.find(e => e.nombre === 'Entersoft')?.id;
        if (!entesoftId) return [];
        return recursos.filter(r => r.empresa_id === entesoftId).sort((a,b) => a.nombre.localeCompare(b.nombre));
    }, [recursos, empresas]);

    const sortedData = useMemo(() => {
        const uniqueEstadosMap = new Map();
        estadosIncidente.forEach(estado => {
            if (!uniqueEstadosMap.has(estado.nombre)) {
                uniqueEstadosMap.set(estado.nombre, estado);
            }
        });
        return {
            sistemas: [...sistemas].sort((a,b) => a.nombre.localeCompare(b.nombre)),
            etapas: [...etapas].sort((a,b) => a.orden - b.orden),
            estadosIncidente: Array.from(uniqueEstadosMap.values()).sort((a,b) => a.nombre.localeCompare(b.nombre)),
            tiposRequerimiento: [...tiposRequerimiento].sort((a,b) => a.nombre.localeCompare(b.nombre)),
        }
    }, [sistemas, etapas, estadosIncidente, tiposRequerimiento]);


    const filteredAndSortedIncidentes = useMemo(() => {
        if (loading) return [];
        let filtrados = incidentes.filter(inc => {
            const fechaCreacion = new Date(inc.created_at);
            
            const matchEstado = !filters.estado_id || inc.estado === filters.estado_id;
            const matchEstadoGeneral = !filters.estado_general || inc.estado_general === filters.estado_general;
            const matchEtapa = !filters.etapa_id || inc.etapa_id === filters.etapa_id;
            const matchRecurso = !filters.recurso_id || inc.asignado_a_id === filters.recurso_id;
            const matchTipo = !filters.tipo_requerimiento_id || inc.tipo_requerimiento_id === filters.tipo_requerimiento_id;
            const matchDesde = !filters.fecha_desde || fechaCreacion >= new Date(filters.fecha_desde);
            const matchHasta = !filters.fecha_hasta || fechaCreacion <= new Date(filters.fecha_hasta + 'T23:59:59');
            
            return matchEstado && matchEstadoGeneral && matchEtapa && matchRecurso && matchTipo && matchDesde && matchHasta;
        });

        if (sortConfig.key !== null) {
            filtrados.sort((a, b) => {
                let aValue = a[sortConfig.key];
                let bValue = b[sortConfig.key];

                if (sortConfig.key === 'dias_resolucion') {
                    aValue = getResolutionDays(a.created_at, a.fecha_cierre);
                    bValue = getResolutionDays(b.created_at, b.fecha_cierre);
                }

                if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return filtrados;

    }, [incidentes, filters, loading, sortConfig]);

    const requestSort = (key) => {
        let direction = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const clearFilters = () => {
        setFilters({ estado_id: '', estado_general: '', etapa_id: '', recurso_id: '', tipo_requerimiento_id: '', fecha_desde: '', fecha_hasta: '' });
    };
    
    const formatDate = (dateString) => {
      if (!dateString) return '-';
      return new Date(dateString).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' });
    };

    const getResolutionDays = (fechaCreacion, fechaCierre) => {
        if (!fechaCreacion || !fechaCierre) return '-';
        const created = new Date(fechaCreacion);
        const closed = new Date(fechaCierre);
        return Math.floor((closed - created) / (1000 * 60 * 60 * 24));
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
                <title>Consultas - Sistema de Gestión de Incidentes</title>
                <meta name="description" content="Consulta y filtra incidentes con criterios avanzados." />
            </Helmet>
            <div className="space-y-6">
                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                    <h1 className="text-3xl font-bold gradient-text mb-2">Consultas Avanzadas</h1>
                    <p className="text-gray-500">Filtra y encuentra incidentes con precisión.</p>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="bg-white p-6 rounded-xl border border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        <select name="estado_general" value={filters.estado_general} onChange={handleFilterChange} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg">
                            <option value="">Estado General</option>
                            <option value="Abierto">Abierto</option>
                            <option value="Cerrado">Cerrado</option>
                        </select>
                        <select name="recurso_id" value={filters.recurso_id} onChange={handleFilterChange} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg"><option value="">Recursos </option>{recursosEntersoft.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}</select>
                        <select name="etapa_id" value={filters.etapa_id} onChange={handleFilterChange} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg"><option value="">Todas las Etapas</option>{sortedData.etapas.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select>
                        <select name="estado_id" value={filters.estado_id} onChange={handleFilterChange} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg">
                            <option value="">Todos los Estados</option>
                            {sortedData.estadosIncidente.map(e => <option key={e.id} value={e.nombre}>{e.nombre}</option>)}
                        </select>

                        <select name="tipo_requerimiento_id" value={filters.tipo_requerimiento_id} onChange={handleFilterChange} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg"><option value="">Todos los Tipos Req.</option>{sortedData.tiposRequerimiento.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select>
                        <div><label className="text-sm text-gray-500">Desde</label><input type="date" name="fecha_desde" value={filters.fecha_desde} onChange={handleFilterChange} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg"/></div>
                        <div><label className="text-sm text-gray-500">Hasta</label><input type="date" name="fecha_hasta" value={filters.fecha_hasta} onChange={handleFilterChange} className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg"/></div>
                        <Button onClick={clearFilters} variant="outline" className="self-end"><Filter className="w-4 h-4 mr-2" />Limpiar Filtros</Button>
                    </div>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        {loading ? (<div className="text-center py-12 text-gray-600">Cargando...</div>) : (
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <SortableHeader label="Número" sortKey="numero" />
                                        <SortableHeader label="Título" sortKey="titulo" />
                                        <SortableHeader label="Etapa / Estado" sortKey="etapa" />
                                        <SortableHeader label="Asignado" sortKey="asignadoA" />
                                        <SortableHeader label="Fecha Creación" sortKey="created_at" />
                                        <SortableHeader label="Paso Prod." sortKey="fecha_programada_produccion" />
                                        <SortableHeader label="Fecha Cierre" sortKey="fecha_cierre" />
                                        <SortableHeader label="Días Resolución" sortKey="dias_resolucion" />
                                        <th className="text-left py-4 px-6 text-gray-500 font-medium text-sm">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredAndSortedIncidentes.map((inc, i) => (
                                        <motion.tr key={inc.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: i * 0.05 }} className="border-b border-gray-200 hover:bg-gray-50">
                                            <td className="py-4 px-6 text-blue-600 font-medium">{inc.numero}</td>
                                            <td className="py-4 px-6">{inc.titulo}</td>
                                            <td className="py-4 px-6">
                                                <div className="flex flex-col">
                                                    <span className="font-semibold">{inc.etapa}</span>
                                                    <span className="status-badge" style={{ backgroundColor: `${inc.estadoColor}1A`, color: inc.estadoColor }}>
                                                      {inc.estado}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-4 px-6">{inc.asignadoA || '-'}</td>
                                            <td className="py-4 px-6">{formatDate(inc.created_at)}</td>
                                            <td className="py-4 px-6">{formatDate(inc.fecha_programada_produccion)}</td>
                                            <td className="py-4 px-6">{formatDate(inc.fecha_cierre)}</td>
                                            <td className="py-4 px-6">
                                                <div className="flex items-center space-x-2">
                                                    <Calendar className="w-4 h-4 text-gray-400" />
                                                    <span>{getResolutionDays(inc.created_at, inc.fecha_cierre)}</span>
                                                </div>
                                            </td>
                                            <td className="py-4 px-6"><Link to={`/incidentes/${inc.id}`} className="inline-flex items-center space-x-1 text-blue-600 hover:text-blue-500"><Eye className="w-4 h-4" /><span>Ver</span></Link></td>
                                        </motion.tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                    {!loading && filteredAndSortedIncidentes.length === 0 && (
                        <div className="text-center py-12"><AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" /><p className="text-gray-500 text-lg">No se encontraron resultados</p><p className="text-gray-400 text-sm">Intenta ajustar los filtros</p></div>
                    )}
                </motion.div>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }} className="bg-white p-4 rounded-xl border border-gray-200"><p className="text-gray-500 text-sm">Resultados encontrados: {filteredAndSortedIncidentes.length}</p></motion.div>
            </div>
        </>
    );
};

export default Consultas;