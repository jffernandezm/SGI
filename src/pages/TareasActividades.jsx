
import React, { useState, useMemo } from 'react';
    import { Helmet } from 'react-helmet';
    import { motion } from 'framer-motion';
    import { Link } from 'react-router-dom';
    import { Plus, Edit2, Trash2, AlertTriangle, ListChecks, Activity, Link2, ArrowUpDown, Filter } from 'lucide-react';
    import { Button } from '@/components/ui/button';
    import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
    import { useIncidents } from '@/context/IncidentContext';
    import { useToast } from '@/components/ui/use-toast';
    import TareaModal from '@/components/TareaModal';
    import ActividadModal from '@/components/ActividadModal';
    import GestionActividadesModal from '@/components/GestionActividadesModal';

    const TareasActividades = () => {
        const { tareas, actividades, loading, eliminarItem, fetchData, incidentes, recursos, etapas, estadosTarea, empresas, estadosActividad } = useIncidents();
        const { toast } = useToast();

        const [showTareaModal, setShowTareaModal] = useState(false);
        const [editingTask, setEditingTask] = useState(null);
        
        const [showActividadModal, setShowActividadModal] = useState(false);
        const [editingActividad, setEditingActividad] = useState(null);
        
        const [showGestionActividadesModal, setShowGestionActividadesModal] = useState(false);
        const [selectedTareaForGestion, setSelectedTareaForGestion] = useState(null);

        const [tareaSortConfig, setTareaSortConfig] = useState({ key: 'created_at', direction: 'descending' });
        const [tareaFilters, setTareaFilters] = useState({ recurso_id: '', incidente_id: '', etapa_id: '', estado_tarea_id: '' });
        
        const [actividadSortConfig, setActividadSortConfig] = useState({ key: 'created_at', direction: 'descending' });
        const [actividadFilters, setActividadFilters] = useState({ tarea_id: '', responsable_id: '', estado_actividad_id: '' });

        const sortedSelectData = useMemo(() => ({
            incidentes: [...incidentes].sort((a,b) => a.numero.localeCompare(b.numero)),
            recursos: [...recursos].sort((a,b) => a.nombre.localeCompare(b.nombre)),
            etapas: [...etapas].sort((a,b) => a.orden - b.orden),
            estadosTarea: [...estadosTarea].sort((a,b) => a.nombre.localeCompare(b.nombre)),
            tareas: [...tareas].sort((a,b) => a.nombre.localeCompare(b.nombre)),
            estadosActividad: [...estadosActividad].sort((a,b) => a.nombre.localeCompare(b.nombre)),
        }), [incidentes, recursos, etapas, estadosTarea, tareas, estadosActividad]);

        const recursosEntersoft = useMemo(() => {
            const entesoftId = empresas.find(e => e.nombre === 'Entersoft')?.id;
            if (!entesoftId) return [];
            return recursos.filter(r => r.empresa_id === entesoftId).sort((a, b) => a.nombre.localeCompare(b.nombre));
        }, [recursos, empresas]);
        
        const filteredAndSortedTareas = useMemo(() => {
            let sortableItems = [...tareas];

            sortableItems = sortableItems.filter(t => {
                const matchRecurso = !tareaFilters.recurso_id || t.responsable_id === tareaFilters.recurso_id;
                const matchIncidente = !tareaFilters.incidente_id || t.incidente_id === tareaFilters.incidente_id;
                const matchEtapa = !tareaFilters.etapa_id || t.etapa_id === tareaFilters.etapa_id;
                const matchEstado = !tareaFilters.estado_tarea_id || t.estado_tarea_id === tareaFilters.estado_tarea_id;
                return matchRecurso && matchIncidente && matchEtapa && matchEstado;
            });

            if (tareaSortConfig.key !== null) {
                sortableItems.sort((a, b) => {
                    let aValue = a[tareaSortConfig.key];
                    let bValue = b[tareaSortConfig.key];

                    if (tareaSortConfig.key === 'incidente') { aValue = a.incidente?.numero || ''; bValue = b.incidente?.numero || ''; } 
                    else if (tareaSortConfig.key === 'responsable') { aValue = a.responsable?.nombre || ''; bValue = b.responsable?.nombre || ''; } 
                    else if (tareaSortConfig.key === 'estado') { aValue = a.estado?.nombre || ''; bValue = b.estado?.nombre || ''; }

                    if (aValue < bValue) return tareaSortConfig.direction === 'ascending' ? -1 : 1;
                    if (aValue > bValue) return tareaSortConfig.direction === 'ascending' ? 1 : -1;
                    return 0;
                });
            }
            return sortableItems;
        }, [tareas, tareaSortConfig, tareaFilters]);

        const filteredAndSortedActividades = useMemo(() => {
            let sortableItems = [...actividades];

            sortableItems = sortableItems.filter(a => {
                const matchTarea = !actividadFilters.tarea_id || a.tarea_id === actividadFilters.tarea_id;
                const matchResponsable = !actividadFilters.responsable_id || a.responsable_id === actividadFilters.responsable_id;
                const matchEstado = !actividadFilters.estado_actividad_id || a.estado_actividad_id === actividadFilters.estado_actividad_id;
                return matchTarea && matchResponsable && matchEstado;
            });

            if (actividadSortConfig.key !== null) {
                sortableItems.sort((a, b) => {
                    let aValue = a[actividadSortConfig.key];
                    let bValue = b[actividadSortConfig.key];

                    if (actividadSortConfig.key === 'tarea') { aValue = a.tarea?.nombre || ''; bValue = b.tarea?.nombre || ''; } 
                    else if (actividadSortConfig.key === 'responsable') { aValue = a.responsable?.nombre || ''; bValue = b.responsable?.nombre || ''; } 
                    else if (actividadSortConfig.key === 'estado') { aValue = a.estado?.nombre || ''; bValue = b.estado?.nombre || ''; }

                    if (aValue < bValue) return actividadSortConfig.direction === 'ascending' ? -1 : 1;
                    if (aValue > bValue) return actividadSortConfig.direction === 'ascending' ? 1 : -1;
                    return 0;
                });
            }
            return sortableItems;
        }, [actividades, actividadSortConfig, actividadFilters]);

        const requestSort = (key, type) => {
            const [sortConfig, setSortConfig] = type === 'tarea' ? [tareaSortConfig, setTareaSortConfig] : [actividadSortConfig, setActividadSortConfig];
            let direction = 'ascending';
            if (sortConfig.key === key && sortConfig.direction === 'ascending') {
                direction = 'descending';
            }
            setSortConfig({ key, direction });
        };

        const handleFilterChange = (e, type) => {
            const { name, value } = e.target;
            const setFilters = type === 'tarea' ? setTareaFilters : setActividadFilters;
            setFilters(prev => ({ ...prev, [name]: value }));
        };

        const clearFilters = (type) => {
            if (type === 'tarea') {
                setTareaFilters({ recurso_id: '', incidente_id: '', etapa_id: '', estado_tarea_id: '' });
            } else {
                setActividadFilters({ tarea_id: '', responsable_id: '', estado_actividad_id: '' });
            }
        };

        const handleEditTask = (task) => { setEditingTask(task); setShowTareaModal(true); };
        const handleCreateTask = () => { setEditingTask(null); setShowTareaModal(true); };
        const handleDeleteTask = async (id) => {
            if (window.confirm('¿Estás seguro de eliminar esta tarea?')) {
                try { await eliminarItem('tareas', id); toast({ title: 'Tarea eliminada' }); } 
                catch (error) { toast({ title: 'Error al eliminar', description: error.message, variant: 'destructive' }); }
            }
        };

        const handleGestionActividades = (tarea) => { setSelectedTareaForGestion(tarea); setShowGestionActividadesModal(true); };
        const formatDate = (dateString) => dateString ? new Date(dateString).toLocaleDateString('es-CL') : '-';

        const SortableHeader = ({ label, sortKey, type }) => (
            <th className="text-left p-3 text-sm font-medium text-gray-500 cursor-pointer" onClick={() => requestSort(sortKey, type)}>
                <div className="flex items-center">{label}<ArrowUpDown className="w-4 h-4 ml-2" /></div>
            </th>
        );

        return (
            <>
                <Helmet>
                    <title>Tareas y Actividades - SGI</title>
                    <meta name="description" content="Gestión de tareas y actividades." />
                </Helmet>

                <TareaModal isOpen={showTareaModal} onClose={() => setShowTareaModal(false)} task={editingTask} onTaskSaved={fetchData} />
                {selectedTareaForGestion && <GestionActividadesModal isOpen={showGestionActividadesModal} onClose={() => setShowGestionActividadesModal(false)} tarea={selectedTareaForGestion} />}

                <div className="space-y-6">
                    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
                        <h1 className="text-3xl font-bold gradient-text mb-2">Tareas y Actividades</h1>
                        <p className="text-gray-500">Gestiona todas las tareas y actividades del sistema.</p>
                    </motion.div>

                    <Tabs defaultValue="tareas" className="w-full">
                        <TabsList className="grid w-full grid-cols-2 bg-gray-100 p-1 rounded-lg">
                            <TabsTrigger value="tareas" className="flex items-center space-x-2 data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-blue-600"><ListChecks className="w-4 h-4" /><span>Tareas</span></TabsTrigger>
                            <TabsTrigger value="actividades" className="flex items-center space-x-2 data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-blue-600"><Activity className="w-4 h-4" /><span>Actividades</span></TabsTrigger>
                        </TabsList>
                        <TabsContent value="tareas" className="mt-6">
                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-xl border border-gray-200">
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-xl font-semibold">Listado de Tareas</h2>
                                    <Button onClick={handleCreateTask}><Plus className="w-4 h-4 mr-2" />Nueva Tarea</Button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-4 p-4 bg-gray-50 rounded-lg">
                                    <select name="incidente_id" value={tareaFilters.incidente_id} onChange={(e) => handleFilterChange(e, 'tarea')} className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg"><option value="">Todos los Incidentes</option>{sortedSelectData.incidentes.map(i => <option key={i.id} value={i.id}>{i.numero} - {i.titulo}</option>)}</select>
                                    <select name="recurso_id" value={tareaFilters.recurso_id} onChange={(e) => handleFilterChange(e, 'tarea')} className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg"><option value="">Todos los Recursos</option>{recursosEntersoft.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}</select>
                                    <select name="etapa_id" value={tareaFilters.etapa_id} onChange={(e) => handleFilterChange(e, 'tarea')} className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg"><option value="">Todas las Etapas</option>{sortedSelectData.etapas.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select>
                                    <select name="estado_tarea_id" value={tareaFilters.estado_tarea_id} onChange={(e) => handleFilterChange(e, 'tarea')} className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg"><option value="">Todos los Estados</option>{sortedSelectData.estadosTarea.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select>
                                    <Button onClick={() => clearFilters('tarea')} variant="outline" className="w-full"><Filter className="w-4 h-4 mr-2" />Limpiar</Button>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead><tr className="border-b"><SortableHeader label="Incidente" sortKey="incidente" type="tarea" /><SortableHeader label="Nombre Tarea" sortKey="nombre" type="tarea" /><SortableHeader label="Responsable" sortKey="responsable" type="tarea" /><th className="text-left p-3 text-sm font-medium text-gray-500">Etapa / Estado</th><th className="text-left p-3 text-sm font-medium text-gray-500">Acciones</th></tr></thead>
                                        <tbody>
                                            {filteredAndSortedTareas.map(t => (
                                                <tr key={t.id} className="border-b hover:bg-gray-50">
                                                    <td className="p-3">{t.incidente ? <Link to={`/incidentes/${t.incidente_id}`} className="text-blue-600 hover:underline">{t.incidente.numero} - {t.incidente.titulo}</Link> : '-'}</td>
                                                    <td className="p-3">{t.nombre}</td>
                                                    <td className="p-3">{t.responsable?.nombre || '-'}</td>
                                                    <td className="p-3">
                                                        <div className="flex flex-col">
                                                            <span className="font-semibold">{t.etapa?.nombre || 'N/A'}</span>
                                                            {t.estado && (
                                                                <span className="status-badge" style={{ backgroundColor: `${t.estado.color}1A`, color: t.estado.color }}>
                                                                    {t.estado.nombre}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="p-3"><div className="flex space-x-1"><Button variant="ghost" size="icon" onClick={() => handleEditTask(t)} title="Editar Tarea"><Edit2 className="w-4 h-4" /></Button><Button variant="ghost" size="icon" onClick={() => handleGestionActividades(t)} title="Gestionar Actividades"><Link2 className="w-4 h-4 text-green-600" /></Button><Button variant="ghost" size="icon" onClick={() => handleDeleteTask(t.id)} title="Eliminar Tarea"><Trash2 className="w-4 h-4 text-red-500" /></Button></div></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {filteredAndSortedTareas.length === 0 && !loading && <div className="text-center py-8"><AlertTriangle className="mx-auto w-10 h-10 text-gray-400" /><p className="mt-2 text-gray-500">No hay tareas que coincidan con los filtros.</p></div>}
                                </div>
                            </motion.div>
                        </TabsContent>
                        <TabsContent value="actividades" className="mt-6">
                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-xl border border-gray-200">
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-xl font-semibold">Listado de Actividades</h2>
                                    <Button onClick={() => { setEditingActividad(null); setShowActividadModal(true); }}><Plus className="w-4 h-4 mr-2" />Nueva Actividad</Button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4 p-4 bg-gray-50 rounded-lg">
                                    <select name="tarea_id" value={actividadFilters.tarea_id} onChange={(e) => handleFilterChange(e, 'actividad')} className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg"><option value="">Todas las Tareas</option>{sortedSelectData.tareas.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select>
                                    <select name="responsable_id" value={actividadFilters.responsable_id} onChange={(e) => handleFilterChange(e, 'actividad')} className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg"><option value="">Todos los Recursos</option>{sortedSelectData.recursos.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}</select>
                                    <select name="estado_actividad_id" value={actividadFilters.estado_actividad_id} onChange={(e) => handleFilterChange(e, 'actividad')} className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg"><option value="">Todos los Estados</option>{sortedSelectData.estadosActividad.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select>
                                    <Button onClick={() => clearFilters('actividad')} variant="outline" className="w-full"><Filter className="w-4 h-4 mr-2" />Limpiar</Button>
                                </div>
                                 <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b">
                                                <SortableHeader label="Nombre" sortKey="nombre" type="actividad" />
                                                <SortableHeader label="Tarea Asociada" sortKey="tarea" type="actividad" />
                                                <SortableHeader label="Responsable" sortKey="responsable" type="actividad" />
                                                <th className="text-left p-3 text-sm font-medium text-gray-500">Estado</th>
                                                <th className="text-left p-3 text-sm font-medium text-gray-500">Fechas</th>
                                                <th className="text-left p-3 text-sm font-medium text-gray-500">Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredAndSortedActividades.map(a => (
                                                <tr key={a.id} className="border-b hover:bg-gray-50">
                                                    <td className="p-3">{a.nombre}</td>
                                                    <td className="p-3">{a.tarea?.nombre || '-'}</td>
                                                    <td className="p-3">{a.responsable?.nombre || '-'}</td>
                                                    <td className="p-3">
                                                        {a.estado && (
                                                            <span className="status-badge" style={{ backgroundColor: `${a.estado.color}1A`, color: a.estado.color }}>
                                                                {a.estado.nombre}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="p-3 text-sm">{formatDate(a.fecha_inicio)} - {formatDate(a.fecha_termino)}</td>
                                                    <td className="p-3"><div className="flex space-x-1"><Button variant="ghost" size="icon" onClick={() => { setEditingActividad(a); setShowActividadModal(true); }}><Edit2 className="w-4 h-4" /></Button><Button variant="ghost" size="icon" onClick={() => eliminarItem('actividades', a.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button></div></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {filteredAndSortedActividades.length === 0 && !loading && <div className="text-center py-8"><AlertTriangle className="mx-auto w-10 h-10 text-gray-400" /><p className="mt-2 text-gray-500">No hay actividades que coincidan con los filtros.</p></div>}
                                </div>
                            </motion.div>
                            <ActividadModal isOpen={showActividadModal} onClose={() => setShowActividadModal(false)} actividad={editingActividad} onActividadSaved={fetchData} />
                        </TabsContent>
                    </Tabs>
                </div>
            </>
        );
    };

    export default TareasActividades;
