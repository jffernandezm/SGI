import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIncidents } from '@/context/IncidentContext';
import { useToast } from '@/components/ui/use-toast';

const ActividadModal = ({ isOpen, onClose, actividad, onActividadSaved, tareaId }) => {
  const { recursos, estadosActividad, tareas, agregarItem, actualizarItem } = useIncidents();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    responsable_id: '',
    estado_actividad_id: '',
    tarea_id: tareaId || null,
    fecha_inicio: '',
    fecha_termino: '',
  });

  const sortedRecursos = useMemo(() => [...recursos].sort((a, b) => a.nombre.localeCompare(b.nombre)), [recursos]);
  const sortedTareas = useMemo(() => [...tareas].sort((a, b) => a.nombre.localeCompare(b.nombre)), [tareas]);
  const sortedEstadosActividad = useMemo(() => [...estadosActividad].sort((a, b) => a.nombre.localeCompare(b.nombre)), [estadosActividad]);

  useEffect(() => {
    if (isOpen) {
      if (actividad) {
        setFormData({
          nombre: actividad.nombre || '',
          descripcion: actividad.descripcion || '',
          responsable_id: actividad.responsable_id || '',
          estado_actividad_id: actividad.estado_actividad_id || '',
          tarea_id: actividad.tarea_id || tareaId || null,
          fecha_inicio: actividad.fecha_inicio ? new Date(actividad.fecha_inicio).toISOString().slice(0, 16) : '',
          fecha_termino: actividad.fecha_termino ? new Date(actividad.fecha_termino).toISOString().slice(0, 16) : '',
        });
      } else {
        const estadoNueva = sortedEstadosActividad.find(e => e.nombre === 'Nueva');
        setFormData({
          nombre: '',
          descripcion: '',
          responsable_id: '',
          estado_actividad_id: estadoNueva?.id || '',
          tarea_id: tareaId || null,
          fecha_inicio: new Date().toISOString().slice(0, 16),
          fecha_termino: '',
        });
      }
    }
  }, [actividad, isOpen, sortedEstadosActividad, tareaId]);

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
        tarea_id: formData.tarea_id || null,
        fecha_inicio: formData.fecha_inicio || null,
        fecha_termino: formData.fecha_termino || null,
      };

      if (actividad) {
        await actualizarItem('actividades', actividad.id, dataToSave);
        toast({
          title: "Actividad Actualizada",
          description: `La actividad "${dataToSave.nombre}" ha sido actualizada.`,
        });
      } else {
        await agregarItem('actividades', dataToSave);
        toast({
          title: "Actividad Creada",
          description: `La actividad "${dataToSave.nombre}" ha sido creada.`,
        });
      }

      onActividadSaved();
      onClose();
    } catch (error) {
      console.error("Error saving actividad:", error);
      toast({
        title: "Error",
        description: "Ocurrió un error al guardar la actividad: " + error.message,
        variant: "destructive"
      });
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[102] flex items-center justify-center p-4">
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
            <h2 className="text-2xl font-bold gradient-text">{actividad ? 'Editar Actividad' : 'Crear Nueva Actividad'}</h2>
            <Button onClick={onClose} variant="ghost" size="sm"><X className="w-4 h-4" /></Button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tarea Asociada (Opcional)</label>
              <select
                value={formData.tarea_id || ''}
                onChange={(e) => setFormData({ ...formData, tarea_id: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                disabled={!!tareaId}
              >
                <option value="">Sin tarea asociada</option>
                {sortedTareas.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Actividad *</label>
              <input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
              <textarea
                rows={3}
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Estado Actividad</label>
                <select
                  value={formData.estado_actividad_id}
                  onChange={(e) => setFormData({ ...formData, estado_actividad_id: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                >
                  <option value="">Seleccionar Estado</option>
                  {sortedEstadosActividad.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </select>
              </div>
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
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white"><Save className="w-4 h-4 mr-2" />{actividad ? 'Guardar Cambios' : 'Crear Actividad'}</Button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ActividadModal;