
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, Edit, User, MessageSquare, Plus, Save, ChevronRight, AlertTriangle, Edit2, ArrowLeftCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIncidents } from '@/context/IncidentContext';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import TareaModal from '@/components/TareaModal';
import FechaProgramacionModal from '@/components/FechaProgramacionModal';

const IncidenteDetalle = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { 
    incidentes, actualizarIncidente, agregarBitacora, etapas, estadosIncidente, recursos, sistemas, tiposRequerimiento, fetchData
  } = useIncidents();
  const { toast } = useToast();
  
  const incidente = useMemo(() => incidentes.find(inc => inc.id === id), [incidentes, id]);

  const [bitacora, setBitacora] = useState([]);
  const [tareas, setTareas] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({});
  const [showTareaModal, setShowTareaModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [pendingStateChange, setPendingStateChange] = useState(null);
  const [showFechaProgramacionModal, setShowFechaProgramacionModal] = useState(false);

  const fetchIncidenteData = useCallback(async () => {
    if (!id) return;
    try {
      const { data: bitacoraData, error: bitacoraError } = await supabase
        .from('bitacora').select('*, recurso:responsable_id(nombre)').eq('incidente_id', id).order('created_at', { ascending: false });
      if (bitacoraError) throw bitacoraError;
      setBitacora(bitacoraData.map(b => ({ ...b, responsable_nombre: b.recurso?.nombre })));

      const { data: tareasData, error: tareasError } = await supabase
        .from('tareas').select('*, estado:estado_tarea_id(id, nombre, color), responsable:responsable_id(id, nombre), etapa:etapa_id(id, nombre)').eq('incidente_id', id).order('created_at', { ascending: false });
      if (tareasError) throw tareasError;
      
      setTareas(tareasData || []);
    } catch(error) {
       console.error('Error fetching incidente data:', error);
       toast({ title: 'Error', description: 'No se pudieron cargar los datos de las tareas.', variant: 'destructive' });
    }
  }, [id, toast]);

  useEffect(() => {
    if (incidente) {
      setFormData({
        titulo: incidente.titulo,
        descripcion: incidente.descripcion,
        nro_referencia: incidente.nro_referencia || '',
        sistema_id: incidente.sistema_id,
        tipo_requerimiento_id: incidente.tipo_requerimiento_id,
        reportado_por_id: incidente.reportado_por_id,
        asignado_a_id: incidente.asignado_a_id,
        prioridad: incidente.prioridad,
        fecha_compromiso: incidente.fecha_compromiso ? new Date(incidente.fecha_compromiso).toISOString().slice(0, 16) : '',
        fecha_reporte: incidente.fecha_reporte ? new Date(incidente.fecha_reporte).toISOString().slice(0, 16) : '',
      });
      fetchIncidenteData();
    }
  }, [id, incidente, fetchIncidenteData]);

  const sortedSistemas = useMemo(() => [...sistemas].sort((a, b) => a.nombre.localeCompare(b.nombre)), [sistemas]);
  const sortedRecursos = useMemo(() => [...recursos].sort((a, b) => a.nombre.localeCompare(b.nombre)), [recursos]);
  const sortedTiposRequerimiento = useMemo(() => [...tiposRequerimiento].sort((a, b) => a.nombre.localeCompare(b.nombre)), [tiposRequerimiento]);

  if (!incidente) {
    return (
      <div className="text-center py-12"><h2 className="text-2xl font-bold mb-4">Cargando incidente...</h2>
        <Button onClick={() => navigate('/incidentes')}>Volver a Incidentes</Button>
      </div>
    );
  }

  const formatDateTime = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const handleSave = async () => {
    try {
      const dataToUpdate = {
        titulo: formData.titulo,
        descripcion: formData.descripcion,
        nro_referencia: formData.nro_referencia || null,
        sistema_id: formData.sistema_id || null,
        tipo_requerimiento_id: formData.tipo_requerimiento_id || null,
        reportado_por_id: formData.reportado_por_id || null,
        asignado_a_id: formData.asignado_a_id || null,
        prioridad: formData.prioridad,
        fecha_compromiso: formData.fecha_compromiso || null,
        fecha_reporte: formData.fecha_reporte || null,
      };
      await actualizarIncidente(incidente.id, dataToUpdate);
      await agregarBitacora(incidente.id, `Detalles del incidente actualizados.`);
      toast({ title: 'Incidente actualizado', description: 'Los detalles del incidente han sido guardados.' });
      setEditMode(false);
      fetchIncidenteData();
    } catch (error) {
      console.error('Error al guardar incidente:', error);
      toast({ title: 'Error al guardar', description: error.message, variant: 'destructive' });
    }
  };

  const handleStateChange = async (newEstadoId) => {
    const newEstado = estadosIncidente.find(e => e.id === newEstadoId);
    if (!newEstado) {
      toast({ title: 'Error', description: 'Estado no válido.', variant: 'destructive' });
      return;
    }
    
    const currentEtapa = etapas.find(e => e.id === incidente.etapa_id);

    if (currentEtapa?.nombre === 'Paso a Producción') {
      if (newEstado.nombre === 'Programado') {
        setPendingStateChange({ newEstadoId, newEtapaId: incidente.etapa_id });
        setShowFechaProgramacionModal(true);
        return;
      }
    }
    
    if (newEstado.nombre === 'Rechazado QA') {
      handleGoBackToPreviousStage();
      return;
    }

    await processStateChange(newEstadoId, incidente.etapa_id);
  };

  const handleAdvanceStage = async () => {
    const currentEtapa = etapas.find(e => e.id === incidente.etapa_id);
    if (!currentEtapa) return;

    const nextEtapa = etapas.find(e => e.orden === currentEtapa.orden + 1);
    if (!nextEtapa) {
      toast({ title: 'Fin del flujo', description: 'Este incidente ya está en la última etapa.', variant: 'info' });
      return;
    }

    const canAdvance = 
      (currentEtapa.nombre === 'Registrado' && incidente.estado !== 'Cancelado') ||
      ['Terminada', 'Terminado', 'Finalizado', 'Finalizada'].includes(incidente.estado) ||
      (currentEtapa.nombre === 'QA' && incidente.estado === 'Aprobado QA');

    if (!canAdvance) {
      toast({ title: 'Acción no permitida', description: `El estado actual "${incidente.estado}" no permite avanzar a la siguiente etapa.`, variant: 'warning' });
      return;
    }

    let estadoInicialSiguienteEtapa;

    if (nextEtapa.nombre === 'Documentación') {
        estadoInicialSiguienteEtapa = estadosIncidente.find(e => e.etapa_id === nextEtapa.id && e.nombre === 'En Curso');
    }
    
    if (!estadoInicialSiguienteEtapa) {
        estadoInicialSiguienteEtapa = estadosIncidente.find(e => e.etapa_id === nextEtapa.id);
    }
    
    if (!estadoInicialSiguienteEtapa) {
      toast({ title: 'Error de configuración', description: `No se encontró un estado inicial para la etapa "${nextEtapa.nombre}".`, variant: 'destructive' });
      return;
    }

    await processStateChange(estadoInicialSiguienteEtapa.id, nextEtapa.id);
  };

  const processStateChange = async (newEstadoId, newEtapaId, fechaProgramadaProduccion = null) => {
    try {
      const currentEstado = estadosIncidente.find(e => e.id === incidente.estado_incidente_id);
      const newEstado = estadosIncidente.find(e => e.id === newEstadoId);
      const currentEtapa = etapas.find(e => e.id === incidente.etapa_id);
      const newEtapa = etapas.find(e => e.id === newEtapaId);

      const dataToUpdate = {
        estado_incidente_id: newEstadoId,
        etapa_id: newEtapaId,
      };

      let bitacoraMessage = `Estado cambiado de "${currentEstado?.nombre}" a "${newEstado?.nombre}".`;
      if (currentEtapa?.id !== newEtapa?.id) {
        bitacoraMessage += ` Etapa cambiada de "${currentEtapa?.nombre}" a "${newEtapa?.nombre}".`;
      }

      if (newEtapa?.nombre === 'Paso a Producción' && newEstado?.nombre === 'Programado' && fechaProgramadaProduccion) {
        dataToUpdate.fecha_programada_produccion = fechaProgramadaProduccion;
        bitacoraMessage += ` Programado para producción el ${formatDateTime(fechaProgramadaProduccion)}.`;
      }

      await actualizarIncidente(incidente.id, dataToUpdate);
      await agregarBitacora(incidente.id, bitacoraMessage);
      toast({ title: 'Estado actualizado', description: 'El estado del incidente ha sido cambiado.' });
      await fetchData();
    } catch (error) {
      console.error('Error al cambiar estado:', error);
      toast({ title: 'Error al cambiar estado', description: error.message, variant: 'destructive' });
    } finally {
      setPendingStateChange(null);
      setShowFechaProgramacionModal(false);
    }
  };

  const handleGoBackToPreviousStage = async () => {
    const currentEtapa = etapas.find(e => e.id === incidente.etapa_id);
    if (!currentEtapa) {
      toast({ title: 'Error', description: 'No se pudo determinar la etapa actual.', variant: 'destructive' });
      return;
    }

    const previousEtapa = etapas.find(e => e.orden === currentEtapa.orden - 1);
    if (!previousEtapa) {
      toast({ title: 'Advertencia', description: 'No hay una etapa anterior definida.', variant: 'warning' });
      return;
    }

    const defaultPreviousEstado = estadosIncidente.find(e => e.etapa_id === previousEtapa.id);
    if (!defaultPreviousEstado) {
      toast({ title: 'Error', description: `No se encontró un estado por defecto para la etapa "${previousEtapa.nombre}".`, variant: 'destructive' });
      return;
    }

    if (window.confirm(`¿Estás seguro de regresar el incidente a la etapa "${previousEtapa.nombre}" con estado "${defaultPreviousEstado.nombre}"?`)) {
      try {
        await actualizarIncidente(incidente.id, {
          etapa_id: previousEtapa.id,
          estado_incidente_id: defaultPreviousEstado.id,
        });
        await agregarBitacora(incidente.id, `Incidente regresado a la etapa "${previousEtapa.nombre}" con estado "${defaultPreviousEstado.nombre}".`);
        toast({ title: 'Incidente regresado', description: `El incidente ha vuelto a la etapa "${previousEtapa.nombre}".` });
        await fetchData();
      } catch (error) {
        console.error('Error al regresar a etapa anterior:', error);
        toast({ title: 'Error', description: error.message, variant: 'destructive' });
      }
    }
  };

  const handleProgramarPasoConfirm = async (fechaHora) => {
    if (pendingStateChange) {
      await processStateChange(pendingStateChange.newEstadoId, pendingStateChange.newEtapaId, fechaHora);
    }
  };

  return (
    <>
      <Helmet>
        <title>{incidente.numero} - {incidente.titulo}</title>
        <meta name="description" content={`Detalles del incidente ${incidente.numero}: ${incidente.titulo}`} />
      </Helmet>

      <TareaModal isOpen={showTareaModal} onClose={() => setShowTareaModal(false)} task={editingTask} onTaskSaved={fetchIncidenteData} incidenteId={incidente.id} />
      <FechaProgramacionModal isOpen={showFechaProgramacionModal} onClose={() => { setShowFechaProgramacionModal(false); setPendingStateChange(null); }} onConfirm={handleProgramarPasoConfirm} />

      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-6">
          <Button variant="ghost" onClick={() => navigate('/incidentes')} className="flex items-center text-gray-600 hover:text-blue-600">
            <ArrowLeft className="w-5 h-5 mr-2" /> Volver a Incidentes
          </Button>
          <div className="flex space-x-2">
            {editMode ? (
              <Button onClick={handleSave} className="bg-green-600 hover:bg-green-700 text-white"><Save className="w-4 h-4 mr-2" />Guardar</Button>
            ) : (
              <Button onClick={() => setEditMode(true)} variant="outline"><Edit className="w-4 h-4 mr-2" />Editar</Button>
            )}
            <Button onClick={handleGoBackToPreviousStage} variant="outline" className="flex items-center text-gray-600 hover:text-orange-600"><ArrowLeftCircle className="w-4 h-4 mr-2" />Volver Etapa</Button>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold gradient-text">{incidente.numero} - {incidente.titulo}</h1>
            <span className="status-badge" style={{ backgroundColor: `${incidente.estadoColor}1A`, color: incidente.estadoColor }}>
                {incidente.estado}
            </span>
          </div>
          
          <div className="mb-6">
            <div className="flex items-center space-x-2 overflow-x-auto pb-4">
              {etapas.map((etapa, index) => {
                const isCompleted = etapa.orden < incidente.etapas.orden;
                const isCurrent = etapa.id === incidente.etapa_id;
                return (
                  <React.Fragment key={etapa.id}>
                    <div className="flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${isCurrent ? 'border-blue-500 bg-blue-100' : isCompleted ? 'border-green-500 bg-green-100' : 'border-gray-300 bg-gray-100'}`}>
                        <span className={`font-bold ${isCurrent ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-gray-500'}`}>{etapa.orden}</span>
                      </div>
                      <p className={`text-xs mt-1 text-center ${isCurrent ? 'font-semibold text-blue-600' : 'text-gray-600'}`}>{etapa.nombre}</p>
                    </div>
                    {index < etapas.length - 1 && <div className={`flex-auto h-0.5 ${isCompleted ? 'bg-green-500' : 'bg-gray-300'}`}></div>}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Título</label>
              {editMode ? <input type="text" value={formData.titulo} onChange={(e) => setFormData({ ...formData, titulo: e.target.value })} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2" /> : <p className="mt-1 text-gray-900">{incidente.titulo}</p>}
            </div>
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700">Descripción</label>
              {editMode ? <textarea value={formData.descripcion} onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })} rows="1" className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"></textarea> : <p className="mt-1 text-gray-900 whitespace-pre-wrap">{incidente.descripcion}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Nro. Referencia</label>
              {editMode ? <input type="text" value={formData.nro_referencia} onChange={(e) => setFormData({ ...formData, nro_referencia: e.target.value })} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2" /> : <p className="mt-1 text-gray-900">{incidente.nro_referencia || '-'}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Sistema</label>
              {editMode ? <select value={formData.sistema_id || ''} onChange={(e) => setFormData({ ...formData, sistema_id: e.target.value })} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"><option value="">Seleccionar Sistema</option>{sortedSistemas.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select> : <p className="mt-1 text-gray-900">{incidente.sistema || '-'}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Tipo de Requerimiento</label>
              {editMode ? <select value={formData.tipo_requerimiento_id || ''} onChange={(e) => setFormData({ ...formData, tipo_requerimiento_id: e.target.value })} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"><option value="">Seleccionar Tipo</option>{sortedTiposRequerimiento.map(tr => <option key={tr.id} value={tr.id}>{tr.nombre}</option>)}</select> : <p className="mt-1 text-gray-900">{incidente.tipo_requerimiento || '-'}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Reportado Por</label>
              {editMode ? <select value={formData.reportado_por_id || ''} onChange={(e) => setFormData({ ...formData, reportado_por_id: e.target.value })} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"><option value="">Seleccionar Recurso</option>{sortedRecursos.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}</select> : <p className="mt-1 text-gray-900">{incidente.reportadoPor || '-'}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Asignado A</label>
              {editMode ? <select value={formData.asignado_a_id || ''} onChange={(e) => setFormData({ ...formData, asignado_a_id: e.target.value })} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"><option value="">Seleccionar Recurso</option>{sortedRecursos.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}</select> : <p className="mt-1 text-gray-900">{incidente.asignadoA || '-'}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Prioridad</label>
              {editMode ? <select value={formData.prioridad || ''} onChange={(e) => setFormData({ ...formData, prioridad: e.target.value })} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"><option value="">Seleccionar Prioridad</option><option value="Baja">Baja</option><option value="Media">Media</option><option value="Alta">Alta</option></select> : <p className="mt-1 text-gray-900">{incidente.prioridad || '-'}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Fecha de Reporte</label>
              {editMode ? <input type="datetime-local" value={formData.fecha_reporte} onChange={(e) => setFormData({ ...formData, fecha_reporte: e.target.value })} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2" /> : <p className="mt-1 text-gray-900">{formatDateTime(incidente.fecha_reporte)}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Fecha Compromiso</label>
              {editMode ? <input type="datetime-local" value={formData.fecha_compromiso} onChange={(e) => setFormData({ ...formData, fecha_compromiso: e.target.value })} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2" /> : <p className="mt-1 text-gray-900">{formatDateTime(incidente.fecha_compromiso)}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Fecha Programada Producción</label>
              <p className="mt-1 text-gray-900">{formatDateTime(incidente.fecha_programada_produccion)}</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Cambiar Estado</label>
              <div className="flex flex-wrap gap-2">
                {estadosIncidente.filter(e => e.etapa_id === incidente.etapa_id).map(estado => (
                  <Button key={estado.id} onClick={() => handleStateChange(estado.id)} variant={incidente.estado_incidente_id === estado.id ? 'default' : 'outline'} className={`flex items-center space-x-2 ${incidente.estado_incidente_id === estado.id ? 'bg-blue-600 text-white' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}>
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: estado.color }}></span><span>{estado.nombre}</span>
                  </Button>
                ))}
              </div>
            </div>
            <div className="border-l border-gray-200 pl-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Avanzar Flujo</label>
              <Button onClick={handleAdvanceStage}><ChevronRight className="w-4 h-4 mr-2" />Avanzar a Siguiente Etapa</Button>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Tareas Asociadas</h2>
            <Button onClick={() => { setEditingTask(null); setShowTareaModal(true); }}><Plus className="w-4 h-4 mr-2" />Nueva Tarea</Button>
          </div>
          {tareas.length === 0 ? (
            <div className="text-center py-8"><AlertTriangle className="mx-auto w-10 h-10 text-gray-400" /><p className="mt-2 text-gray-500">No hay tareas asociadas a este incidente.</p></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50"><tr><th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th><th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Responsable</th><th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Etapa / Estado</th><th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th></tr></thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {tareas.map(tarea => (
                    <tr key={tarea.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{tarea.nombre}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{tarea.responsable?.nombre || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div className="flex flex-col">
                          <span className="font-semibold">{tarea.etapa?.nombre || 'N/A'}</span>
                          {tarea.estado && (
                            <span className="status-badge" style={{ backgroundColor: `${tarea.estado.color}1A`, color: tarea.estado.color }}>
                              {tarea.estado.nombre}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium"><Button variant="ghost" size="icon" onClick={() => { setEditingTask(tarea); setShowTareaModal(true); }} title="Editar Tarea"><Edit2 className="w-4 h-4" /></Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Bitácora</h2>
          {bitacora.length === 0 ? (
            <div className="text-center py-8"><MessageSquare className="mx-auto w-10 h-10 text-gray-400" /><p className="mt-2 text-gray-500">No hay entradas en la bitácora para este incidente.</p></div>
          ) : (
            <div className="space-y-4">
              {bitacora.map((entry, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
                  <div className="flex-shrink-0"><User className="w-5 h-5 text-gray-500" /></div>
                  <div>
                    <p className="text-sm text-gray-800">{entry.actividad}</p>
                    <p className="text-xs text-gray-500">{entry.responsable_nombre ? `Por ${entry.responsable_nombre} ` : ''}el {formatDateTime(entry.created_at)}</p>
                    {entry.observaciones && <p className="text-xs text-gray-600 mt-1">Obs: {entry.observaciones}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </>
  );
};

export default IncidenteDetalle;
