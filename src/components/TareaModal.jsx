import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIncidents } from '@/context/IncidentContext';
import { useToast } from '@/components/ui/use-toast';

const TareaModal = ({ isOpen, onClose, incidenteId, task, onTaskSaved }) => {
  const { recursos, estadosTarea, etapas, agregarTarea, actualizarTarea, incidentes } = useIncidents();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    nombre: '',
    detalle: '',
    responsable_id: '',
    estado_tarea_id: '',
    etapa_id: '',
    fecha_inicio: '',
    fecha_termino: '',
    incidente_id: incidenteId || null,
  });

  const sortedRecursos = useMemo(() => [...recursos].sort((a, b) => a.nombre.localeCompare(b.nombre)), [recursos]);
  const sortedEtapas = useMemo(() => [...etapas].sort((a, b) => a.orden - b.orden), [etapas]);
  const sortedEstadosTarea = useMemo(() => [...estadosTarea].sort((a, b) => a.nombre.localeCompare(b.nombre)), [estadosTarea]);
  const sortedIncidentes = useMemo(() => [...incidentes].sort((a, b) => a.numero.localeCompare(b.numero)), [incidentes]);

  useEffect(() => {
    if (isOpen) {
      if (task) {
        setFormData({
          nombre: task.nombre || '',
          detalle: task.detalle || '',
          responsable_id: task.responsable_id || '',
          estado_tarea_id: task.estado_tarea_id || '',
          etapa_id: task.etapa_id || '',
          fecha_inicio: task.fecha_inicio ? new Date(task.fecha_inicio).toISOString().slice(0, 16) : '',
          fecha_termino: task.fecha_termino ? new Date(task.fecha_termino).toISOString().slice(0, 16) : '',
          incidente_id: task.incidente_id || null,
        });
      } else {
        const estadoNueva = sortedEstadosTarea.find(e => e.nombre === 'Nueva');
        setFormData({
          nombre: '',
          detalle: '',
          responsable_id: '',
          estado_tarea_id: estadoNueva?.id || '',
          etapa_id: '',
          fecha_inicio: new Date().toISOString().slice(0, 16),
          fecha_termino: '',
          incidente_id: incidenteId || null,
        });
      }
    }
  }, [task, isOpen, sortedEstadosTarea, incidenteId]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.nombre || !formData.responsable_id) {
      toast({
        title: "Error",
        description: "Nombre y responsable son campos obligatorios.",
        variant: "destructive"
      });
      return;
    }
    
    try {
      const dataToSave = {
        ...formData,
        incidente_id: formData.incidente_id || null,
        etapa_id: formData.etapa_id || null,
        fecha_inicio: formData.fecha_inicio || null,
        fecha_termino: formData.fecha_termino || null,
      };

      if (task) {
        await actualizarTarea(task.id, dataToSave);
        toast({
          title: "Tarea Actualizada",
          description: `La tarea "${dataToSave.nombre}" ha sido actualizada.`,
        });
      } else {
        await agregarTarea(dataToSave);
        toast({
          title: "Tarea Creada",
          description: `La tarea "${dataToSave.nombre}" ha sido creada.`,
        });
      }

      onTaskSaved();
      onClose();
    } catch (error) {
      console.error("Error saving task:", error);
      toast({
        title: "Error",
        description: "Ocurrió un error al guardar la tarea: " + error.message,
        variant: "destructive"
      });
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[101] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ duration: 0.3 }}
          className="relative w-full max-w-2xl bg-white rounded-xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold gradient-text">{task ? 'Editar Tarea' : 'Crear Nueva Tarea'}</h2>
            <Button onClick={onClose} variant="ghost" size="sm"><X className="w-4 h-4" /></Button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Incidente (Opcional)</label>
              <select
                value={formData.incidente_id || ''}
                onChange={(e) => setFormData({ ...formData, incidente_id: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
              >
                <option value="">Sin incidente asociado</option>
                {sortedIncidentes.map(i => <option key={i.id} value={i.id}>{i.numero} - {i.titulo}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Tarea *</label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Detalle</label>
              <textarea
                rows={3}
                value={formData.detalle}
                onChange={(e) => setFormData({ ...formData, detalle: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Etapa (Opcional)</label>
                <select
                  value={formData.etapa_id || ''}
                  onChange={(e) => setFormData({ ...formData, etapa_id: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                >
                  <option value="">Seleccionar Etapa</option>
                  {sortedEtapas.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Responsable *</label>
                <select
                  value={formData.responsable_id}
                  onChange={(e) => setFormData({ ...formData, responsable_id: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                  required
                >
                  <option value="">Seleccionar Recurso</option>
                  {sortedRecursos.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Estado Tarea</label>
              <select
                value={formData.estado_tarea_id}
                onChange={(e) => setFormData({ ...formData, estado_tarea_id: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
              >
                <option value="">Seleccionar Estado</option>
                {sortedEstadosTarea.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Inicio</label>
                <input
                  type="datetime-local"
                  value={formData.fecha_inicio}
                  onChange={(e) => setFormData({ ...formData, fecha_inicio: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Término</label>
                <input
                  type="datetime-local"
                  value={formData.fecha_termino}
                  onChange={(e) => setFormData({ ...formData, fecha_termino: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-2 pt-4">
              <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white"><Save className="w-4 h-4 mr-2" />{task ? 'Guardar Cambios' : 'Crear Tarea'}</Button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default TareaModal;